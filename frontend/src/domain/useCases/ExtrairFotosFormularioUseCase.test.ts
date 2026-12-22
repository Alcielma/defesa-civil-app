import { FORMULARIO_INICIAL_VAZIO, ROTULOS_IMAGENS_FORMULARIO } from '@/domain/entities';
import { agruparFotosEmPaginas, extrairFotosFormulario } from './ExtrairFotosFormularioUseCase';

const formulario = {
  ...FORMULARIO_INICIAL_VAZIO,
  caracteristicasImovel: {
    ...FORMULARIO_INICIAL_VAZIO.caracteristicasImovel,
    imagemLocalizacao: ['a.jpg', ' ', 'b.jpg'],
  },
  intervencoes: { ...FORMULARIO_INICIAL_VAZIO.intervencoes, imagemPiso: ['c.jpg'] },
};

describe('extrairFotosFormulario', () => {
  it('lista as fotos na ordem do documento, numerando campos com várias fotos', () => {
    const rotuloLocalizacao = ROTULOS_IMAGENS_FORMULARIO.imagemLocalizacao;

    expect(extrairFotosFormulario(formulario)).toEqual([
      { label: `${rotuloLocalizacao} (1)`, url: 'a.jpg' },
      { label: `${rotuloLocalizacao} (2)`, url: 'b.jpg' },
      { label: ROTULOS_IMAGENS_FORMULARIO.imagemPisoIntervencao, url: 'c.jpg' },
    ]);
  });

  it('formulário sem fotos não gera páginas', () => {
    expect(agruparFotosEmPaginas(extrairFotosFormulario(FORMULARIO_INICIAL_VAZIO))).toEqual([]);
  });
});

describe('agruparFotosEmPaginas', () => {
  it('coloca 4 fotos por folha', () => {
    const fotos = Array.from({ length: 9 }, (_, i) => ({ label: `F${i}`, url: `${i}.jpg` }));
    expect(agruparFotosEmPaginas(fotos).map((p) => p.length)).toEqual([4, 4, 1]);
  });
});
