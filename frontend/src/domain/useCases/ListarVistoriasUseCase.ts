import { Vistoria } from '@/domain/entities';
import { IVistoriaRepository } from '@/domain/repositories';

/** Vistorias do agente informado (ou todas, sem agente), vindas do repositório. */
export const listarVistorias = (
  repositorio: IVistoriaRepository,
  agenteId?: string
): Promise<Vistoria[]> =>
  agenteId ? repositorio.listarPorAgente(agenteId) : repositorio.listarTodas();
