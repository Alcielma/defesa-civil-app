/**
 * Toda cor do app tem nome em `theme/variables.css`. Este teste barra cor
 * escrita direto nos outros .css (hexadecimal, `white`/`black` ou rgba com
 * números), para o tema continuar sendo o único lugar a mudar.
 * Permitido: transparências de preto/branco puros em sombras e véus.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

// Lidos do disco: no Vitest, `import '*.css?raw'` chega vazio (CSS desligado nos testes).
const SRC = join(__dirname, '..');
const arquivos: Array<[string, string]> = (readdirSync(SRC, { recursive: true }) as string[])
  .filter((arquivo) => arquivo.endsWith('.css') && !arquivo.endsWith('variables.css'))
  .map((arquivo) => [relative(SRC, join(SRC, arquivo)), readFileSync(join(SRC, arquivo), 'utf8')]);

const semComentarios = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, '');

const coresFixas = (css: string): string[] => [
  ...(semComentarios(css).match(/#[0-9a-fA-F]{3,8}\b/g) ?? []),
  ...(semComentarios(css).match(/:\s*(white|black)\b(?!-)/g) ?? []),
  ...(semComentarios(css).match(/rgba?\(\s*\d+\s*,\s*\d+\s*,\s*\d+/g) ?? []).filter(
    (rgba) => !/\(\s*(0\s*,\s*0\s*,\s*0|255\s*,\s*255\s*,\s*255)$/.test(rgba)
  ),
];

describe('cores do app', () => {
  it('encontra os .css do app, com conteúdo', () => {
    expect(arquivos.length).toBeGreaterThan(15);
    expect(arquivos.every(([, css]) => css.length > 0)).toBe(true);
  });

  it.each(arquivos)('%s usa só as variáveis do tema', (_arquivo, css) => {
    expect(coresFixas(css)).toEqual([]);
  });

  it('o teste pega cor fixa (controle)', () => {
    expect(coresFixas('a { color: #e66100; background: white; box-shadow: 0 0 1px rgba(230, 97, 0, .3); }')).toHaveLength(3);
    expect(coresFixas('a { color: var(--app-white); box-shadow: 0 0 1px rgba(0, 0, 0, .3); /* #fff */ }')).toEqual([]);
  });
});
