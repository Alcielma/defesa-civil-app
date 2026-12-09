import { ContagemVistorias, Vistoria } from '@/domain/entities';

export interface IVistoriaRepository {
  listarTodas(agenteId?: string): Promise<Vistoria[]>;
  listarPorAgente(agenteId: string): Promise<Vistoria[]>;
  contar(agenteId?: string): Promise<ContagemVistorias>;
}

