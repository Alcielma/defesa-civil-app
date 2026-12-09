# 💾 SQLite & Persistência Local (`src/data/sqlite/`)

Camada responsável pelo armazenamento local no dispositivo (Android nativo e navegador web) para funcionamento offline.

---

## 📁 O que existe nesta pasta

| Arquivo / Pasta | Responsabilidade |
|---|---|
| `connection.ts` | Abre e compartilha a conexão singleton (`getDb()`), inicializa o `<jeep-sqlite>` na web e executa migrations pendentes. |
| `localDb.ts` | Repositório tipado sobre o SQLite com os stores `vistorias`, `formularios`, `queue` (`sync_queue`) e `meta`. |
| `authOfflineStore.ts` | Armazena e lê a credencial offline singleton (`id = 1`) com hash+salt PBKDF2 da senha para login sem internet. |
| `storageKeyValue.ts` | Wrapper seguro sobre `localStorage` para sessão rápida (`token` e `usuario` serializado). |
| `migrations/` | Controle versionado de schema SQLite (`001_initial.ts` até `004_formularios_cache.ts`). |
| `index.ts` | Re-exporta `localDb`, `authOfflineStore` e `storageKeyValue` (via `@/data`). |

---

## 🌐 Como funciona Web vs Android

- **Android/iOS (Capacitor nativo)**: usa diretamente `@capacitor-community/sqlite`.
- **Navegador (dev/preview)**: `ensureWebStore()` injeta o web component `<jeep-sqlite autoSave wasmPath="/assets">` e inicializa o polyfill `sql.js`.
  - O arquivo `sql-wasm.wasm` é copiado automaticamente para `public/assets/` pelo script `scripts/copy-sqlite-wasm.mjs` no `postinstall`.

---

## 🗄️ Tabelas do Banco Local

| Tabela | Origem | Uso principal |
|---|---|---|
| `meta` | `001_initial.ts` | Pares chave/valor genéricos, incluindo `schema_version`. |
| `vistorias` | `001_initial.ts` | Cache da lista de vistorias da Home (`substituirSincronizadas` atualiza o snapshot local). |
| `sync_queue` | `001_initial.ts` + `003_sync_queue_status.ts` | Fila de operações offline (`entity`, `operation`, `payload`, `attempts`, `status`, `nextAttemptAt`). |
| `auth_offline_credential` | `002_auth_offline.ts` | Linha única (`id = 1`) com a última autenticação online validada no aparelho. |
| `formularios` | `004_formularios_cache.ts` | Cache completo dos formulários por `id` para leitura **SQLite-first**. |

---

## ➕ Como adicionar uma nova Migration

1. Crie `migrations/00X_descricao.ts` exportando um objeto `Migration` (`{ version: X, statements: [...] }`).
2. Registre a nova migration no array `MIGRATIONS` em `migrations/index.ts` em ordem crescente de `version`.
3. `runMigrations(db)` compara com `schema_version` na tabela `meta` e executa automaticamente as pendentes na próxima chamada a `getDb()`.

> ⚠️ **Atenção:** nunca edite uma migration já aplicada em dispositivos existentes — sempre crie uma nova versão incremental (`ALTER TABLE`, `CREATE TABLE IF NOT EXISTS`, etc.).

