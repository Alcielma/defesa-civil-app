import type { Migration } from './001_initial';

/**
 * - `sync_queue.userId`: agente dono de cada vistoria da fila. Num aparelho
 *   compartilhado, a vistoria de um agente nunca é enviada com a conta de
 *   outro. Itens antigos ficam com `NULL` (sem dono conhecido).
 * - `rascunhos`: formulário em preenchimento, salvo enquanto o agente digita.
 *   Se o Android encerrar o app (ex: ao abrir a câmera), nada se perde.
 *   Um rascunho por agente e por vistoria (`chave` = `<userId>:<vistoriaId|novo>`).
 */
export const migration006DonoFilaERascunhos: Migration = {
  version: 6,
  statements: [
    `ALTER TABLE sync_queue ADD COLUMN userId TEXT;`,
    `CREATE TABLE IF NOT EXISTS rascunhos (
      chave TEXT PRIMARY KEY NOT NULL,
      userId TEXT NOT NULL,
      vistoriaId TEXT,
      etapa INTEGER NOT NULL,
      payload TEXT NOT NULL,
      updatedAt INTEGER NOT NULL
    );`,
    `CREATE INDEX IF NOT EXISTS idx_rascunhos_userId ON rascunhos (userId);`,
  ],
};
