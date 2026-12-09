import { vi } from 'vitest';
import { StatusVistoria, Vistoria } from '@/domain/entities';

const state = vi.hoisted(() => ({
  online: true,
  cacheLocal: [] as Array<{ id: string; payload: Record<string, unknown>; dirty: boolean; updatedAt: number }>,
  enviados: [] as Vistoria[],
  naFila: [] as Vistoria[],
}));

const substituirSincronizadas = vi.fn(async (rows: typeof state.cacheLocal) => {
  state.cacheLocal = rows;
});

vi.mock('../data', () => ({
  isApiError: (e: unknown) => typeof e === 'object' && e !== null && 'status' in e,
  localDb: {
    vistorias: async () => ({
      getAll: async () => state.cacheLocal,
      substituirSincronizadas,
    }),
  },
}));

vi.mock('../sync', () => ({
  networkAdapter: { isOnline: () => state.online },
  syncEngine: { pendentes: vi.fn(async () => 0), sincronizar: vi.fn() },
}));

vi.mock('./FormularioService', () => ({
  formularioService: {
    listarEnviados: vi.fn(async () => state.enviados),
    listarNaFila: vi.fn(async () => state.naFila),
  },
}));

const { vistoriaService } = await import('./VistoriaService');

const criarVistoria = (overrides: Partial<Vistoria>): Vistoria => ({
  id: '1',
  nomeSolicitante: 'Maria',
  endereco: 'Rua A',
  protocolo: 'P-1',
  status: StatusVistoria.CONCLUIDA,
  dataCriacao: new Date('2026-01-10T10:00:00Z'),
  ...overrides,
});

beforeEach(() => {
  state.online = true;
  state.cacheLocal = [];
  state.enviados = [];
  state.naFila = [];
  vi.clearAllMocks();
});

describe('VistoriaService', () => {
  it('quando online, lista enviados + fila ordenados do mais recente ao mais antigo e atualiza cache local', async () => {
    state.enviados = [
      criarVistoria({ id: '10', dataCriacao: new Date('2026-01-01T10:00:00Z') }),
    ];
    state.naFila = [
      criarVistoria({
        id: 'fila-1',
        status: StatusVistoria.PENDENTE,
        dataCriacao: new Date('2026-01-05T10:00:00Z'),
      }),
    ];

    const lista = await vistoriaService.listarTodas();

    expect(lista.map((v) => v.id)).toEqual(['fila-1', '10']);
    expect(substituirSincronizadas).toHaveBeenCalledTimes(1);
    expect(state.cacheLocal).toHaveLength(1);
    expect(state.cacheLocal[0].id).toBe('10');
  });

  it('quando offline, usa cache local filtrado pelo agente e soma itens da fila', async () => {
    state.online = false;
    state.cacheLocal = [
      {
        id: '1',
        dirty: false,
        updatedAt: 1,
        payload: {
          id: '1',
          nomeSolicitante: 'Agente A',
          endereco: 'Rua 1',
          protocolo: 'P-1',
          status: StatusVistoria.CONCLUIDA,
          dataCriacao: '2026-01-02T10:00:00Z',
          agenteResponsavelId: 'agente-1',
        },
      },
      {
        id: '2',
        dirty: false,
        updatedAt: 1,
        payload: {
          id: '2',
          nomeSolicitante: 'Outro Agente',
          endereco: 'Rua 2',
          protocolo: 'P-2',
          status: StatusVistoria.CONCLUIDA,
          dataCriacao: '2026-01-03T10:00:00Z',
          agenteResponsavelId: 'agente-2',
        },
      },
    ];
    state.naFila = [
      criarVistoria({
        id: 'fila-9',
        status: StatusVistoria.PENDENTE,
        dataCriacao: new Date('2026-01-04T10:00:00Z'),
      }),
    ];

    const lista = await vistoriaService.listarTodas('agente-1');

    expect(lista.map((v) => v.id)).toEqual(['fila-9', '1']);
  });

  it('contar retorna totais por status a partir de listarTodas', async () => {
    state.enviados = [
      criarVistoria({ id: '1', status: StatusVistoria.CONCLUIDA }),
      criarVistoria({ id: '2', status: StatusVistoria.CONCLUIDA }),
    ];
    state.naFila = [
      criarVistoria({ id: 'fila-1', status: StatusVistoria.PENDENTE }),
    ];

    const contagem = await vistoriaService.contar();

    expect(contagem).toEqual({ pendentes: 1, concluidas: 2, total: 3 });
  });
});
