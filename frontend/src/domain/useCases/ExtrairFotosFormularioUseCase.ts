import { FormularioVistoria, ROTULOS_IMAGENS_FORMULARIO } from '@/domain/entities';

export interface FotoDocumento {
  /** Rótulo exibido sob a foto ("Localização (2)"). */
  label: string;
  /** Valor guardado no formulário (`foto-local://`, `data:` ou URL). */
  url: string;
}

/** Quantas fotos cabem em cada folha do documento (grade 2×2). */
export const FOTOS_POR_PAGINA = 4;

/**
 * Campos de foto na ordem em que aparecem no documento. A chave é a usada em
 * `ROTULOS_IMAGENS_FORMULARIO` (o piso de intervenção tem chave própria para
 * não se confundir com o piso do padrão construtivo).
 */
const CAMPOS_FOTO: Array<[chaveRotulo: string, ler: (f: FormularioVistoria) => string[]]> = [
  ['imagemLocalizacao', (f) => f.caracteristicasImovel.imagemLocalizacao],
  ['imagemPrincipaisCausas', (f) => f.caracteristicasImovel.imagemPrincipaisCausas],
  ['imagemPiso', (f) => f.padraoConstrutivo.imagemPiso],
  ['imagemSituacaoPiso', (f) => f.padraoConstrutivo.imagemSituacaoPiso],
  ['imagemEstrutura', (f) => f.estrutura.imagemEstrutura],
  ['imagemVedacao', (f) => f.estrutura.imagemVedacao],
  ['imagemSituacaoParede', (f) => f.estrutura.imagemSituacaoParede],
  ['imagemRevestimentoExterno', (f) => f.revestimentos.imagemRevestimentoExterno],
  ['imagemRevestimentoInterno', (f) => f.revestimentos.imagemRevestimentoInterno],
  ['imagemCobertura', (f) => f.revestimentos.imagemCobertura],
  ['imagemConservacaoCobertura', (f) => f.conservacao.imagemConservacaoCobertura],
  ['imagemConservacaoEdificacao', (f) => f.conservacao.imagemConservacaoEdificacao],
  ['imagemInstalacaoEletrica', (f) => f.conservacao.imagemInstalacaoEletrica],
  ['imagemSanitario', (f) => f.conservacao.imagemSanitario],
  ['imagemDestinoEsgoto', (f) => f.destinos.imagemDestinoEsgoto],
  ['imagemDestinoAguasServidas', (f) => f.destinos.imagemDestinoAguasServidas],
  ['imagemDestinoLixo', (f) => f.destinos.imagemDestinoLixo],
  ['imagemParede', (f) => f.intervencoes.imagemParede],
  ['imagemCoberta', (f) => f.intervencoes.imagemCoberta],
  ['imagemIndicacaoAtuacao', (f) => f.intervencoes.imagemIndicacaoAtuacao],
  ['imagemIndicacaoDemolicao', (f) => f.intervencoes.imagemIndicacaoDemolicao],
  ['imagemPisoIntervencao', (f) => f.intervencoes.imagemPiso],
  ['imagemMotivoRemocao', (f) => f.remocao.imagemMotivoRemocao],
  ['imagemEncaminhamentos', (f) => f.remocao.imagemEncaminhamentos],
];

/**
 * Lista todas as fotos do formulário, na ordem do documento, com rótulo.
 * Campos com mais de uma foto ganham numeração: "Localização (1)", "(2)"...
 */
export const extrairFotosFormulario = (formulario: FormularioVistoria): FotoDocumento[] =>
  CAMPOS_FOTO.flatMap(([chave, ler]) => {
    const lista = (ler(formulario) ?? []).map((u) => u.trim()).filter(Boolean);
    const rotulo = ROTULOS_IMAGENS_FORMULARIO[chave] || chave;
    return lista.map((url, i) => ({
      label: lista.length > 1 ? `${rotulo} (${i + 1})` : rotulo,
      url,
    }));
  });

/** Divide as fotos nas folhas do documento (`FOTOS_POR_PAGINA` por folha). */
export const agruparFotosEmPaginas = (fotos: FotoDocumento[]): FotoDocumento[][] => {
  const paginas: FotoDocumento[][] = [];
  for (let i = 0; i < fotos.length; i += FOTOS_POR_PAGINA) {
    paginas.push(fotos.slice(i, i + FOTOS_POR_PAGINA));
  }
  return paginas;
};
