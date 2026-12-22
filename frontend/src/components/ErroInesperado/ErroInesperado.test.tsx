import { render, screen } from '@testing-library/react';
import { vi } from 'vitest';
import ErroInesperado from './ErroInesperado';

const TelaQuebrada = (): never => {
  throw new Error('quebrou');
};

describe('ErroInesperado', () => {
  it('mostra a tela com "Recarregar" em vez de deixar o app em branco', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);

    render(
      <ErroInesperado>
        <TelaQuebrada />
      </ErroInesperado>
    );

    expect(screen.getByRole('alert')).toHaveTextContent('Algo deu errado nesta tela');
    expect(screen.getByRole('button', { name: 'Recarregar o app' })).toBeInTheDocument();
  });

  it('sem erro, mostra o conteúdo normalmente', () => {
    render(
      <ErroInesperado>
        <p>Tela ok</p>
      </ErroInesperado>
    );

    expect(screen.getByText('Tela ok')).toBeInTheDocument();
  });
});
