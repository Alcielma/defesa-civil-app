import type { OpcaoFormulario } from './formulario.types';

export const OPCOES_LOCALIZACAO: OpcaoFormulario[] = [
  { valor: 'planicie_corrego', rotulo: 'Planície / Córrego' },
  { valor: 'encosta', rotulo: 'Encosta' },
  { valor: 'topo_de_encosta', rotulo: 'Topo de Encosta' },
];

export const OPCOES_PRINCIPAIS_CAUSAS: OpcaoFormulario[] = [
  { valor: 'recalque_do_solo', rotulo: 'Recalque do Solo' },
  { valor: 'ma_conservacao', rotulo: 'Má conservação' },
  { valor: 'vicios_construtivos', rotulo: 'Vícios construtivos' },
  { valor: 'deslizamento', rotulo: 'Deslizamento' },
  { valor: 'fenda', rotulo: 'Fenda' },
  { valor: 'tombamento_de_arvore', rotulo: 'Tombamento de árvore' },
  { valor: 'deslizamento_de_fossa', rotulo: 'Deslizamento de Fossa' },
  { valor: 'imovel_atingido_por_deslizamento', rotulo: 'Imóvel Atingido por Deslizamento' },
];

export const OPCAO_PISO_OUTRO = 'Outro (Espec)';

export const OPCOES_PISO: OpcaoFormulario[] = [
  { valor: 'Terra batida', rotulo: 'Terra batida' },
  { valor: 'Cerâmica', rotulo: 'Cerâmica' },
  { valor: 'Madeira', rotulo: 'Madeira' },
  { valor: 'Cimento', rotulo: 'Cimento' },
  { valor: OPCAO_PISO_OUTRO, rotulo: 'Outro (Espec)' },
];

export const OPCOES_SITUACAO_PISO: OpcaoFormulario[] = [
  { valor: 'Rachadura', rotulo: 'Rachadura' },
  { valor: 'Abatimento', rotulo: 'Abatimento' },
];

export const OPCAO_ESTRUTURA_OUTRO = 'Outro';

export const OPCOES_ESTRUTURA: string[] = [
  'Alvenaria',
  'Madeira',
  'Concreto armado',
  'Taipa',
  'Lona',
  'Misto',
  OPCAO_ESTRUTURA_OUTRO,
];

export const OPCAO_VEDACAO_OUTRO = 'Outro (Espec)';

export const OPCOES_VEDACAO: string[] = [
  'Alvenaria',
  'Madeira',
  'Taipa',
  'Lona plástica',
  'Resto de materiais',
  'Misto',
  OPCAO_VEDACAO_OUTRO,
];

export const OPCOES_SITUACAO_PAREDE: string[] = [
  'Fissura',
  'Rachada',
  'Recalque',
  'Deslocamento',
  'Infiltração',
  'Desabamento parcial',
  'Desabamento total',
];

export const OPCAO_REVESTIMENTO_OUTRO = 'Outro (Espec)';

export const OPCOES_REVESTIMENTO: string[] = [
  'Reboco',
  'Chapisco',
  'Sem revestimento',
  OPCAO_REVESTIMENTO_OUTRO,
];

export const OPCAO_COBERTURA_OUTRO = 'Outro (Espec)';

export const OPCOES_COBERTURA: string[] = [
  'Cerâmica - inglesa',
  'Cerâmica - Inglesa',
  'Canal',
  'Amianto',
  'Laje',
  'Metálica',
  'Canalão',
  'Rest. materiais',
  OPCAO_COBERTURA_OUTRO,
];

export const OPCOES_ESTADO_CONSERVACAO: string[] = [
  'Bom',
  'Regular',
  'Precária com risco',
  'Precária sem risco',
  'Desabamento parcial',
  'Desabamento total',
];

export const OPCOES_INSTALACAO_ELETRICA: string[] = [
  'Bom',
  'Regular',
  'Precária com risco',
  'Precária sem risco',
  'Não tem',
];

export const OPCAO_SANITARIO_OUTRO = 'Outros (Espec.)';

export const OPCOES_SANITARIO: string[] = [
  'Individual interno',
  'Individual externo',
  'Coletivo',
  'Não tem',
  OPCAO_SANITARIO_OUTRO,
];

export const OPCAO_DESTINO_OUTRO = 'Outros (Espec.)';

export const OPCOES_DESTINO_ESGOTO: string[] = [
  'Direto na rede geral',
  'Galeria de águas pluviais',
  'Na fossa',
  'Vala a céu aberto',
  "Linha d'água",
  "Curso d'água",
  'No talude',
  OPCAO_DESTINO_OUTRO,
];

export const OPCOES_DESTINO_AGUAS_SERVIDAS: string[] = [
  'Direto na rede geral',
  'Galeria de águas pluviais',
  'Na fossa',
  'Vala a céu aberto',
  "Linha d'água",
  "Curso d'água",
  'No talude',
  'Canaleta',
  OPCAO_DESTINO_OUTRO,
];

export const OPCOES_DESTINO_LIXO: string[] = [
  'Coleta domiciliar',
  'C. estacionária',
  'Via pública',
  'Terreno baldio',
  "Curso d'água",
  'Talude',
  'Queima',
  'Coletivo',
  OPCAO_DESTINO_OUTRO,
];

export const OPCOES_INTERVENCAO_PAREDE: string[] = [
  'Reconstrução',
  'Recuperação',
  'Revestimento',
  'Reforço estrutural',
  'Revisão',
];

export const OPCOES_INTERVENCAO_COBERTA: string[] = [
  'Reconstrução',
  'Reposição',
  'Tratamento de madeiramento',
  'Revisão',
];

export const OPCOES_INDICACAO_INTERVENCAO: string[] = [
  'Muro confinante',
  'Imóvel',
  'Construção de risco',
  'Ocupação de área imprópria',
  'Monitoramento',
];

export const OPCOES_INTERVENCAO_PISO: string[] = [
  'Recuperação',
];

export const OPCAO_MOTIVO_REMOCAO_OUTRO = 'Outros (Espec.)';

export const OPCOES_MOTIVO_REMOCAO: string[] = [
  'Desabamento por má conservação',
  'Deslizamento de encosta',
  'Risco de deslizamento',
  OPCAO_MOTIVO_REMOCAO_OUTRO,
];

export const OPCOES_ENCAMINHAMENTOS: string[] = [
  'Monitoramento',
  'Retirada imediata',
  'Retirada em caso de chuva',
  'Auxílio moradia',
];

export const OPCOES_GRAU_RISCO: string[] = [
  'R1 Baixo',
  'R2 Médio',
  'R3 Alto',
  'R4 Muito Alto',
];

export const ROTULOS_IMAGENS_FORMULARIO: Record<string, string> = {
  imagemLocalizacao: 'Localização',
  imagemPrincipaisCausas: 'Principais Causas',
  imagemPiso: 'Piso',
  imagemSituacaoPiso: 'Situação do Piso',
  imagemEstrutura: 'Estrutura',
  imagemVedacao: 'Vedação',
  imagemSituacaoParede: 'Situação da Parede',
  imagemRevestimentoExterno: 'Revestimento Externo',
  imagemRevestimentoInterno: 'Revestimento Interno',
  imagemCobertura: 'Cobertura',
  imagemConservacaoCobertura: 'Conservação da Coberta',
  imagemConservacaoEdificacao: 'Conservação da Edificação',
  imagemInstalacaoEletrica: 'Instalação Elétrica',
  imagemSanitario: 'Sanitário',
  imagemDestinoEsgoto: 'Destino de Esgoto',
  imagemDestinoAguasServidas: 'Águas Servidas',
  imagemDestinoLixo: 'Destino de Lixo',
  imagemParede: 'Intervenção Parede',
  imagemCoberta: 'Intervenção Coberta',
  imagemIndicacaoAtuacao: 'Indicação de Atuação',
  imagemIndicacaoDemolicao: 'Indicação de Demolição',
  imagemPisoIntervencao: 'Intervenção Piso',
  imagemMotivoRemocao: 'Motivo da Remoção',
  imagemEncaminhamentos: 'Encaminhamentos',
};