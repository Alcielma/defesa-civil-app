import { gerarUuid } from './uuid';

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe('gerarUuid', () => {
  it('gera UUID v4', () => {
    expect(gerarUuid()).toMatch(UUID_V4);
  });

  describe('sem crypto.randomUUID (app aberto por http://IP na rede local)', () => {
    beforeEach(() => {
      // Sombreia o método do protótipo só nesta instância.
      Object.defineProperty(crypto, 'randomUUID', { value: undefined, configurable: true });
    });

    afterEach(() => {
      delete (crypto as { randomUUID?: unknown }).randomUUID;
    });

    it('continua gerando UUID v4 únicos', () => {
      const a = gerarUuid();
      const b = gerarUuid();

      expect(a).toMatch(UUID_V4);
      expect(a).not.toBe(b);
    });
  });
});
