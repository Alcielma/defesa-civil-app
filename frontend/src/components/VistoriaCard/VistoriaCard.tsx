import { Vistoria, StatusVistoria } from '@/domain/entities';
import './VistoriaCard.css';

export interface VistoriaCardProps {
  vistoria: Vistoria;
  onContinuar?: (vistoria: Vistoria) => void;
  onVerDetalhes?: (vistoria: Vistoria) => void;
}

const LABEL_STATUS: Record<StatusVistoria, string> = {
  [StatusVistoria.PENDENTE]: 'Pendente',
  [StatusVistoria.ENVIADA]: 'A assinar',
  [StatusVistoria.ASSINADA]: 'Assinada',
  [StatusVistoria.HOMOLOGADA]: 'Homologada',
};

const VistoriaCard = ({
  vistoria,
  onContinuar,
  onVerDetalhes,
}: VistoriaCardProps) => {
  // Só a vistoria da fila abre direto no formulário; as do servidor abrem o
  // documento, que tem o botão de corrigir enquanto não forem assinadas.
  const naFila = vistoria.status === StatusVistoria.PENDENTE;
  const aAssinar = vistoria.status === StatusVistoria.ENVIADA;

  const handleAcaoClick = () => {
    if (naFila) {
      onContinuar?.(vistoria);
    } else {
      onVerDetalhes?.(vistoria);
    }
  };

  return (
    <article className="vistoria-card">
      <header className="vistoria-card__header">
        <h3 className="vistoria-card__nome">{vistoria.nomeSolicitante}</h3>
        <p className="vistoria-card__endereco">{vistoria.endereco}</p>
        {vistoria.falhaEnvio && (
          <p
            className={`vistoria-card__falha vistoria-card__falha--${vistoria.falhaEnvio.tipo}`}
            role="status"
          >
            {vistoria.falhaEnvio.tipo === 'recusado'
              ? 'Recusada pelo servidor. Corrija e toque em sincronizar.'
              : 'Falha ao enviar. Nova tentativa automática.'}{' '}
            <span className="vistoria-card__falha-detalhe">({vistoria.falhaEnvio.mensagem})</span>
          </p>
        )}
      </header>

      <footer className="vistoria-card__footer">
        <span className={`vistoria-card__status vistoria-card__status--${vistoria.status.toLowerCase()}`}>
          <span className="vistoria-card__status-dot" aria-hidden="true" />
          {LABEL_STATUS[vistoria.status]}
        </span>

        {vistoria.protocolo && (
          <span className="vistoria-card__protocolo">prot. {vistoria.protocolo}</span>
        )}

        <button
          type="button"
          className={`vistoria-card__acao vistoria-card__acao--${naFila ? 'continuar' : aAssinar ? 'assinar' : 'detalhes'}`}
          onClick={handleAcaoClick}
        >
          {naFila ? 'Continuar' : aAssinar ? 'Assinar' : 'Ver detalhes'}
          <span className="vistoria-card__seta" aria-hidden="true">{'>'}</span>
        </button>
      </footer>
    </article>
  );
};

export default VistoriaCard;
