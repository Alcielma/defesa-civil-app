import { isApiError } from './apiClient';

/**
 * Traduz uma falha de requisição para uma frase que o agente entende.
 *
 * A mensagem que vem do servidor NUNCA vai para a tela: em desenvolvimento o
 * Laravel devolve o erro técnico (SQL, caminho de arquivo) e, em produção,
 * textos em inglês. O detalhe técnico fica no console e no registro de erros.
 */
export const mensagemParaAgente = (erro: unknown): string => {
  if (!isApiError(erro)) return 'Erro no aplicativo ao preparar o envio.';
  const { status } = erro;
  if (status === 0) return 'Sem conexão com o servidor.';
  if (status === 401 || status === 419) return 'Sessão expirada. Entre novamente.';
  if (status === 403) return 'Sem permissão para enviar esta vistoria.';
  if (status === 404) return 'Vistoria não encontrada no servidor.';
  if (status === 408) return 'O servidor demorou para responder.';
  if (status === 413) return 'As fotos são grandes demais para o servidor.';
  if (status === 422) return 'O servidor recusou alguns campos. Abra a vistoria e confira os dados.';
  if (status === 429) return 'Servidor ocupado no momento.';
  if (status >= 500) return 'O servidor está com um problema no momento.';
  return `O servidor recusou o envio (código ${status}).`;
};
