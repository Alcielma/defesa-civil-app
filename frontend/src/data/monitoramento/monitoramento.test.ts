import { vi } from 'vitest';

const sentry = vi.hoisted(() => ({
  init: vi.fn(),
  captureException: vi.fn(),
  setUser: vi.fn(),
}));
vi.mock('@sentry/react', () => sentry);

/** Recarrega o módulo com (ou sem) DSN — `env` é lido na importação. */
const carregar = async (dsn: string) => {
  vi.resetModules();
  vi.stubEnv('VITE_SENTRY_DSN', dsn);
  return import('./monitoramento');
};

afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

describe('monitoramento — desligado (sem DSN)', () => {
  it('não carrega o SDK nem envia nada', async () => {
    const m = await carregar('');

    await m.iniciarMonitoramento();
    m.reportarErro(new Error('x'));
    m.definirAgenteMonitorado('1');

    expect(sentry.init).not.toHaveBeenCalled();
    expect(sentry.captureException).not.toHaveBeenCalled();
  });
});

describe('monitoramento — ligado', () => {
  it('desliga a coleta de dados pessoais do SDK (LGPD)', async () => {
    const m = await carregar('https://chave@sentry.exemplo/1');

    await m.iniciarMonitoramento();

    expect(sentry.init).toHaveBeenCalledWith(
      expect.objectContaining({
        dataCollection: expect.objectContaining({
          userInfo: false,
          httpHeaders: false,
          httpBodies: [],
          stackFrameVariables: false,
        }),
      })
    );
  });

  it('envia o erro com as etiquetas e só o id do agente', async () => {
    const m = await carregar('https://chave@sentry.exemplo/1');
    m.definirAgenteMonitorado('7'); // antes de o SDK carregar
    await m.iniciarMonitoramento();

    m.reportarErro({ message: 'Recusado', status: 422 }, { etapa: 'sincronizacao' });

    expect(sentry.setUser).toHaveBeenCalledWith({ id: '7' });
    const [erro, contexto] = sentry.captureException.mock.calls[0];
    expect(erro).toBeInstanceOf(Error);
    expect((erro as Error).name).toBe('ApiError 422');
    expect(contexto).toEqual({ tags: { etapa: 'sincronizacao' } });
  });
});

describe('limpeza de dados pessoais', () => {
  it('evento: usuário só com id; sem corpo, cookies e cabeçalhos da requisição', async () => {
    const { limparEvento } = await carregar('');
    const evento = limparEvento({
      type: undefined,
      user: { id: '7', email: 'agente@x.gov.br', ip_address: '10.0.0.1', username: 'Maria' },
      request: { url: 'https://api/formularios', data: '{"titular":"Maria"}', cookies: { a: 'b' }, headers: { Authorization: 'Bearer x' } },
    });

    expect(evento.user).toEqual({ id: '7' });
    expect(evento.request).toEqual({ url: 'https://api/formularios' });
  });

  it('rastro de console: só o texto, sem os objetos logados', async () => {
    const { limparRastro } = await carregar('');
    const rastro = limparRastro({
      category: 'console',
      message: 'Sincronização: falha',
      data: { arguments: [{ titular: 'Maria' }] },
    });

    expect(rastro).toEqual({ category: 'console', message: 'Sincronização: falha', data: undefined });
  });
});
