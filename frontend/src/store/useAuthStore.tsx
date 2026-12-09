import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  ReactNode,
} from 'react';
import { authService } from '@/services/AuthService';
import { Credenciais, Usuario } from '@/domain/entities';
import { networkAdapter } from '@/sync';

export type { Usuario, Credenciais };

/**
 * De onde veio a sessão atual do usuário:
 * - `restaurada`: app abriu e já havia uma sessão salva localmente (nenhum login novo nesta execução).
 * - `online`: login mais recente foi validado contra a API.
 * - `offline`: login mais recente foi aceito via credencial offline (sem conexão com a API).
 * - `null`: nenhuma sessão ativa (ex: logout, ou app nunca autenticado neste dispositivo).
 */
export type OrigemSessao = 'restaurada' | 'online' | 'offline' | null;

interface AuthContextValue {
  usuario: Usuario | null;
  token: string | null;
  isAutenticado: boolean;
  isLoading: boolean;
  statusSessao: 'online' | 'offline' | 'indefinido';
  origemSessao: OrigemSessao;
  login: (credenciais: Credenciais) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [dadosIniciais] = useState(() => authService.lerSessaoLocal());
  const [usuario, setUsuario] = useState<Usuario | null>(dadosIniciais.usuario);
  const [token, setToken] = useState<string | null>(dadosIniciais.token);
  const [isLoading, setIsLoading] = useState(false);
  const [statusSessao, setStatusSessao] = useState<'online' | 'offline' | 'indefinido'>('indefinido');
  const [origemSessao, setOrigemSessao] = useState<OrigemSessao>(() =>
    dadosIniciais.usuario && dadosIniciais.token ? 'restaurada' : null
  );

  useEffect(() => {
    authService.inicializarSessaoApi();
  }, []);

  useEffect(() => {
    const inicializar = async () => {
      const s = await networkAdapter.refreshStatus();
      setStatusSessao(s);
      if (usuario && token && s === 'online') {
        try {
          const atualizado = await authService.me();
          if (atualizado.id !== usuario.id || atualizado.nome !== usuario.nome) {
            setUsuario(atualizado);
          }
        } catch {
          /* continua com o usuário offline salvo */
        }
      }
    };
    inicializar();
    return networkAdapter.subscribe((s) => setStatusSessao(s));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const login = useCallback(async ({ email, senha }: Credenciais) => {
    setIsLoading(true);
    try {
      const resposta = await authService.login(email, senha);
      setUsuario(resposta.user);
      setToken(resposta.token);
      setOrigemSessao(resposta.origem);
      setStatusSessao(networkAdapter.status());
    } catch (err) {
      authService.limparSessaoLocal();
      setUsuario(null);
      setToken(null);
      setOrigemSessao(null);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    setIsLoading(true);
    try {
      await authService.logout(token);
    } finally {
      setUsuario(null);
      setToken(null);
      setOrigemSessao(null);
      setIsLoading(false);
    }
  }, [token]);

  const refreshUser = useCallback(async () => {
    if (!token) return;
    try {
      const atualizado = await authService.me();
      setUsuario(atualizado);
    } catch {
      /* ignora */
    }
  }, [token]);

  const value = useMemo<AuthContextValue>(
    () => ({
      usuario,
      token,
      isAutenticado: !!usuario && !!token,
      isLoading,
      statusSessao,
      origemSessao,
      login,
      logout,
      refreshUser,
    }),
    [usuario, token, isLoading, statusSessao, origemSessao, login, logout, refreshUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuthStore = (): AuthContextValue => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuthStore deve ser usado dentro de AuthProvider');
  }
  return ctx;
};
