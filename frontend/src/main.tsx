import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { iniciarMonitoramento, reportarErro } from './data';

// Registro remoto de erros (só liga com VITE_SENTRY_DSN). Não bloqueia a abertura.
void iniciarMonitoramento();

const container = document.getElementById('root');
const root = createRoot(container!, {
  // Erro numa tela, capturado pelo <ErroInesperado> (que mostra "Recarregar").
  onCaughtError: (erro) => {
    console.error(erro);
    reportarErro(erro, { origem: 'react-tela' });
  },
  // Erro fora de qualquer boundary.
  onUncaughtError: (erro) => {
    console.error(erro);
    reportarErro(erro, { origem: 'react' });
  },
});
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
