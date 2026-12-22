import { vi } from 'vitest';
import { FORMULARIO_INICIAL_VAZIO, FormularioVistoria } from '@/domain/entities';

const linhas = vi.hoisted(() => new Map<string, Record<string, unknown>>());

vi.mock('../data', () => ({
  ehFotoLocal: (v: string) => v.startsWith('foto-local://'),
  localDb: {
    rascunhos: async () => ({
      get: async (chave: string) => linhas.get(chave),
      getByUser: async (userId: string) =>
        [...linhas.values()].filter((l) => l.userId === userId),
      getAll: async () => [...linhas.values()],
      put: async (linha: Record<string, unknown>) => {
        linhas.set(linha.chave as string, linha);
      },
      delete: async (chave: string) => {
        linhas.delete(chave);
      },
    }),
  },
}));

const { rascunhoService } = await import('./RascunhoService');

const formulario = (titular: string): FormularioVistoria => ({
  ...FORMULARIO_INICIAL_VAZIO,
  identificacao: { ...FORMULARIO_INICIAL_VAZIO.identificacao, titular, numero: '12a' },
});

beforeEach(() => linhas.clear());

describe('rascunhoService', () => {
  it('guarda e devolve o formulário exatamente como foi digitado', async () => {
    await rascunhoService.salvar('1', null, 5, formulario('Maria'));

    const rascunho = await rascunhoService.obter('1', null);

    expect(rascunho?.etapa).toBe(5);
    expect(rascunho?.vistoriaId).toBeNull();
    // Valor ainda inválido também volta, para o agente corrigir.
    expect(rascunho?.formulario.identificacao).toMatchObject({ titular: 'Maria', numero: '12a' });
  });

  it('rascunho de uma versão anterior do app ganha os campos novos com valor padrão', async () => {
    linhas.set('1:novo', {
      chave: '1:novo',
      userId: '1',
      vistoriaId: null,
      etapa: 2,
      payload: { identificacao: { titular: 'Antigo' } }, // sem as outras seções
      updatedAt: 1,
    });

    const rascunho = await rascunhoService.obter('1', null);

    expect(rascunho?.formulario.identificacao.titular).toBe('Antigo');
    expect(rascunho?.formulario.identificacao.localidade).toBe('');
    expect(rascunho?.formulario.conclusao).toEqual(FORMULARIO_INICIAL_VAZIO.conclusao);
  });

  it('cada agente só vê os próprios rascunhos', async () => {
    await rascunhoService.salvar('1', null, 1, formulario('Do agente 1'));
    await rascunhoService.salvar('2', null, 1, formulario('Do agente 2'));

    const doAgente1 = await rascunhoService.listar('1');

    expect(doAgente1.map((r) => r.formulario.identificacao.titular)).toEqual(['Do agente 1']);
    expect(await rascunhoService.obter('1', 'fila-x')).toBeNull();
  });

  it('nova vistoria e edição de vistoria da fila são rascunhos separados', async () => {
    await rascunhoService.salvar('1', null, 1, formulario('Nova'));
    await rascunhoService.salvar('1', 'fila-9', 3, formulario('Editada'));
    await rascunhoService.descartar('1', null);

    expect(await rascunhoService.obter('1', null)).toBeNull();
    expect((await rascunhoService.obter('1', 'fila-9'))?.formulario.identificacao.titular).toBe('Editada');
  });

  it('informa as fotos locais usadas por rascunhos de qualquer agente', async () => {
    const comFoto = (ref: string): FormularioVistoria => ({
      ...FORMULARIO_INICIAL_VAZIO,
      estrutura: { ...FORMULARIO_INICIAL_VAZIO.estrutura, imagemEstrutura: [ref, 'https://api/x.jpg'] },
    });
    await rascunhoService.salvar('1', null, 4, comFoto('foto-local://a.jpg'));
    await rascunhoService.salvar('2', null, 4, comFoto('foto-local://b.jpg'));

    expect((await rascunhoService.referenciasFotosLocais()).sort()).toEqual([
      'foto-local://a.jpg',
      'foto-local://b.jpg',
    ]);
  });
});
