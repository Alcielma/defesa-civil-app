import { localDb } from '@/data';

/** Nome da entidade dos formulários na fila offline e no `syncEngine`. */
export const FORMULARIOS_ENTITY = 'formularios';

/** Guarda a versão do servidor de um formulário no cache local (uso offline). */
export const salvarFormularioNoCache = async (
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
