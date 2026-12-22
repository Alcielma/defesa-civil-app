import { env } from '@/data/api/env';
import { localDb } from './localDb';
import { storageKeyValue } from './storageKeyValue';

/**
 * Sessão ativa do app (token da API + usuário). Fica na tabela `meta` do
 * SQLite, que no aparelho é criptografado — ao contrário do `localStorage`,
 * que é um arquivo em texto puro dentro do app.
 *
 * `usuario` fica como blob genérico (mesmo padrão de `authOfflineStore`)
 * para não acoplar esta camada ao tipo `Usuario`.
 */
export interface SessaoSalva {
  token: string;
  usuario: Record<string, unknown>;
}

const CHAVE_SESSAO = 'sessao';

/** Versões antigas do app guardavam a sessão no `localStorage`. */
const lerSessaoLegada = (): SessaoSalva | null => {
  const token = storageKeyValue.get(env.OFFLINE_TOKEN_KEY);
  const usuario = storageKeyValue.getJson<Record<string, unknown>>(env.OFFLINE_USER_KEY);
  return token && usuario ? { token, usuario } : null;
};

const apagarSessaoLegada = (): void => {
  storageKeyValue.remove(env.OFFLINE_TOKEN_KEY);
  storageKeyValue.remove(env.OFFLINE_USER_KEY);
};

export const sessaoStore = {
  async ler(): Promise<SessaoSalva | null> {
    const meta = await localDb.meta();
    const salva = await meta.get<SessaoSalva>(CHAVE_SESSAO);
    if (salva?.token) return salva;

    // Migra uma sessão antiga do localStorage, para o usuário não ser
    // deslogado ao atualizar o app.
    const legada = lerSessaoLegada();
    if (!legada) return null;
    await meta.set(CHAVE_SESSAO, legada);
    apagarSessaoLegada();
    return legada;
  },

  async salvar(sessao: SessaoSalva): Promise<void> {
    const meta = await localDb.meta();
    await meta.set(CHAVE_SESSAO, sessao);
    apagarSessaoLegada();
  },

  async limpar(): Promise<void> {
    apagarSessaoLegada();
    const meta = await localDb.meta();
    await meta.remove(CHAVE_SESSAO);
  },
};
