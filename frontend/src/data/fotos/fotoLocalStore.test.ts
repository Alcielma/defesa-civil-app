import { vi } from 'vitest';

const fs = vi.hoisted(() => ({
  arquivos: [] as Array<{ name: string; type: 'file' | 'directory'; mtime: number }>,
  apagados: [] as string[],
}));

vi.mock('@capacitor/filesystem', () => ({
  Directory: { Data: 'DATA' },
  Filesystem: {
    readdir: async () => ({ files: fs.arquivos }),
    deleteFile: async ({ path }: { path: string }) => {
      fs.apagados.push(path);
    },
  },
}));

const { fotoLocalStore, ehFotoLocal, dataUrlParaBlob } = await import('./fotoLocalStore');

const HORA = 60 * 60 * 1000;

beforeEach(() => {
  fs.apagados = [];
});

describe('fotoLocalStore.removerOrfas', () => {
  it('apaga só fotos antigas que nenhum formulário usa', async () => {
    const agora = Date.now();
    fs.arquivos = [
      { name: 'em-uso.jpg', type: 'file', mtime: agora - 10 * HORA },
      { name: 'orfa-antiga.jpg', type: 'file', mtime: agora - 10 * HORA },
      { name: 'orfa-recente.jpg', type: 'file', mtime: agora - HORA },
    ];

    const total = await fotoLocalStore.removerOrfas(new Set(['foto-local://em-uso.jpg']), 6 * HORA);

    expect(total).toBe(1);
    expect(fs.apagados).toEqual(['fotos-vistoria/orfa-antiga.jpg']);
  });
});

describe('helpers', () => {
  it('reconhece referências de foto local', () => {
    expect(ehFotoLocal('foto-local://x.jpg')).toBe(true);
    expect(ehFotoLocal('data:image/jpeg;base64,AA==')).toBe(false);
    expect(ehFotoLocal('https://api/storage/x.jpg')).toBe(false);
  });

  it('converte data URL antiga em Blob com o tipo certo', () => {
    const blob = dataUrlParaBlob('data:image/png;base64,iVBORw0KGgo=');
    expect(blob.type).toBe('image/png');
    expect(blob.size).toBe(8);
  });
});
