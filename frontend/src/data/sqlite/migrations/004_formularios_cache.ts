import type { Migration } from './001_initial';

/**
 * Cria a tabela `formularios` para armazenar o cache completo dos
 * formulários no SQLite local, permitindo leitura offline (SQLite-first).
 */
export const migration004FormulariosCache: Migration = {
  version: 4,
  statements: [
    `CREATE TABLE IF NOT EXISTS formularios (
      id TEXT PRIMARY KEY NOT NULL,
      payload TEXT NOT NULL,
      updatedAt INTEGER NOT NULL
    );`,
    `CREATE INDEX IF NOT EXISTS idx_formularios_updatedAt ON formularios (updatedAt);`,
  ],
};

