import {
  FormularioVistoria,
  StatusVistoria,
  Vistoria,
} from '@/domain/entities';
import { apiClient, localDb } from '@/data';
import { networkAdapter } from '@/sync';
import { mapearFormularioParaBackend } from './mappers/formularioPayloadMapper';
import {
  FormularioBackendShape,
  mapearBackendParaFormulario,
  mapearFormularioParaVistoria,
} from './mappers/formularioRespostaMapper';
import { mapearErrosBackend } from './mappers/formularioErrosMapper';
import { extrairData } from './mappers/respostaApi';
import { FORMULARIOS_ENTITY, salvarFormularioNoCache } from './formularioCache';

export {
  mapearFormularioParaBackend,
  mapearBackendParaFormulario,
  mapearFormularioParaVistoria,
  mapearErrosBackend,
};

/**
 * Consulta de formulários: a lista da Home (servidor, cache offline e fila) e
 * o formulário completo de uma vistoria. O envio fica no `EnvioFormularioService`.
 */
export class FormularioService {
  /**
   * Formulários já salvos no backend pelo usuário logado (`GET /formularios`).
   * A lista completa vira o cache local, usado quando o app está offline.
   */
  async listarEnviados(): Promise<Vistoria[]> {
    const raw = await apiClient.get<unknown>('/formularios', { timeoutMs: 10_000 });
    const lista = extrairData(raw);
    if (!Array.isArray(lista)) return [];

    const formularios = lista.filter(
      (f): f is FormularioBackendShape & { id: string | number } =>
        !!f && typeof f === 'object' && (f as FormularioBackendShape).id != null
    );

    try {
      const agora = Date.now();
      const store = await localDb.formularios();
      await store.substituirTodos(
        formularios.map((f) => ({ id: String(f.id), payload: f as Record<string, unknown>, updatedAt: agora }))
      );
    } catch (e) {
      console.warn('Não foi possível atualizar cache local de formulários:', e);
    }

    return formularios
      .map((f) => mapearFormularioParaVistoria(f, { id: String(f.id), status: StatusVistoria.CONCLUIDA }))
      .filter((v): v is Vistoria => !!v);
  }

  /**
   * Mesma lista de `listarEnviados`, lida do cache local (sem internet).
   * Com `agenteId`, mantém só as vistorias desse agente.
   */
  async listarEnviadosDoCache(agenteId?: string): Promise<Vistoria[]> {
    const store = await localDb.formularios();
    const linhas = await store.getAll();
    return linhas
      .map((linha) =>
        mapearFormularioParaVistoria(linha.payload, { id: linha.id, status: StatusVistoria.CONCLUIDA })
      )
      .filter((v): v is Vistoria => !!v)
      .filter((v) => !agenteId || !v.agenteResponsavelId || v.agenteResponsavelId === agenteId);
  }

  /**
   * Busca um formulário completo pelo ID da vistoria (SQLite-first).
   * Sempre tenta ler do SQLite local antes de recorrer à API, garantindo
   * funcionamento mesmo sem internet.
   */
  async obterPorVistoriaId(vistoriaId: string): Promise<FormularioVistoria | null> {
    try {
      if (vistoriaId.startsWith('fila-')) {
        const queue = await localDb.queue();
        const itemFila = await queue.get(vistoriaId.replace('fila-', ''));
        return itemFila && itemFila.entity === FORMULARIOS_ENTITY
          ? mapearBackendParaFormulario(itemFila.payload)
          : null;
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
                const data = extrairData(raw);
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
      const data = extrairData(raw);
      if (data && typeof data === 'object') {
        await salvarFormularioNoCache(vistoriaId, data as Record<string, unknown>);
      }
      return mapearBackendParaFormulario(data);
    } catch (e) {
      console.error(`Erro ao obter formulário ${vistoriaId}:`, e);
      return null;
    }
  }

  /**
   * Formulários que ainda estão na fila offline, aguardando envio. Com
   * `agenteId`, só os desse agente (e os antigos, criados antes de a fila
   * guardar o dono).
   */
  async listarNaFila(agenteId?: string): Promise<Vistoria[]> {
    const queue = await localDb.queue();
    const itens = (await queue.getByEntity(FORMULARIOS_ENTITY)).filter(
      // Itens sem dono são anteriores à migração 006 e aparecem para quem estiver logado.
      (item) => !agenteId || !item.userId || item.userId === agenteId
    );
    return itens
      .map((item): Vistoria | null => {
        const vistoria = mapearFormularioParaVistoria(item.payload, {
          id: `fila-${item.id}`,
          status: StatusVistoria.PENDENTE,
          protocolo: 'aguardando envio',
        });
        if (!vistoria || !item.lastError) return vistoria;
        return {
          ...vistoria,
          falhaEnvio: { tipo: item.status === 'erro' ? 'recusado' : 'tentando', mensagem: item.lastError },
        };
      })
      .filter((v): v is Vistoria => !!v);
  }
}

export const formularioService = new FormularioService();
