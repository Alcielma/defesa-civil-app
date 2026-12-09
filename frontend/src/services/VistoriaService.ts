import { Vistoria, ContagemVistorias, IVistoriaRepository } from '@/domain';
import { isApiError, localDb } from '@/data';
import { contarVistoriasPorStatus } from '@/domain/useCases';
import { networkAdapter, syncEngine, SyncResult } from '@/sync';
import { formularioService } from './FormularioService';
import { mapearParaVistoriaEntity, paraLinhaLocalVistoria } from './mappers';

export interface IVistoriaService extends IVistoriaRepository {
  sincronizar(): Promise<SyncResult>;
  itensPendentesSincronia(): Promise<number>;
}

export class VistoriaService implements IVistoriaService {
  private async lerTodasLocal(): Promise<Vistoria[]> {
    const store = await localDb.vistorias();
    const rows = await store.getAll();
    return rows
      .map((r) => mapearParaVistoriaEntity(r.payload))
      .filter((v): v is Vistoria => !!v);
  }

  /** Guarda a última lista vinda do servidor para uso offline. */
  private async substituirCacheLocal(lista: Vistoria[]): Promise<void> {
    const store = await localDb.vistorias();
    await store.substituirSincronizadas(
      lista.map((v) => ({ ...paraLinhaLocalVistoria(v, false), updatedAt: Date.now() }))
    );
  }

  private async tentarApi<T>(fn: () => Promise<T>, fallback: () => Promise<T>): Promise<{ data: T; fromApi: boolean }> {
    const online = networkAdapter.isOnline();
    if (online) {
      try {
        return { data: await fn(), fromApi: true };
      } catch (e) {
        if (isApiError(e) && e.status >= 400 && e.status < 500 && e.status !== 401 && e.status !== 403) {
          throw e;
        }
      }
    }
    return { data: await fallback(), fromApi: false };
  }

  /**
   * Lista da Home: formulários já enviados (`GET /formularios`, ou o cache
   * local quando offline) + os que ainda estão na fila aguardando envio.
   * Ordenada do mais recente para o mais antigo.
   */
  async listarTodas(agenteId?: string): Promise<Vistoria[]> {
    const { data: enviados } = await this.tentarApi(
      async () => {
        const lista = await formularioService.listarEnviados();
        await this.substituirCacheLocal(lista);
        return lista;
      },
      async () => {
        const locais = await this.lerTodasLocal();
        if (!agenteId) return locais;
        return locais.filter(
          (v) => !v.agenteResponsavelId || v.agenteResponsavelId === agenteId
        );
      }
    );
    const naFila = await formularioService.listarNaFila();
    return [...naFila, ...enviados].sort(
      (a, b) => b.dataCriacao.getTime() - a.dataCriacao.getTime()
    );
  }

  async listarPorAgente(agenteId: string): Promise<Vistoria[]> {
    return this.listarTodas(agenteId);
  }

  async contar(agenteId?: string): Promise<ContagemVistorias> {
    const lista = await this.listarTodas(agenteId);
    return contarVistoriasPorStatus(lista);
  }

  async itensPendentesSincronia(): Promise<number> {
    return syncEngine.pendentes();
  }

  /** Processa a fila offline inteira e recarrega a lista. */
  async sincronizar(): Promise<SyncResult> {
    const resultado = await syncEngine.sincronizar();
    if (resultado.sucessos > 0) {
      try {
        await this.listarTodas();
      } catch {
        /* a lista local continua válida */
      }
    }
    return resultado;
  }
}

export const vistoriaService = new VistoriaService();
