import { FormularioVistoria } from '@/domain/entities';
import {
  ApiError,
  apiClient,
  dataUrlParaBlob,
  ehFotoLocal,
  fotoLocalStore,
  isApiError,
  localDb,
  LocalSyncQueueRow,
  reportarErro,
} from '@/data';
import { networkAdapter, syncEngine } from '@/sync';
import { gerarUuid } from '@/utils/uuid';
import { mapearFormularioParaBackend } from './mappers/formularioPayloadMapper';
import { FORMULARIOS_ENTITY, salvarFormularioNoCache } from './formularioCache';
import { rascunhoService } from './RascunhoService';

/*
 * Envio de vistorias para o servidor: na hora (com internet) ou pela fila
 * offline, com as fotos em arquivo e a chave que evita duplicata.
 */

/** Extrai o formulário salvo da resposta de `POST /formularios` (`formulario`, `data` ou o próprio corpo). */
const extrairFormularioSalvo = (res: unknown): Record<string, unknown> | null => {
  if (!res || typeof res !== 'object') return null;
  if ('formulario' in res) return (res as { formulario: Record<string, unknown> }).formulario;
  if ('data' in res) return (res as { data: Record<string, unknown> }).data;
  return res as Record<string, unknown>;
};

/** Marca erros da etapa de fotos: o formulário já existe no servidor e o envio deve ser retomado pela fila. */
export const CODIGO_FOTOS_NAO_ENVIADAS = 'FOTOS_NAO_ENVIADAS';

/** Fotos locais por mais tempo que isso, sem formulário usando, são apagadas. */
const IDADE_MINIMA_FOTO_ORFA_MS = 6 * 60 * 60 * 1000;

const ehCampoFoto = (chave: string): boolean => chave.startsWith('imagem');

/** Separa as fotos do resto do formulário: elas vão em requisições multipart próprias. */
const separarFotos = (payload: Record<string, unknown>) => {
  const dados: Record<string, unknown> = {};
  const fotos: Record<string, string[]> = {};
  for (const [chave, valor] of Object.entries(payload)) {
    if (ehCampoFoto(chave) && Array.isArray(valor)) {
      fotos[chave] = valor.filter((v): v is string => typeof v === 'string' && v.length > 0);
    } else {
      dados[chave] = valor;
    }
  }
  return { dados, fotos };
};

const referenciasLocais = (payload: Record<string, unknown>): string[] =>
  Object.values(separarFotos(payload).fotos).flat().filter(ehFotoLocal);

const montarFormDataFotos = async (campo: string, lista: string[]): Promise<FormData> => {
  const form = new FormData();
  for (const [i, item] of lista.entries()) {
    const nome = `${campo}-${i + 1}.jpg`;
    if (ehFotoLocal(item)) {
      try {
        form.append(`${campo}[]`, await fotoLocalStore.lerBlob(item), nome);
      } catch (e) {
        // Arquivo apagado do aparelho: não há como recuperar. Envia o resto
        // em vez de travar a vistoria inteira na fila para sempre.
        console.warn(`Foto local não encontrada (${campo}); enviando sem ela.`, item, e);
        reportarErro(e, { etapa: 'enviar-fotos', campo });
      }
    } else if (item.startsWith('data:')) {
      form.append(`${campo}[]`, dataUrlParaBlob(item), nome); // formato antigo (base64)
    } else {
      form.append(`${campo}[]`, item); // foto que já está no servidor
    }
  }
  return form;
};

/**
 * Envia o formulário em duas etapas:
 * 1. `POST /formularios` só com os dados (JSON leve, com `chave_envio`);
 * 2. `POST /formularios/{id}/fotos`, um por campo, com as fotos como arquivo.
 *
 * As duas são seguras de repetir: a `chave_envio` evita vistoria duplicada e o
 * envio de fotos sem `append` SUBSTITUI as fotos do campo em vez de somar.
 */
const enviarParaApi = async (
  payload: Record<string, unknown>,
  timeoutMs: number
): Promise<{ id: string; salvo: Record<string, unknown> }> => {
  const { dados, fotos } = separarFotos(payload);

  const res = await apiClient.post<unknown>('/formularios', dados, { timeoutMs });
  const salvo = extrairFormularioSalvo(res);
  const id = salvo?.id != null ? String(salvo.id) : '';
  if (!salvo || !id) {
    throw { message: 'Resposta inválida ao salvar o formulário.', status: 500 } as ApiError;
  }

  let fotosSalvas: Record<string, unknown> = {};
  try {
    for (const [campo, lista] of Object.entries(fotos)) {
      if (lista.length === 0) continue;
      const resposta = await apiClient.post<{ fotos?: unknown; fotos_urls?: unknown }>(
        `/formularios/${encodeURIComponent(id)}/fotos`,
        await montarFormDataFotos(campo, lista),
        { timeoutMs: 60_000 }
      );
      fotosSalvas = { fotos: resposta?.fotos, fotos_urls: resposta?.fotos_urls };
    }
  } catch (erro) {
    if (isApiError(erro)) throw { ...erro, code: CODIGO_FOTOS_NAO_ENVIADAS } as ApiError;
    throw erro;
  }

  return { id, salvo: { ...salvo, ...fotosSalvas } };
};

/** Depois do envio, as fotos já estão no servidor: libera o espaço no aparelho. */
const removerFotosLocais = async (payload: Record<string, unknown>): Promise<void> => {
  await Promise.all(referenciasLocais(payload).map((ref) => fotoLocalStore.remover(ref)));
};

/**
 * Apaga fotos do aparelho que nenhuma vistoria da fila usa (vistoria
 * abandonada antes de salvar, foto removida do formulário).
 */
export const limparFotosOrfas = async (): Promise<void> => {
  try {
    const queue = await localDb.queue();
    const itens = await queue.getByEntity(FORMULARIOS_ENTITY);
    // Fila e rascunhos de TODOS os agentes do aparelho: a foto de um agente
    // não pode sumir só porque outro está logado agora.
    const emUso = new Set([
      ...itens.flatMap((item) => referenciasLocais(item.payload)),
      ...(await rascunhoService.referenciasFotosLocais()),
    ]);
    await fotoLocalStore.removerOrfas(emUso, IDADE_MINIMA_FOTO_ORFA_MS);
  } catch (e) {
    console.warn('Não foi possível limpar fotos sem uso do aparelho.', e);
  }
};

/**
 * Envia para a API um formulário que estava na fila offline.
 * Registrado no `syncEngine` por `iniciarSincronizacao()`.
 */
export const sincronizarItemFormulario = async (item: LocalSyncQueueRow): Promise<void> => {
  if (item.operation !== 'create') {
    throw new Error(`Operação de formulário não suportada: ${item.operation}`);
  }
  const { id, salvo } = await enviarParaApi(item.payload, 30_000);
  await salvarFormularioNoCache(id, salvo);
  await removerFotosLocais(item.payload);
};

export interface EnvioFormularioResultado {
  /** `true` quando salvo na API; `false` quando ficou na fila offline. */
  enviado: boolean;
  /** O ID retornado pelo servidor ou o ID gerado na fila local. */
  id?: string;
  /** Por que ficou na fila: sem internet, ou o servidor falhou (ex: erro 500). */
  motivoFila?: 'sem-conexao' | 'falha-servidor';
}

export class EnvioFormularioService {
  private async enfileirar(
    payload: Record<string, unknown>,
    idExistente: string | undefined,
    agenteId: string | undefined
  ): Promise<string> {
    const queue = await localDb.queue();

    if (idExistente?.startsWith('fila-')) {
      const localId = idExistente.replace('fila-', '');
      await queue.update(localId, { payload });
      syncEngine.sincronizarEmBreve();
      return idExistente;
    }

    // O dono garante que, num aparelho compartilhado, a vistoria só é enviada
    // com a conta de quem a preencheu.
    const item = await queue.push({
      entity: FORMULARIOS_ENTITY,
      operation: 'create',
      payload,
      userId: agenteId,
    });
    syncEngine.sincronizarEmBreve();
    return `fila-${item.id}`;
  }

  /**
   * Chave de envio do formulário. Um item que já está na fila mantém a chave
   * que tinha (ele pode ter chegado ao servidor num envio cuja resposta se
   * perdeu); um formulário novo ganha uma chave nova.
   */
  private async chaveEnvioDe(idExistente?: string | null): Promise<string> {
    if (idExistente?.startsWith('fila-')) {
      const queue = await localDb.queue();
      const item = await queue.get(idExistente.replace('fila-', ''));
      const chave = item?.payload.chave_envio;
      if (typeof chave === 'string' && chave) return chave;
    }
    return gerarUuid();
  }

  /**
   * Envia o formulário para a API. Sem internet (ou com falha de rede/servidor),
   * guarda na fila de sincronia para ser enviado depois por `sincronizar()`.
   * Erros 4xx (validação, sessão expirada) são repassados para a UI.
   */
  async enviar(
    formulario: FormularioVistoria,
    idExistente?: string | null,
    agenteId?: string
  ): Promise<EnvioFormularioResultado> {
    // A chave deixa o servidor reconhecer um reenvio do mesmo formulário
    // (ex: timeout com o formulário já salvo) em vez de criar uma duplicata.
    const payload = {
      ...mapearFormularioParaBackend(formulario),
      chave_envio: await this.chaveEnvioDe(idExistente),
    };

    if (!networkAdapter.isOnline()) {
      const id = await this.enfileirar(payload, idExistente ?? undefined, agenteId);
      return { enviado: false, id, motivoFila: 'sem-conexao' };
    }

    try {
      const { id, salvo } = await enviarParaApi(payload, 15_000);

      if (idExistente?.startsWith('fila-')) {
        const localId = idExistente.replace('fila-', '');
        const queue = await localDb.queue();
        await queue.remove(localId);
      }

      await salvarFormularioNoCache(id, salvo);
      await removerFotosLocais(payload);
      return { enviado: true, id };
    } catch (e) {
      // Erro nos DADOS (ex: 422) volta para a tela corrigir. Erro nas FOTOS
      // não: o formulário já existe no servidor, então a fila retoma o envio
      // (a chave de envio garante que não duplica).
      if (isApiError(e) && e.status >= 400 && e.status < 500 && e.code !== CODIGO_FOTOS_NAO_ENVIADAS) {
        throw e;
      }
      console.warn('Envio falhou; a vistoria foi para a fila.', e);
      const id = await this.enfileirar(payload, idExistente ?? undefined, agenteId);
      const semConexao = isApiError(e) && e.status === 0;
      return { enviado: false, id, motivoFila: semConexao ? 'sem-conexao' : 'falha-servidor' };
    }
  }
}

export const envioFormularioService = new EnvioFormularioService();
