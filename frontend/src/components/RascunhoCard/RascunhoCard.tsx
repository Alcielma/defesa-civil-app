import { formatarDataHora } from '@/utils/formatters';
import './RascunhoCard.css';

export interface RascunhoCardProps {
  titular: string;
  etapa: number;
  totalEtapas: number;
  atualizadoEm: Date;
  /** `true` quando são alterações numa vistoria que já existe (ainda não salvas). */
  editando: boolean;
  onContinuar: () => void;
  onDescartar: () => void;
}

/** Aviso na Home de um formulário que ficou pela metade (rascunho salvo no aparelho). */
const RascunhoCard = ({
  titular,
  etapa,
  totalEtapas,
  atualizadoEm,
  editando,
  onContinuar,
  onDescartar,
}: RascunhoCardProps) => (
  <article className="rascunho-card" aria-label="Vistoria não concluída">
    <div className="rascunho-card__texto">
      <span className="rascunho-card__titulo">
        {editando ? 'Alterações não salvas' : 'Vistoria em preenchimento'}
      </span>
      <span className="rascunho-card__nome">{titular || 'Titular não informado'}</span>
      <span className="rascunho-card__detalhe">
        Etapa {etapa} de {totalEtapas} · salvo em {formatarDataHora(atualizadoEm)}
      </span>
    </div>
    <div className="rascunho-card__acoes">
      <button type="button" className="rascunho-card__continuar" onClick={onContinuar}>
        Continuar
      </button>
      <button type="button" className="rascunho-card__descartar" onClick={onDescartar}>
        Descartar
      </button>
    </div>
  </article>
);

export default RascunhoCard;
