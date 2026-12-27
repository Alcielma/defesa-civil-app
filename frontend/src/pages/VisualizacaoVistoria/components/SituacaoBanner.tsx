import React from 'react';
import { SituacaoVistoria, StatusVistoria } from '@/domain/entities';
import { formatarDataHora } from '@/utils/formatters';

/**
 * Faixa no topo da tela do documento (fora da folha do PDF): diz ao agente
 * em que pé está a vistoria e, se falta, que ele precisa assinar.
 */
export const SituacaoBanner: React.FC<{ situacao: SituacaoVistoria | null }> = ({ situacao }) => {
  if (!situacao) return null;
  const { status, autenticidade } = situacao;

  if (status === StatusVistoria.PENDENTE) {
    return (
      <div className="situacao-banner situacao-banner--pendente" role="status">
        Aguardando envio. A assinatura fica disponível quando a vistoria chegar ao servidor.
      </div>
    );
  }
  if (status === StatusVistoria.ENVIADA) {
    return (
      <div className="situacao-banner situacao-banner--assinar" role="status">
        <strong>Falta sua assinatura.</strong> Confira o documento e toque em “Assinar”.
      </div>
    );
  }

  const analista = autenticidade?.assinaturas.find((a) => a.papel === 'analista_tecnico');
  const chefia = autenticidade?.assinaturas.find((a) => a.papel === 'chefia_gerente');
  return (
    <div className="situacao-banner situacao-banner--assinada" role="status">
      <strong>{status === StatusVistoria.HOMOLOGADA ? '✔ Homologada' : '✔ Assinada'}</strong>
      {analista && (
        <span>
          {' '}por {analista.nomeAssinante} em {formatarDataHora(analista.assinadoEm)}
        </span>
      )}
      {chefia && <span> · homologada por {chefia.nomeAssinante}</span>}
      {autenticidade && (
        <span className="situacao-banner__codigo">Código {autenticidade.codigoVerificador}</span>
      )}
    </div>
  );
};
