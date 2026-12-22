import { vi } from 'vitest';

const state = vi.hoisted(() => ({
  respostaApi: null as unknown,
  fila: [] as Array<Record<string, unknown>>,
  cache: new Map<string, { id: string; payload: Record<string, unknown>; updatedAt: number }>(),
}));

vi.mock('../data', () => ({
  isApiError: () => false,
  apiClient: { get: vi.fn(async () => state.respostaApi) },
  ehFotoLocal: () => false,
  localDb: {
    queue: async () => ({ getByEntity: async () => state.fila }),
    formularios: async () => ({
      getAll: async () => [...state.cache.values()],
      substituirTodos: async (linhas: Array<{ id: string; payload: Record<string, unknown>; updatedAt: number }>) => {
        state.cache = new Map(linhas.map((l) => [l.id, l]));
      },
    }),
  },
}));

vi.mock('../sync', () => ({
  networkAdapter: { isOnline: () => true },
  syncEngine: { sincronizarEmBreve: vi.fn() },
}));

const { formularioService } = await import('./FormularioService');

const formulario = (id: number, userId: number, titular: string) => ({
  id,
  user_id: userId,
  titular,
  endereco: 'Rua A',
  localidade: 'Centro',
  preenchido_em: '2026-12-01T10:00:00Z',
});

beforeEach(() => {
  state.cache.clear();
});

describe('cache local de formulários enviados', () => {
  it('a lista do servidor SUBSTITUI o cache (excluídos no servidor somem do aparelho)', async () => {
    state.cache.set('99', { id: '99', payload: formulario(99, 1, 'Excluído'), updatedAt: 1 });
    state.respostaApi = { data: [formulario(1, 1, 'Maria')] };

    await formularioService.listarEnviados();

    expect([...state.cache.keys()]).toEqual(['1']);
  });

  it('offline, monta a lista da Home a partir do cache, filtrando pelo agente', async () => {
    state.respostaApi = { data: [formulario(1, 1, 'Maria'), formulario(2, 2, 'João')] };
    await formularioService.listarEnviados();

    const lista = await formularioService.listarEnviadosDoCache('1');

    expect(lista.map((v) => [v.id, v.nomeSolicitante])).toEqual([['1', 'Maria']]);
  });
});

describe('vistorias da fila na Home', () => {
  const itemFila = (extra: Record<string, unknown>) => ({
    id: 'a',
    entity: 'formularios',
    operation: 'create',
    payload: formulario(0, 1, 'Maria'),
    createdAt: 1,
    attempts: 0,
    status: 'pendente',
    nextAttemptAt: 0,
    ...extra,
  });

  it('mostra o motivo quando o envio falhou e o app vai tentar de novo', async () => {
    state.fila = [itemFila({ attempts: 2, lastError: 'Erro HTTP 500' })];

    const [vistoria] = await formularioService.listarNaFila();

    expect(vistoria.falhaEnvio).toEqual({ tipo: 'tentando', mensagem: 'Erro HTTP 500' });
  });

  it('diferencia quando o servidor recusou os dados', async () => {
    state.fila = [itemFila({ status: 'erro', lastError: 'The titular field is required.' })];

    const [vistoria] = await formularioService.listarNaFila();

    expect(vistoria.falhaEnvio?.tipo).toBe('recusado');
  });

  it('com agente informado, mostra só as vistorias dele e as antigas sem dono', async () => {
    state.fila = [
      itemFila({ id: 'minha', userId: '1' }),
      itemFila({ id: 'de-outro', userId: '2' }),
      itemFila({ id: 'antiga' }),
    ];

    const lista = await formularioService.listarNaFila('1');

    expect(lista.map((v) => v.id)).toEqual(['fila-minha', 'fila-antiga']);
  });

  it('sem falha anterior, não mostra aviso', async () => {
    state.fila = [itemFila({})];

    const [vistoria] = await formularioService.listarNaFila();

    expect(vistoria.falhaEnvio).toBeUndefined();
  });
});
