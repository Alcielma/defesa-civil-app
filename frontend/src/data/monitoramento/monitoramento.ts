import { isApiError } from '../api/apiClient';
import { env } from '../api/env';

/**
 * Registro remoto de erros (Sentry). Os agentes estão em campo: sem isto, um
 * erro no celular só aparece no console do próprio aparelho e ninguém sabe.
 *
 * - Só liga com `VITE_SENTRY_DSN` definido (sem ele, tudo aqui é no-op).
 * - O SDK é carregado sob demanda: não pesa na abertura do app.
 * - LGPD: nada de nome, e-mail, IP ou conteúdo das vistorias. Vai só o erro
 *   técnico e o id do agente (ver `limparEvento` / `limparRastro`).
 */
type Sentry = typeof import('@sentry/react');
type OpcoesSentry = NonNullable<Parameters<Sentry['init']>[0]>;
type EventoErro = Parameters<NonNullable<OpcoesSentry['beforeSend']>>[0];
type Rastro = Parameters<NonNullable<OpcoesSentry['beforeBreadcrumb']>>[0];

let sentry: Sentry | null = null;
let agenteAtual: string | null = null;

/** O Sentry agrupa melhor `Error`s de verdade; `ApiError` é um objeto simples. */
export const paraErro = (erro: unknown): Error => {
  if (erro instanceof Error) return erro;
  if (isApiError(erro)) {
    const convertido = new Error(erro.message);
    convertido.name = `ApiError ${erro.status}`;
    return convertido;
  }
  return new Error(typeof erro === 'string' ? erro : 'Erro desconhecido');
};

/** Remove dados pessoais do evento antes de sair do aparelho. */
export const limparEvento = (evento: EventoErro): EventoErro => {
  if (evento.user) evento.user = evento.user.id ? { id: evento.user.id } : undefined;
  if (evento.request) {
    delete evento.request.data;
    delete evento.request.cookies;
    delete evento.request.headers;
  }
  return evento;
};

/**
 * Rastros (o que aconteceu antes do erro). Mensagens de console podem levar
 * objetos com dados da vistoria (ex: resposta da API): vai só o texto.
 */
export const limparRastro = (rastro: Rastro): Rastro => {
  if (rastro.category === 'console') {
    return { ...rastro, data: undefined, message: rastro.message?.slice(0, 200) };
  }
  return rastro;
};

export const iniciarMonitoramento = async (): Promise<void> => {
  if (!env.SENTRY_DSN || sentry) return;
  try {
    const carregado = await import('@sentry/react');
    carregado.init({
      dsn: env.SENTRY_DSN,
      release: `vistoria-em-acao@${__APP_VERSION__}`,
      environment: import.meta.env.MODE,
      // LGPD: o padrão do SDK coleta cabeçalhos, corpos das requisições
      // (o formulário inteiro!), IP e variáveis do código no momento do erro.
      dataCollection: {
        userInfo: false,
        cookies: false,
        httpHeaders: false,
        httpBodies: [],
        urlQueryParams: false,
        stackFrameVariables: false,
      },
      beforeSend: limparEvento,
      beforeBreadcrumb: limparRastro,
    });
    carregado.setUser(agenteAtual ? { id: agenteAtual } : null);
    sentry = carregado;
  } catch (e) {
    console.warn('Registro de erros indisponível.', e);
  }
};

/**
 * Registra um erro que o app tratou mas que alguém precisa saber (vistoria
 * recusada, foto perdida, falha ao salvar rascunho...). `contexto` vira
 * etiquetas pesquisáveis no Sentry — nunca coloque dados pessoais aqui.
 */
export const reportarErro = (
  erro: unknown,
  contexto: Record<string, string | number | boolean> = {}
): void => {
  sentry?.captureException(paraErro(erro), { tags: contexto });
};

/** Id do agente logado (só o id), para saber quantos agentes um erro afeta. */
export const definirAgenteMonitorado = (agenteId: string | null): void => {
  agenteAtual = agenteId;
  sentry?.setUser(agenteId ? { id: agenteId } : null);
};
