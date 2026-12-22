import type { jsPDF } from 'jspdf';

/**
 * Camada de texto invisível do PDF.
 *
 * Cada folha vai para o PDF como imagem (é o que garante que ele fique igual
 * à tela). Por cima dela, este módulo escreve o mesmo texto, na mesma posição
 * e invisível — a técnica dos PDFs digitalizados com OCR. Assim dá para
 * pesquisar (Ctrl+F), selecionar e copiar o texto do documento.
 */

/** Uma linha de texto da folha, em mm a partir do canto superior esquerdo da A4. */
export interface LinhaTexto {
  texto: string;
  x: number;
  y: number;
  largura: number;
  altura: number;
  /** Tamanho da fonte, em mm. */
  fonte: number;
  negrito: boolean;
}

const LARGURA_A4_MM = 210;
const ALTURA_A4_MM = 297;
const PT_POR_MM = 72 / 25.4;

/** Métricas da Arial (fonte do documento) e da Helvetica do PDF, que são iguais. */
const ASCENDENTE = 0.905;
const ALTURA_CONTEUDO = 0.905 + 0.212;

/**
 * A fonte padrão do PDF só tem os caracteres do Latin-1 (o que inclui os
 * acentos do português). Troca a pontuação tipográfica pela equivalente e
 * descarta o resto (ícones, emojis), que não teria como ser pesquisado.
 */
export const normalizarTextoPdf = (texto: string): string =>
  texto
    .replace(/[–—]/g, '-')
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/…/g, '...')
    .replace(/[^\x20-\x7e\xa0-\xff]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

const ehNegrito = (peso: string): boolean => peso === 'bold' || Number(peso) >= 600;

/**
 * Lê as linhas de texto de uma folha já renderizada, palavra por palavra,
 * agrupando as palavras que estão na mesma linha visual.
 */
export const extrairLinhasTexto = (folha: HTMLElement): LinhaTexto[] => {
  const caixa = folha.getBoundingClientRect();
  if (!caixa.width || !caixa.height) return [];
  const mmX = LARGURA_A4_MM / caixa.width;
  const mmY = ALTURA_A4_MM / caixa.height;

  const linhas: LinhaTexto[] = [];
  const trecho = document.createRange();
  const percurso = document.createTreeWalker(folha, NodeFilter.SHOW_TEXT);

  for (let no = percurso.nextNode() as Text | null; no; no = percurso.nextNode() as Text | null) {
    const elemento = no.parentElement;
    const conteudo = no.data;
    if (!elemento || !conteudo.trim()) continue;

    const estilo = getComputedStyle(elemento);
    if (estilo.visibility === 'hidden') continue;
    const fontePx = parseFloat(estilo.fontSize) || 12;
    const negrito = ehNegrito(estilo.fontWeight);
    const maiusculas = estilo.textTransform === 'uppercase';

    let atual: { palavras: string[]; esquerda: number; direita: number; topo: number; base: number } | null = null;
    const fechar = () => {
      if (!atual) return;
      const bruto = atual.palavras.join(' ');
      const texto = normalizarTextoPdf(maiusculas ? bruto.toUpperCase() : bruto);
      if (texto) {
        linhas.push({
          texto,
          x: (atual.esquerda - caixa.left) * mmX,
          y: (atual.topo - caixa.top) * mmY,
          largura: (atual.direita - atual.esquerda) * mmX,
          altura: (atual.base - atual.topo) * mmY,
          fonte: fontePx * mmY,
          negrito,
        });
      }
      atual = null;
    };

    for (const palavra of conteudo.matchAll(/\S+/g)) {
      const inicio = palavra.index ?? 0;
      trecho.setStart(no, inicio);
      trecho.setEnd(no, inicio + palavra[0].length);
      const r = trecho.getBoundingClientRect();
      if (!r.width || !r.height) continue;

      const mesmaLinha = atual && Math.abs(r.top - atual.topo) < r.height / 2 && r.left >= atual.direita - 1;
      if (atual && mesmaLinha) {
        atual.palavras.push(palavra[0]);
        atual.direita = r.right;
        atual.base = Math.max(atual.base, r.bottom);
      } else {
        fechar();
        atual = { palavras: [palavra[0]], esquerda: r.left, direita: r.right, topo: r.top, base: r.bottom };
      }
    }
    fechar();
  }

  return linhas;
};

/**
 * Escreve as linhas invisíveis na página atual do PDF. Cada linha é esticada
 * ou encolhida na horizontal para ocupar exatamente a largura que tem na
 * imagem, para a seleção e a busca marcarem o lugar certo.
 */
export const escreverCamadaTexto = (pdf: jsPDF, linhas: LinhaTexto[]): void => {
  for (const linha of linhas) {
    pdf.setFont('helvetica', linha.negrito ? 'bold' : 'normal');
    pdf.setFontSize(linha.fonte * PT_POR_MM);
    const larguraNatural = pdf.getTextWidth(linha.texto);
    if (!larguraNatural) continue;

    // Linha de base: o retângulo da palavra cobre ascendente + descendente da fonte.
    const sobra = Math.max(0, linha.altura - linha.fonte * ALTURA_CONTEUDO) / 2;
    pdf.text(linha.texto, linha.x, linha.y + sobra + linha.fonte * ASCENDENTE, {
      renderingMode: 'invisible',
      horizontalScale: linha.largura / larguraNatural,
    });
  }
};
