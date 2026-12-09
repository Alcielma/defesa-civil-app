/** Campo do backend → etapa e nome do campo na tela. */
const CAMPOS_BACKEND: Record<string, { etapa: number; campo: string }> = {
  localidade: { etapa: 1, campo: 'localidade' },
  setor: { etapa: 1, campo: 'setor' },
  titular: { etapa: 1, campo: 'titular' },
  endereco: { etapa: 1, campo: 'endereco' },
  numero: { etapa: 1, campo: 'numero' },
  localizacao: { etapa: 2, campo: 'localizacao' },
  causas_problemas: { etapa: 2, campo: 'principaisCausas' },
  num_pavimentos: { etapa: 3, campo: 'numeroPavimentos' },
  area_aproximada: { etapa: 3, campo: 'areaAproximada' },
  num_comodos: { etapa: 3, campo: 'numeroComodos' },
  num_dormitorios: { etapa: 3, campo: 'numeroDormitorios' },
  tempo_construcao_anos: { etapa: 3, campo: 'tempoConstrucao' },
  piso: { etapa: 3, campo: 'piso' },
  piso_especificacao: { etapa: 3, campo: 'outroPisoEspecificacao' },
  situacao_piso: { etapa: 3, campo: 'situacaoPiso' },
  estrutura: { etapa: 4, campo: 'estrutura' },
  estrutura_especificacao: { etapa: 4, campo: 'outraEstruturaEspecificacao' },
  vedacao: { etapa: 4, campo: 'vedacao' },
  vedacao_especificacao: { etapa: 4, campo: 'outraVedacaoEspecificacao' },
  situacao_parede: { etapa: 4, campo: 'situacaoParede' },
  revestimento_externo: { etapa: 5, campo: 'revestimentoExterno' },
  revestimento_externo_especificacao: { etapa: 5, campo: 'outroRevestimentoExternoEspecificacao' },
  percentual_revestimento_externo: { etapa: 5, campo: 'percentualRevestimentoExterno' },
  percentual_revestimento_interno: { etapa: 5, campo: 'percentualRevestimentoInterno' },
  revestimento_interno: { etapa: 5, campo: 'revestimentoInterno' },
  revestimento_interno_especificacao: { etapa: 5, campo: 'outroRevestimentoInternoEspecificacao' },
  cobertura: { etapa: 5, campo: 'cobertura' },
  cobertura_especificacao: { etapa: 5, campo: 'outraCoberturaEspecificacao' },
  conservacao_cobertura: { etapa: 6, campo: 'conservacaoCobertura' },
  conservacao_edificacao: { etapa: 6, campo: 'conservacaoEdificacao' },
  instalacao_eletrica: { etapa: 6, campo: 'instalacaoEletrica' },
  sanitario: { etapa: 6, campo: 'sanitario' },
  sanitario_especificacao: { etapa: 6, campo: 'outroSanitarioEspecificacao' },
  destino_esgoto_primario: { etapa: 7, campo: 'destinoEsgoto' },
  destino_esgoto_primario_especificacao: { etapa: 7, campo: 'outroDestinoEsgotoEspecificacao' },
  destino_aguas_servidas: { etapa: 7, campo: 'destinoAguasServidas' },
  destino_aguas_servidas_especificacao: { etapa: 7, campo: 'outroDestinoAguasServidasEspecificacao' },
  destino_lixo: { etapa: 7, campo: 'destinoLixo' },
  destino_lixo_especificacao: { etapa: 7, campo: 'outroDestinoLixoEspecificacao' },
  intervencao_parede: { etapa: 8, campo: 'parede' },
  intervencao_coberta: { etapa: 8, campo: 'coberta' },
  indicacao_atuacao: { etapa: 8, campo: 'indicacaoAtuacao' },
  indicacao_demolicao: { etapa: 8, campo: 'indicacaoDemolicao' },
  intervencao_piso: { etapa: 8, campo: 'piso' },
  observacoes: { etapa: 9, campo: 'observacoes' },
  motivo_remocao: { etapa: 10, campo: 'motivoRemocao' },
  motivo_remocao_especificacao: { etapa: 10, campo: 'outroMotivoRemocaoEspecificacao' },
  encaminhamentos: { etapa: 10, campo: 'encaminhamentos' },
  grau_risco: { etapa: 11, campo: 'grauRisco' },
  analista_tecnico: { etapa: 12, campo: 'analistaTecnico' },
  chefia_gerente: { etapa: 12, campo: 'chefiaGerente' },
  data_conclusao: { etapa: 12, campo: 'data' },
};

/**
 * Converte os erros de validação do Laravel (422) para a etapa/campos da
 * tela. Devolve a primeira etapa que tiver erro, ou `null` se nenhum campo
 * for reconhecido.
 */
export const mapearErrosBackend = (
  errors: Record<string, string[]> | undefined
): { etapa: number; erros: Record<string, string> } | null => {
  if (!errors) return null;
  const porEtapa = new Map<number, Record<string, string>>();
  for (const [chave, mensagens] of Object.entries(errors)) {
    // `causas_problemas.0` → `causas_problemas`
    const destino = CAMPOS_BACKEND[chave.split('.')[0]];
    if (!destino) continue;
    const erros = porEtapa.get(destino.etapa) ?? {};
    erros[destino.campo] ??= mensagens[0];
    porEtapa.set(destino.etapa, erros);
  }
  if (porEtapa.size === 0) return null;
  const etapa = Math.min(...porEtapa.keys());
  return { etapa, erros: porEtapa.get(etapa)! };
};

