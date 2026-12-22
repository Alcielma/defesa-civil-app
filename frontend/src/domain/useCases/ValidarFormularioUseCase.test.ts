import { FORMULARIO_INICIAL_VAZIO, FormularioVistoria } from '@/domain/entities';
import { validarEtapa } from './ValidarFormularioUseCase';

const com = (parcial: Partial<FormularioVistoria>): FormularioVistoria => ({
  ...FORMULARIO_INICIAL_VAZIO,
  ...parcial,
});

const identificacao = (campos: Partial<FormularioVistoria['identificacao']>) =>
  com({
    identificacao: {
      localidade: 'Centro',
      setor: '',
      titular: 'Maria',
      endereco: 'Rua A',
      numero: '',
      ...campos,
    },
  });

const padrao = (campos: Partial<FormularioVistoria['padraoConstrutivo']>) =>
  com({ padraoConstrutivo: { ...FORMULARIO_INICIAL_VAZIO.padraoConstrutivo, ...campos } });

describe('validarEtapa', () => {
  it('etapa 1: exige localidade, titular e endereço (espaços não contam)', () => {
    const erros = validarEtapa(1, identificacao({ localidade: '  ', titular: '', endereco: '' }));
    expect(Object.keys(erros).sort()).toEqual(['endereco', 'localidade', 'titular']);
  });

  it('etapa 1: respeita os tamanhos máximos do backend', () => {
    const erros = validarEtapa(1, identificacao({ titular: 'x'.repeat(256), numero: '1'.repeat(21) }));
    expect(erros.titular).toBe('Máximo de 255 caracteres');
    expect(erros.numero).toBe('Máximo de 20 caracteres');
  });

  it('etapa 2: nenhum campo obrigatório', () => {
    expect(validarEtapa(2, FORMULARIO_INICIAL_VAZIO)).toEqual({});
  });

  it('etapa 3: campos numéricos aceitam vazio e só inteiros', () => {
    expect(validarEtapa(3, padrao({ numeroPavimentos: '', numeroComodos: '5' }))).toEqual({});
    expect(validarEtapa(3, padrao({ numeroPavimentos: '2,5' })).numeroPavimentos).toBe(
      'Informe apenas números inteiros'
    );
  });

  it('etapa 3: área aceita decimal com vírgula ou ponto', () => {
    expect(validarEtapa(3, padrao({ areaAproximada: '85,5' }))).toEqual({});
    expect(validarEtapa(3, padrao({ areaAproximada: '85.5' }))).toEqual({});
    expect(validarEtapa(3, padrao({ areaAproximada: '85m' })).areaAproximada).toBeDefined();
  });

  it('etapas sem validador são livres', () => {
    expect(validarEtapa(12, FORMULARIO_INICIAL_VAZIO)).toEqual({});
  });
});
