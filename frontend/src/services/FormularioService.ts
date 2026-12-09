import {
  FormularioVistoria,
  StatusVistoria,
  Vistoria,
} from '@/domain/entities';
import { apiClient, isApiError, localDb, LocalSyncQueueRow } from '@/data';
import { networkAdapter, syncEngine } from '@/sync';
import { mapearFormularioParaBackend } from './mappers/formularioPayloadMapper';
import {
  FormularioBackendShape,
  mapearBackendParaFormulario,
  mapearFormularioParaVistoria,
} from './mappers/formularioRespostaMapper';
import { mapearErrosBackend } from './mappers/formularioErrosMapper';

export {
  mapearFormularioParaBackend,
  mapearBackendParaFormulario,
  mapearFormularioParaVistoria,
  mapearErrosBackend,
};

export const FORMULARIOS_ENTITY = 'formularios';

const salvarFormularioNoCache = async (
  id: string,
  payload: Record<string, unknown>
): Promise<void> => {
  if (!id) return;
  try {
    const store = await localDb.formularios();
    await store.put({ id, payload });
  } catch (e) {
    console.warn(`Não foi possível salvar formulário ${id} no cache local:`, e);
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
  const res = await apiClient.post<unknown>('/formularios', item.payload, { timeoutMs: 30_000 });
  const salvo =
    res && typeof res === 'object' && 'formulario' in res
      ? (res as { formulario: Record<string, unknown> }).formulario
      : res && typeof res === 'object' && 'data' in res
        ? (res as { data: Record<string, unknown> }).data
        : (res as Record<string, unknown> | null);
  const id = salvo?.id != null ? String(salvo.id) : '';
  if (id) {
    await salvarFormularioNoCache(id, salvo ?? { ...item.payload, id });
  }
};

export interface EnvioFormularioResultado {
  /** `true` quando salvo na API; `false` quando ficou na fila offline. */
  enviado: boolean;
  /** O ID retornado pelo servidor ou o ID gerado na fila local. */
  id?: string;
}

export class FormularioService {
  /** Formulários já salvos no backend pelo usuário logado (`GET /formularios`). */
  async listarEnviados(): Promise<Vistoria[]> {
    const raw = await apiClient.get<unknown>('/formularios', { timeoutMs: 10_000 });
    const lista = raw && typeof raw === 'object' && 'data' in raw ? (raw as { data: unknown }).data : raw;
    if (!Array.isArray(lista)) return [];

    // Persiste os formulários completos no SQLite para acesso offline imediato
    try {
      const agora = Date.now();
      const linhas = lista
        .filter((f): f is FormularioBackendShape & { id: string | number } =>
          !!f && typeof f === 'object' && (f as FormularioBackendShape).id != null
        )
        .map((f) => ({
          id: String(f.id),
          payload: f as Record<string, unknown>,
          updatedAt: agora,
        }));
      if (linhas.length > 0) {
        const store = await localDb.formularios();
        await store.bulkPut(linhas);
      }
    } catch (e) {
      console.warn('Não foi possível atualizar cache local de formulários:', e);
    }

    return lista
      .map((f) => {
        const id = (f as FormularioBackendShape)?.id;
        return id == null
          ? null
          : mapearFormularioParaVistoria(f, { id: String(id), status: StatusVistoria.CONCLUIDA });
      })
      .filter((v): v is Vistoria => !!v);
  }

  /**
   * Busca um formulário completo pelo ID da vistoria (SQLite-first).
   * Sempre tenta ler do SQLite local antes de recorrer à API, garantindo
   * funcionamento mesmo sem internet.
   */
  async obterPorVistoriaId(vistoriaId: string): Promise<FormularioVistoria | null> {
    try {
      if (vistoriaId.startsWith('fila-') || vistoriaId.startsWith('local-')) {
        const localId = vistoriaId.replace('fila-', '').replace('local-', '');

        const queue = await localDb.queue();
        const itemFila = await queue.get(localId);
        if (itemFila && itemFila.entity === FORMULARIOS_ENTITY) {
          return mapearBackendParaFormulario(itemFila.payload);
        }

        const formStore = await localDb.formularios();
        const formLocal = (await formStore.get(vistoriaId)) ?? (await formStore.get(localId));
        if (formLocal) {
          return mapearBackendParaFormulario(formLocal.payload);
        }

        const store = await localDb.vistorias();
        const itemLocal = await store.get(vistoriaId);
        if (itemLocal) {
          return mapearBackendParaFormulario(itemLocal.payload);
        }

        return null;
      }

      // IDs reais: busca PRIMEIRO no SQLite local
      try {
        const formStore = await localDb.formularios();
        const itemLocal = await formStore.get(vistoriaId);
        if (itemLocal) {
          if (networkAdapter.isOnline()) {
            void apiClient
              .get<unknown>(`/formularios/${encodeURIComponent(vistoriaId)}`, { timeoutMs: 10_000 })
              .then((raw) => {
                const data = raw && typeof raw === 'object' && 'data' in raw ? (raw as { data: unknown }).data : raw;
                if (data && typeof data === 'object') {
                  return salvarFormularioNoCache(vistoriaId, data as Record<string, unknown>);
                }
              })
              .catch(() => {
                /* falha silenciosa em atualização em segundo plano */
              });
          }
          return mapearBackendParaFormulario(itemLocal.payload);
        }
      } catch (e) {
        console.warn(`Erro ao consultar cache local para formulário ${vistoriaId}:`, e);
      }

      if (!networkAdapter.isOnline()) {
        return null;
      }

      const raw = await apiClient.get<unknown>(`/formularios/${encodeURIComponent(vistoriaId)}`, {
        timeoutMs: 10_000,
      });
      const data = raw && typeof raw === 'object' && 'data' in raw ? (raw as { data: unknown }).data : raw;
      if (data && typeof data === 'object') {
        await salvarFormularioNoCache(vistoriaId, data as Record<string, unknown>);
      }
      return mapearBackendParaFormulario(data);
    } catch (e) {
      console.error(`Erro ao obter formulário ${vistoriaId}:`, e);
      return null;
    }
  }

  /** Formulários que ainda estão na fila offline, aguardando envio. */
  async listarNaFila(): Promise<Vistoria[]> {
    const queue = await localDb.queue();
    const itens = await queue.getByEntity(FORMULARIOS_ENTITY);
    return itens
      .map((item) =>
        mapearFormularioParaVistoria(item.payload, {
          id: `fila-${item.id}`,
          status: StatusVistoria.PENDENTE,
          protocolo: 'aguardando envio',
        })
      )
      .filter((v): v is Vistoria => !!v);
  }

  private async enfileirar(payload: Record<string, unknown>, idExistente?: string): Promise<string> {
    const queue = await localDb.queue();

    if (idExistente?.startsWith('fila-')) {
      const localId = idExistente.replace('fila-', '');
      await queue.update(localId, { payload });
      syncEngine.sincronizarEmBreve();
      return idExistente;
    }

    const item = await queue.push({ entity: FORMULARIOS_ENTITY, operation: 'create', payload });
    syncEngine.sincronizarEmBreve();
    return `fila-${item.id}`;
  }

  /**
   * Envia o formulário para a API. Sem internet (ou com falha de rede/servidor),
   * guarda na fila de sincronia para ser enviado depois por `sincronizar()`.
   * Erros 4xx (validação, sessão expirada) são repassados para a UI.
   */
  async enviar(formulario: FormularioVistoria, idExistente?: string | null): Promise<EnvioFormularioResultado> {
    const payload = mapearFormularioParaBackend(formulario);

    if (!networkAdapter.isOnline()) {
      const id = await this.enfileirar(payload, idExistente ?? undefined);
      return { enviado: false, id };
    }

    try {
      const res = await apiClient.post<any>('/formularios', payload, { timeoutMs: 10_000 });

      if (idExistente?.startsWith('fila-')) {
        const localId = idExistente.replace('fila-', '');
        const queue = await localDb.queue();
        await queue.remove(localId);
      }

      const salvo = res?.formulario || res?.data || res;
      const id = String(salvo?.id || res?.id || '');
      if (id) {
        await salvarFormularioNoCache(
          id,
          salvo && typeof salvo === 'object' ? (salvo as Record<string, unknown>) : { ...payload, id }
        );
      }
      return { enviado: true, id };
    } catch (e) {
      if (isApiError(e) && e.status >= 400 && e.status < 500) {
        throw e;
      }
      const id = await this.enfileirar(payload, idExistente ?? undefined);
      return { enviado: false, id };
    }
  }
}

export const formularioService = new FormularioService();