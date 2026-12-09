import { Vistoria, ContagemVistorias } from '@/domain/entities';
import { IVistoriaRepository } from '@/domain/repositories';

export class ListarVistoriasUseCase {
  constructor(private readonly vistoriaService: IVistoriaRepository) {}

  async executar(agenteId?: string): Promise<Vistoria[]> {
    if (agenteId) {
      return this.vistoriaService.listarPorAgente(agenteId);
    }
    return this.vistoriaService.listarTodas();
  }

  async contar(agenteId?: string): Promise<ContagemVistorias> {
    return this.vistoriaService.contar(agenteId);
  }
}
