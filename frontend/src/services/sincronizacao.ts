import { iniciarSincronizacaoAutomatica, syncEngine } from '@/sync';
import { FORMULARIOS_ENTITY, sincronizarItemFormulario } from './FormularioService';

/**
 * Registra quem envia cada entidade da fila offline e liga os gatilhos
 * automáticos. Para incluir uma entidade nova, basta registrar o handler dela aqui.
 *
 * Retorna a função que desliga a sincronização automática (usar no logout).
 */
export const iniciarSincronizacao = (): (() => void) => {
  syncEngine.registrar(FORMULARIOS_ENTITY, sincronizarItemFormulario);
  return iniciarSincronizacaoAutomatica();
};
