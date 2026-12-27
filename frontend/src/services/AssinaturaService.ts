import { PapelAssinatura, SituacaoVistoria } from '@/domain/entities';
import { ApiError, apiClient, isApiError, obterLocalizacaoAtual } from '@/data';
import { networkAdapter } from '@/sync';
import { mapearAutenticidade, statusDoBackend } from './mappers/formularioRespostaMapper';
import { salvarFormularioNoCache } from './formularioCache';

export interface DadosAssinante {
  cargo?: string;
  matricula?: string;
}

const erroSemConexao: ApiError = {
  message: 'Sem conexão: conecte-se à internet para assinar.',
  status: 0,
  code: 'ASSINATURA_OFFLINE',
};

/**
 * Assinatura da vistoria. Só com internet: é o servidor que confere a senha,
 * registra data, hora e local, e lacra os dados (código verificador + hash).
 * Depois disso a vistoria não pode mais ser alterada, só retificada.
 */
export class AssinaturaService {
  async assinar(
    vistoriaId: string,
    senha: string,
    assinante: DadosAssinante = {},
    papel: PapelAssinatura = 'analista_tecnico'
  ): Promise<SituacaoVistoria> {
    if (vistoriaId.startsWith('fila-')) {
      throw {
        message: 'A vistoria ainda não chegou ao servidor. Aguarde o envio para assinar.',
        status: 409,
      } as ApiError;
    }
    if (!networkAdapter.isOnline()) throw erroSemConexao;

    const local = await obterLocalizacaoAtual();
    const resposta = await apiClient.post<{ formulario?: Record<string, unknown> }>(
      `/formularios/${encodeURIComponent(vistoriaId)}/assinar`,
      {
        password: senha,
        papel,
        cargo: assinante.cargo || undefined,
        matricula: assinante.matricula || undefined,
        latitude: local?.latitude,
        longitude: local?.longitude,
      },
      { timeoutMs: 20_000 }
    );

    const formulario = resposta?.formulario;
    if (!formulario || typeof formulario !== 'object') {
      throw { message: 'Resposta inválida ao assinar a vistoria.', status: 500 } as ApiError;
    }
    // A tela e a Home passam a mostrar a vistoria assinada também sem internet.
    await salvarFormularioNoCache(vistoriaId, formulario);
    const protocolo = formulario.protocolo;
    return {
      status: statusDoBackend(formulario),
      protocolo: typeof protocolo === 'string' ? protocolo : '',
      autenticidade: mapearAutenticidade(formulario),
    };
  }
}

export const assinaturaService = new AssinaturaService();

/** Frase para o agente quando a assinatura falha. */
export const mensagemErroAssinatura = (erro: unknown): string => {
  if (isApiError(erro)) {
    if (erro.status === 0) return erroSemConexao.message;
    // Senha incorreta (422), já assinada (409), vistoria de outro agente (403/404):
    // o servidor manda uma frase pronta.
    if (erro.status >= 400 && erro.status < 500 && erro.message) return erro.message;
  }
  return 'Não foi possível assinar agora. Tente novamente.';
};
