import type { Migration } from './001_initial';

/**
 * Remove a tabela `vistorias`: era um segundo cache da lista da Home, com os
 * mesmos dados do cache `formularios`. A lista offline agora é montada a
 * partir de `formularios` (que já tem o formulário completo).
 */
export const migration005RemoverCacheVistorias: Migration = {
  version: 5,
  statements: ['DROP TABLE IF EXISTS vistorias;'],
};
