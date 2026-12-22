import { vi } from 'vitest';

const meta = vi.hoisted(() => new Map<string, unknown>());

vi.mock('./localDb', () => ({
  localDb: {
    meta: async () => ({
      get: async (key: string) => meta.get(key),
      set: async (key: string, value: unknown) => {
        meta.set(key, value);
      },
      remove: async (key: string) => {
        meta.delete(key);
      },
    }),
  },
}));

const { sessaoStore } = await import('./sessaoStore');
const { env } = await import('@/data/api/env');

const USUARIO = { id: 7, name: 'Maria', email: 'maria@defesa.gov.br' };

beforeEach(() => {
  meta.clear();
  localStorage.clear();
});

describe('sessaoStore', () => {
  it('salva a sessão no SQLite e não no localStorage', async () => {
    await sessaoStore.salvar({ token: 'tk-1', usuario: USUARIO });

    expect(await sessaoStore.ler()).toEqual({ token: 'tk-1', usuario: USUARIO });
    expect(localStorage.getItem(env.OFFLINE_TOKEN_KEY)).toBeNull();
  });

  it('migra a sessão antiga do localStorage e apaga o token de lá', async () => {
    localStorage.setItem(env.OFFLINE_TOKEN_KEY, 'tk-legado');
    localStorage.setItem(env.OFFLINE_USER_KEY, JSON.stringify(USUARIO));

    expect(await sessaoStore.ler()).toEqual({ token: 'tk-legado', usuario: USUARIO });
    expect(localStorage.getItem(env.OFFLINE_TOKEN_KEY)).toBeNull();
    expect(localStorage.getItem(env.OFFLINE_USER_KEY)).toBeNull();
    // Já migrada: a próxima leitura vem do SQLite.
    expect(await sessaoStore.ler()).toEqual({ token: 'tk-legado', usuario: USUARIO });
  });

  it('limpar remove a sessão dos dois lugares', async () => {
    await sessaoStore.salvar({ token: 'tk-1', usuario: USUARIO });
    localStorage.setItem(env.OFFLINE_TOKEN_KEY, 'tk-legado');

    await sessaoStore.limpar();

    expect(await sessaoStore.ler()).toBeNull();
    expect(localStorage.getItem(env.OFFLINE_TOKEN_KEY)).toBeNull();
  });
});
