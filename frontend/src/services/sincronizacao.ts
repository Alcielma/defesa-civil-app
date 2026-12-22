import { iniciarSincronizacaoAutomatica, syncEngine } from '@/sync';
import { limparFotosOrfas, sincronizarItemFormulario } from './EnvioFormularioService';
import { FORMULARIOS_ENTITY } from './formularioCache';

/**
 * Registra quem envia cada entidade da fila offline e liga os gatilhos
 * automáticos para o agente logado (só as vistorias dele são enviadas).
 * Para incluir uma entidade nova, basta registrar o handler dela aqui.
 *
 * Retorna a função que desliga a sincronização automática (usar no logout).
 */
export const iniciarSincronizacao = (usuarioId: string): (() => void) => {
  syncEngine.definirUsuario(usuarioId);
  syncEngine.registrar(FORMULARIOS_ENTITY, sincronizarItemFormulario);
  void limparFotosOrfas();
  const pararGatilhos = iniciarSincronizacaoAutomatica();
  return () => {
    pararGatilhos();
    syncEngine.definirUsuario(null);
  };
};
