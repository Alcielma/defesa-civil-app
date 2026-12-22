import { Component, ReactNode } from 'react';
import './ErroInesperado.css';

interface ErroInesperadoProps {
  children: ReactNode;
}

interface ErroInesperadoState {
  erro: boolean;
}

/**
 * Se uma tela quebrar, mostra uma mensagem com "Recarregar" em vez de deixar
 * o app em branco (sem isso, o React desmonta tudo). O registro do erro
 * (Sentry) é feito no `createRoot`, em `main.tsx`.
 */
class ErroInesperado extends Component<ErroInesperadoProps, ErroInesperadoState> {
  state: ErroInesperadoState = { erro: false };

  static getDerivedStateFromError(): ErroInesperadoState {
    return { erro: true };
  }

  render() {
    if (!this.state.erro) return this.props.children;
    return (
      <div className="erro-inesperado" role="alert">
        <h1 className="erro-inesperado__titulo">Algo deu errado nesta tela</h1>
        <p className="erro-inesperado__texto">
          As vistorias já salvas no aparelho continuam guardadas. Recarregue o app para continuar.
        </p>
        <button
          type="button"
          className="erro-inesperado__botao"
          onClick={() => window.location.reload()}
        >
          Recarregar o app
        </button>
      </div>
    );
  }
}

export default ErroInesperado;
