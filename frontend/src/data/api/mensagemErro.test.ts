import { mensagemParaAgente } from './mensagemErro';

describe('mensagemParaAgente', () => {
  it('nunca repassa a mensagem técnica do servidor', () => {
    const erro = { message: 'SQLSTATE[42P01]: Undefined table: relation "protocolo_sequencias"', status: 500 };
    expect(mensagemParaAgente(erro)).toBe('O servidor está com um problema no momento.');
  });

  it.each([
    [0, 'Sem conexão com o servidor.'],
    [401, 'Sessão expirada. Entre novamente.'],
    [403, 'Sem permissão para enviar esta vistoria.'],
    [413, 'As fotos são grandes demais para o servidor.'],
    [422, 'O servidor recusou alguns campos. Abra a vistoria e confira os dados.'],
    [503, 'O servidor está com um problema no momento.'],
    [418, 'O servidor recusou o envio (código 418).'],
  ])('status %i → %s', (status, esperado) => {
    expect(mensagemParaAgente({ message: 'The given data was invalid.', status })).toBe(esperado);
  });

  it('falha do próprio app (não é resposta do servidor)', () => {
    expect(mensagemParaAgente(new Error('Cannot read properties of undefined'))).toBe(
      'Erro no aplicativo ao preparar o envio.'
    );
  });
});
