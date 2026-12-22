import { vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  salvar: vi.fn(async () => 'foto-local://nova.jpg'),
  urlExibicao: vi.fn(async () => ({ url: 'blob:abc', revogar: vi.fn() })),
  compactar: vi.fn(async () => 'data:image/jpeg;base64,AAA'),
}));

vi.mock('@/data', () => ({
  ehFotoLocal: (v: string) => v.startsWith('foto-local://'),
  fotoLocalStore: { salvar: mocks.salvar, urlExibicao: mocks.urlExibicao },
  baixarFotoComoDataUrl: vi.fn(),
}));
vi.mock('@/utils/compactarImagem', () => ({ compactarImagem: mocks.compactar }));

const { fotoService } = await import('./FotoService');

beforeEach(() => vi.clearAllMocks());

describe('fotoService', () => {
  it('guardar: compacta com as opções do campo e grava no aparelho', async () => {
    const arquivo = new Blob(['x'], { type: 'image/png' });

    const referencia = await fotoService.guardar(arquivo, { dimensaoMaxima: 800, qualidade: 0.5 });

    expect(mocks.compactar).toHaveBeenCalledWith(arquivo, 800, 0.5);
    expect(mocks.salvar).toHaveBeenCalledWith('data:image/jpeg;base64,AAA');
    expect(referencia).toBe('foto-local://nova.jpg');
  });

  it('urlExibicao: foto do aparelho vira URL que precisa ser liberada', async () => {
    const foto = await fotoService.urlExibicao('foto-local://a.jpg');

    expect(foto.url).toBe('blob:abc');
    foto.liberar();
    const { revogar } = await mocks.urlExibicao.mock.results[0].value;
    expect(revogar).toHaveBeenCalled();
  });

  it('urlExibicao: foto do servidor ou base64 é usada como está', async () => {
    const foto = await fotoService.urlExibicao('https://api/storage/a.jpg');

    expect(foto.url).toBe('https://api/storage/a.jpg');
    expect(mocks.urlExibicao).not.toHaveBeenCalled();
  });
});
