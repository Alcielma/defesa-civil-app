/**
 * O Laravel devolve uns endpoints com o conteúdo em `{ data: ... }` e outros
 * direto no corpo. Devolve o conteúdo nos dois casos.
 */
export const extrairData = (raw: unknown): unknown =>
  raw && typeof raw === 'object' && 'data' in raw ? (raw as { data: unknown }).data : raw;
