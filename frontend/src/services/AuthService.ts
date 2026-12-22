import { Usuario } from '@/domain/entities';
import {
  apiClient,
  authOfflineStore,
  isApiError,
  sessaoStore,
  ApiError,
  setCachedToken,
} from '@/data';
import { gerarHashSenha, verificarSenha } from '@/utils/passwordHash';
import { extrairData, mapearUsuario } from './mappers';

export interface LoginPayload {
  email: string;
  password: string;
  device_name?: string;
}

export type OrigemLogin = 'online' | 'offline';

export interface LoginResponse {
  token: string;
  user: Usuario;
  origem: OrigemLogin;
}

const EMAIL_MOCK_FALLBACK = 'agente@defesa-civil.com';
const SENHA_MOCK_FALLBACK = '123456';

/**
 * Login de demonstração: só existe em build de desenvolvimento. Em produção
 * `import.meta.env.DEV` é `false` e o código do mock nem entra no bundle,
 * mesmo que alguém deixe `VITE_ENABLE_MOCK_LOGIN=true` no `.env`.
 */
const MOCK_LOGIN_HABILITADO =
  import.meta.env.DEV &&
  (import.meta.env.VITE_ENABLE_MOCK_LOGIN as string | undefined)?.toString().trim().toLowerCase() === 'true';

const USUARIO_MOCK_OFFLINE: Usuario = {
  id: '1',
  nome: 'Agente Credenciado',
  email: EMAIL_MOCK_FALLBACK,
  cargo: 'Técnico em Vistorias',
  matricula: 'DC-2026-001',
};

export interface SessaoAtiva {
  usuario: Usuario;
  token: string;
}

export interface AuthServiceInterface {
  login(email: string, senha: string): Promise<LoginResponse>;
  logout(token?: string | null): Promise<void>;
  me(): Promise<Usuario>;
  restaurarSessao(): Promise<SessaoAtiva | null>;
  tokenAtual(): string | null;
  limparSessaoLocal(): Promise<void>;
}

export class AuthService implements AuthServiceInterface {
  /**
   * Sessão em memória: é dela que o `apiClient` lê o token a cada
   * requisição. O SQLite guarda uma cópia para quando o app reabrir.
   */
  private sessao: SessaoAtiva | null = null;

  private definirSessaoEmMemoria(sessao: SessaoAtiva | null): void {
    this.sessao = sessao;
    setCachedToken(sessao?.token ?? null);
  }

  /** Lê a sessão salva no aparelho (chamado uma vez, ao abrir o app). */
  async restaurarSessao(): Promise<SessaoAtiva | null> {
    try {
      const salva = await sessaoStore.ler();
      const usuario = salva ? mapearUsuario(salva.usuario) : null;
      this.definirSessaoEmMemoria(salva && usuario ? { usuario, token: salva.token } : null);
    } catch (e) {
      console.warn('Não foi possível ler a sessão salva no aparelho.', e);
      this.definirSessaoEmMemoria(null);
    }
    return this.sessao;
  }

  tokenAtual(): string | null {
    return this.sessao?.token ?? null;
  }

  /**
   * Falhar ao persistir não derruba o login: a sessão em memória vale até o
   * app fechar; só não será restaurada na próxima abertura.
   */
  private async salvarSessao(resposta: LoginResponse): Promise<void> {
    this.definirSessaoEmMemoria({ usuario: resposta.user, token: resposta.token });
    try {
      await sessaoStore.salvar({ token: resposta.token, usuario: { ...resposta.user } });
    } catch (e) {
      console.warn('Não foi possível salvar a sessão no aparelho.', e);
    }
  }

  async limparSessaoLocal(): Promise<void> {
    this.definirSessaoEmMemoria(null);
    try {
      await sessaoStore.limpar();
    } catch (e) {
      console.warn('Não foi possível apagar a sessão salva no aparelho.', e);
    }
  }

  /**
   * Grava a credencial de verificação offline (hash+salt da senha) após um
   * login ONLINE bem-sucedido — é o que autoriza logins offline futuros
   * para este e-mail neste dispositivo. Falhar aqui não deve impedir o
   * login online, que já foi validado pela API; por isso os erros são
   * apenas registrados e engolidos.
   */
  private async gravarCredencialOffline(email: string, senha: string, resposta: LoginResponse): Promise<void> {
    try {
      const { hash, salt, iterations } = await gerarHashSenha(senha);
      await authOfflineStore.salvar({
        userId: resposta.user.id,
        email,
        usuario: { ...resposta.user },
        token: resposta.token,
        passwordHash: hash,
        passwordSalt: salt,
        passwordIterations: iterations,
        lastOnlineLoginAt: Date.now(),
      });
    } catch (e) {
      console.warn('Não foi possível salvar a credencial de login offline.', e);
    }
  }

  /**
   * Login sem conexão com a API: só é aceito se este dispositivo já tiver
   * uma credencial offline gravada (por um login online anterior) para o
   * mesmo e-mail, e a senha informada bater com o hash salvo.
   */
  private async tentarLoginOffline(email: string, senha: string): Promise<LoginResponse> {
    const credencial = await authOfflineStore.ler();
    if (!credencial || credencial.email.toLowerCase() !== email.trim().toLowerCase()) {
      throw {
        message: 'Primeiro acesso: conecte-se à internet para validar seu login neste dispositivo.',
        status: 401,
        code: 'OFFLINE_SEM_CREDENCIAL',
      } as ApiError;
    }

    const senhaValida = await verificarSenha(senha, {
      hash: credencial.passwordHash,
      salt: credencial.passwordSalt,
      iterations: credencial.passwordIterations,
    });
    if (!senhaValida) {
      throw { message: 'Senha incorreta.', status: 401, code: 'OFFLINE_SENHA_INVALIDA' } as ApiError;
    }

    const usuario = mapearUsuario(credencial.usuario);
    if (!usuario) {
      throw { message: 'Dados de usuário offline corrompidos.', status: 500 } as ApiError;
    }

    const sessao: LoginResponse = { token: credencial.token, user: usuario, origem: 'offline' };
    await this.salvarSessao(sessao);
    return sessao;
  }

  async login(email: string, senha: string): Promise<LoginResponse> {
    try {
      const payload: LoginPayload = { email, password: senha, device_name: 'app-vistorias-web' };
      const resposta = await apiClient.request<{
        message?: string;
        token?: string;
        user?: unknown;
        data?: { token?: string; user?: unknown };
      }>('/login', {
        method: 'POST',
        body: payload,
        authenticated: false,
        timeoutMs: 20_000,
      });

      const token = resposta?.token ?? resposta?.data?.token;
      const userRaw = resposta?.user ?? resposta?.data?.user;
      const usuario = mapearUsuario(userRaw);

      if (token && usuario) {
        const sessao: LoginResponse = { token, user: usuario, origem: 'online' };
        await this.salvarSessao(sessao);
        // Não bloqueia a entrada no app: isso só prepara o acesso offline
        // futuro (hash PBKDF2 + gravação no SQLite, que na primeira vez
        // também inicializa a conexão) e pode rodar em segundo plano.
        void this.gravarCredencialOffline(email, senha, sessao);
        return sessao;
      }

      throw { message: resposta?.message || 'Resposta inválida da API de login.', status: 500 } as ApiError;
    } catch (err) {
      // A API respondeu (senha rejeitada, validação, etc.) — não é falta de
      // conectividade, então o erro real é propagado em vez de cair para o
      // fallback offline (senão qualquer senha errada online "vazaria" para
      // uma tentativa de login offline).
      if (isApiError(err) && err.status !== 0) {
        throw err;
      }

      try {
        return await this.tentarLoginOffline(email, senha);
      } catch (erroOffline) {
        const mockValido =
          MOCK_LOGIN_HABILITADO &&
          email.toLowerCase() === EMAIL_MOCK_FALLBACK &&
          senha === SENHA_MOCK_FALLBACK;
        if (mockValido) {
          const sessao: LoginResponse = {
            token: this.sessao?.token ?? `offline-token-${Date.now()}`,
            user: this.sessao?.usuario ?? USUARIO_MOCK_OFFLINE,
            origem: 'offline',
          };
          await this.salvarSessao(sessao);
          return sessao;
        }
        throw erroOffline;
      }
    }
  }

  async logout(tokenAtual?: string | null): Promise<void> {
    const token = tokenAtual ?? this.tokenAtual();
    try {
      if (token) {
        await apiClient
          .post('/logout', undefined, { timeoutMs: 6000 })
          .catch(() => undefined);
      }
    } finally {
      await this.limparSessaoLocal();
    }
  }

  async me(): Promise<Usuario> {
    try {
      const raw = await apiClient.get<unknown | { data: unknown }>('/user', { timeoutMs: 8000 });
      const resolved = extrairData(raw);
      const usuario = mapearUsuario(resolved);
      if (usuario) {
        if (this.sessao) {
          await this.salvarSessao({ token: this.sessao.token, user: usuario, origem: 'online' });
        }
        return usuario;
      }
      throw { message: 'Dados de usuário inválidos.', status: 500 } as ApiError;
    } catch {
      const usuario = this.sessao?.usuario;
      if (usuario) return usuario;
      throw { message: 'Sessão offline não encontrada.', status: 401 } as ApiError;
    }
  }
}

export const authService = new AuthService();

/** Mensagem para o agente quando o login falha. */
export const mensagemErroLogin = (erro: unknown): string => {
  if (isApiError(erro)) {
    if (erro.code === 'OFFLINE_SEM_CREDENCIAL') {
      return 'Primeiro acesso: conecte-se à internet para validar seu login neste dispositivo.';
    }
    if (erro.code === 'OFFLINE_SENHA_INVALIDA') return 'Senha incorreta.';
    if (erro.status === 0) return 'Não foi possível conectar. Verifique sua internet e tente novamente.';
  }
  return 'Falha ao entrar. Verifique suas credenciais.';
};
