import { vi } from 'vitest';
import { FORMULARIO_INICIAL_VAZIO, FormularioVistoria } from '@/domain/entities';

const state = vi.hoisted(() => ({
  online: true,
  fila: new Map<string, { id: string; entity: string; payload: Record<string, unknown>; userId?: string }>(),
  post: vi.fn(),
  arquivos: new Map<string, Blob>(),
}));

vi.mock('../data', () => ({
  isApiError: (e: unknown) => typeof e === 'object' && e !== null && 'status' in e,
  apiClient: { post: state.post },
  ehFotoLocal: (v: string) => v.startsWith('foto-local://'),
  dataUrlParaBlob: () => new Blob(['antigo'], { type: 'image/jpeg' }),
  fotoLocalStore: {
    lerBlob: async (ref: string) => {
      const blob = state.arquivos.get(ref);
      if (!blob) throw new Error('arquivo não existe');
      return blob;
    },
    remover: async (ref: string) => {
      state.arquivos.delete(ref);
    },
  },
  localDb: {
    formularios: async () => ({ put: vi.fn(async () => undefined) }),
    queue: async () => ({
      get: async (id: string) => state.fila.get(id),
      push: async ({ entity, payload, userId }: { entity: string; payload: Record<string, unknown>; userId?: string }) => {
        const item = { id: String(state.fila.size + 1), entity, payload, userId };
        state.fila.set(item.id, item);
        return item;
      },
      update: async (id: string, { payload }: { payload: Record<string, unknown> }) => {
        const item = state.fila.get(id);
        if (item) item.payload = payload;
      },
      remove: async (id: string) => {
        state.fila.delete(id);
      },
    }),
  },
}));

vi.mock('../sync', () => ({
  networkAdapter: { isOnline: () => state.online },
  syncEngine: { sincronizarEmBreve: vi.fn() },
}));

const { envioFormularioService } = await import('./EnvioFormularioService');

const formulario = (): FormularioVistoria => ({
  ...FORMULARIO_INICIAL_VAZIO,
  identificacao: {
    localidade: 'Centro',
    setor: '',
    titular: 'Maria',
    endereco: 'Rua A',
    numero: '1',
  },
});

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

const chaveEnviada = (chamada: number): unknown =>
  (state.post.mock.calls[chamada][1] as Record<string, unknown>).chave_envio;

beforeEach(() => {
  state.online = true;
  state.fila.clear();
  state.arquivos.clear();
  state.post.mockReset();
});

const comFotos = (): FormularioVistoria => {
  const f = formulario();
  return {
    ...f,
    caracteristicasImovel: {
      ...f.caracteristicasImovel,
      imagemLocalizacao: ['foto-local://a.jpg', 'foto-local://b.jpg'],
    },
  };
};

describe('envioFormularioService.enviar — chave de envio', () => {
  it('envia um UUID v4 como chave_envio', async () => {
    state.post.mockResolvedValue({ formulario: { id: 10 } });

    const resultado = await envioFormularioService.enviar(formulario());

    expect(resultado).toEqual({ enviado: true, id: '10' });
    expect(chaveEnviada(0)).toMatch(UUID);
  });

  it('gera uma chave diferente para cada formulário novo', async () => {
    state.post.mockResolvedValue({ formulario: { id: 10 } });

    await envioFormularioService.enviar(formulario());
    await envioFormularioService.enviar(formulario());

    expect(chaveEnviada(0)).not.toBe(chaveEnviada(1));
  });

  it('ao cair na fila por timeout, guarda a MESMA chave que foi enviada', async () => {
    state.post.mockRejectedValue({ message: 'Tempo de conexão esgotado.', status: 0 });

    const resultado = await envioFormularioService.enviar(formulario());

    expect(resultado).toMatchObject({ enviado: false, motivoFila: 'sem-conexao' });
    const [item] = [...state.fila.values()];
    expect(item.payload.chave_envio).toBe(chaveEnviada(0));
  });

  it('erro do servidor (500) também vai para a fila, mas avisa que o problema foi o servidor', async () => {
    state.post.mockRejectedValue({ message: 'SQLSTATE[42P01]: Undefined table', status: 500 });

    const resultado = await envioFormularioService.enviar(formulario());

    expect(resultado).toMatchObject({ enviado: false, motivoFila: 'falha-servidor' });
    expect(state.fila.size).toBe(1);
  });

  it('editar um item da fila mantém a chave original', async () => {
    state.post.mockRejectedValueOnce({ message: 'Tempo de conexão esgotado.', status: 0 });
    const { id } = await envioFormularioService.enviar(formulario());
    const chaveOriginal = chaveEnviada(0);

    state.post.mockResolvedValueOnce({ formulario: { id: 10 } });
    await envioFormularioService.enviar(formulario(), id);

    expect(chaveEnviada(1)).toBe(chaveOriginal);
  });
});

describe('envioFormularioService.enviar — dono da vistoria na fila', () => {
  it('a vistoria que vai para a fila guarda o agente que a preencheu', async () => {
    state.online = false;

    await envioFormularioService.enviar(formulario(), null, '7');

    const [item] = [...state.fila.values()];
    expect(item.userId).toBe('7');
  });
});

describe('envioFormularioService.enviar — fotos como arquivo', () => {
  beforeEach(() => {
    state.arquivos.set('foto-local://a.jpg', new Blob(['a'], { type: 'image/jpeg' }));
    state.arquivos.set('foto-local://b.jpg', new Blob(['b'], { type: 'image/jpeg' }));
  });

  it('envia os dados sem as fotos e depois as fotos do campo em multipart', async () => {
    state.post
      .mockResolvedValueOnce({ formulario: { id: 10 } })
      .mockResolvedValueOnce({ fotos: {}, fotos_urls: {} });

    await envioFormularioService.enviar(comFotos());

    const [urlDados, dados] = state.post.mock.calls[0];
    expect(urlDados).toBe('/formularios');
    expect(dados).not.toHaveProperty('imagemLocalizacao');

    const [urlFotos, corpo] = state.post.mock.calls[1];
    expect(urlFotos).toBe('/formularios/10/fotos');
    expect(corpo).toBeInstanceOf(FormData);
    expect((corpo as FormData).getAll('imagemLocalizacao[]')).toHaveLength(2);
  });

  it('apaga as fotos do aparelho depois que o servidor recebeu', async () => {
    state.post
      .mockResolvedValueOnce({ formulario: { id: 10 } })
      .mockResolvedValueOnce({ fotos: {}, fotos_urls: {} });

    await envioFormularioService.enviar(comFotos());

    expect(state.arquivos.size).toBe(0);
  });

  it('falha nas fotos não volta para a tela: vai para a fila com a mesma chave', async () => {
    state.post
      .mockResolvedValueOnce({ formulario: { id: 10 } })
      .mockRejectedValueOnce({ message: 'Too Large', status: 413 });

    const resultado = await envioFormularioService.enviar(comFotos());

    expect(resultado.enviado).toBe(false);
    const [item] = [...state.fila.values()];
    expect(item.payload.chave_envio).toBe(chaveEnviada(0));
    expect(item.payload.imagemLocalizacao).toEqual(['foto-local://a.jpg', 'foto-local://b.jpg']);
    // As fotos continuam no aparelho para o reenvio.
    expect(state.arquivos.size).toBe(2);
  });

  it('erro de validação nos dados continua voltando para a tela', async () => {
    state.post.mockRejectedValueOnce({ message: 'Inválido', status: 422, errors: {} });

    await expect(envioFormularioService.enviar(comFotos())).rejects.toMatchObject({ status: 422 });
    expect(state.fila.size).toBe(0);
  });
});
