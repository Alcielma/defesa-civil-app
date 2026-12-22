import { Capacitor } from '@capacitor/core';
import { CapacitorSQLite, SQLiteConnection, SQLiteDBConnection } from '@capacitor-community/sqlite';
import { env } from '@/data/api/env';
import { gerarUuid } from '@/utils/uuid';
import { reportarErro } from '../monitoramento';
import { runMigrations } from './migrations';

const sqlite = new SQLiteConnection(CapacitorSQLite);

let webStorePromise: Promise<void> | null = null;
let dbPromise: Promise<SQLiteDBConnection> | null = null;

/**
 * No navegador (dev/preview, sem build nativo) o plugin usa um polyfill
 * baseado em wasm que guarda o banco dentro do componente <jeep-sqlite>.
 * Precisa ser registrado e inicializado uma única vez antes de abrir
 * qualquer conexão. Em iOS/Android nativos isso é um no-op.
 */
const ensureWebStore = (): Promise<void> => {
  if (Capacitor.isNativePlatform()) return Promise.resolve();
  if (!webStorePromise) {
    webStorePromise = (async () => {
      const { defineCustomElements } = await import('jeep-sqlite/loader');
      defineCustomElements(window);

      type JeepSqliteEl = HTMLElement & { autoSave?: boolean; wasmPath?: string };
      let el = document.querySelector('jeep-sqlite') as JeepSqliteEl | null;
      if (!el) {
        el = document.createElement('jeep-sqlite') as JeepSqliteEl;
        el.autoSave = true;
        // Precisa apontar para onde `sql-wasm.wasm` (da versão de sql.js
        // fixada no package.json) é servido — ver public/assets/ e
        // scripts/copy-sqlite-wasm.mjs.
        el.wasmPath = '/assets';
        document.body.appendChild(el);
      }
      await customElements.whenDefined('jeep-sqlite');
      await sqlite.initWebStore();
    })();
  }
  return webStorePromise;
};

/**
 * Garante que existe uma senha de criptografia guardada pelo plugin no
 * armazenamento seguro do sistema (Keystore/Keychain). A senha é aleatória,
 * gerada uma vez por aparelho, e o app nunca precisa lê-la de volta.
 */
const garantirSegredo = async (): Promise<void> => {
  if (!(await sqlite.isSecretStored()).result) {
    await sqlite.setEncryptionSecret(`${gerarUuid()}${gerarUuid()}`);
  }
};

/**
 * Modo de abertura no aparelho:
 * - `encryption`: banco antigo, ainda sem criptografia → é criptografado agora;
 * - `secret`: banco já criptografado, ou banco novo (já nasce criptografado).
 */
const modoCriptografia = async (dbName: string): Promise<'encryption' | 'secret'> => {
  const existe = (await sqlite.isDatabase(dbName)).result;
  if (!existe) return 'secret';
  const criptografado = (await sqlite.isDatabaseEncrypted(dbName)).result;
  return criptografado ? 'secret' : 'encryption';
};

const conectar = async (dbName: string, criptografar: boolean): Promise<SQLiteDBConnection> => {
  if ((await sqlite.isConnection(dbName, false)).result) {
    await sqlite.closeConnection(dbName, false);
  }
  if (!criptografar) {
    return sqlite.createConnection(dbName, false, 'no-encryption', env.STORAGE_DB_VERSION, false);
  }
  await garantirSegredo();
  const modo = await modoCriptografia(dbName);
  return sqlite.createConnection(dbName, true, modo, env.STORAGE_DB_VERSION, false);
};

const abrirConexao = async (): Promise<SQLiteDBConnection> => {
  await ensureWebStore();

  const dbName = env.STORAGE_DB_NAME;
  // Criptografia só no aparelho: no navegador (dev) o polyfill não suporta.
  const criptografar =
    Capacitor.isNativePlatform() && (await sqlite.isInConfigEncryption()).result === true;

  let db: SQLiteDBConnection;
  try {
    db = await conectar(dbName, criptografar);
    await db.open();
  } catch (erro) {
    if (!criptografar) throw erro;
    // Se a migração para o banco criptografado falhar, o app continua com o
    // banco como estava (os dados offline do agente valem mais que travar o
    // app). Na próxima abertura tenta criptografar de novo.
    console.error('Falha ao abrir o banco criptografado; abrindo sem criptografia.', erro);
    reportarErro(erro, { etapa: 'sqlite-criptografia' });
    db = await conectar(dbName, false);
    await db.open();
  }

  await runMigrations(db);
  return db;
};

/**
 * Retorna a conexão SQLite compartilhada pelo app, abrindo-a (e rodando
 * as migrações pendentes) na primeira chamada.
 */
export const getDb = (): Promise<SQLiteDBConnection> => {
  if (!dbPromise) {
    dbPromise = abrirConexao().catch((err) => {
      dbPromise = null;
      throw err;
    });
  }
  return dbPromise;
};
