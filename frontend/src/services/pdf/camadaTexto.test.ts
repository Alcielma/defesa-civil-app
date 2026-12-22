import { vi } from 'vitest';
import type { jsPDF } from 'jspdf';
import { escreverCamadaTexto, LinhaTexto, normalizarTextoPdf } from './camadaTexto';

describe('normalizarTextoPdf', () => {
  it('mantém os acentos do português', () => {
    expect(normalizarTextoPdf('Edificação  em   São João — ÁREA')).toBe('Edificação em São João - ÁREA');
  });

  it('troca pontuação tipográfica e descarta o que a fonte do PDF não tem', () => {
    expect(normalizarTextoPdf('“Risco” alto… ✓ 🏠')).toBe('"Risco" alto...');
  });
});

describe('escreverCamadaTexto', () => {
  const pdfFalso = (larguraNatural: number) => {
    const pdf = {
      setFont: vi.fn(),
      setFontSize: vi.fn(),
      getTextWidth: vi.fn(() => larguraNatural),
      text: vi.fn(),
    };
    return pdf;
  };

  const linha = (extra: Partial<LinhaTexto> = {}): LinhaTexto => ({
    texto: 'GRAU DE RISCO',
    x: 10,
    y: 20,
    largura: 30,
    altura: 4,
    fonte: 3.5,
    negrito: false,
    ...extra,
  });

  it('escreve o texto invisível, esticado para a largura que ele tem na imagem', () => {
    const pdf = pdfFalso(25);

    escreverCamadaTexto(pdf as unknown as jsPDF, [linha()]);

    expect(pdf.text).toHaveBeenCalledWith(
      'GRAU DE RISCO',
      10,
      expect.any(Number),
      expect.objectContaining({ renderingMode: 'invisible', horizontalScale: 30 / 25 })
    );
    // Fonte em pontos a partir dos mm da tela.
    expect(pdf.setFontSize).toHaveBeenCalledWith(expect.closeTo(3.5 * (72 / 25.4), 5));
  });

  it('a linha de base fica dentro do retângulo da palavra', () => {
    const pdf = pdfFalso(25);

    escreverCamadaTexto(pdf as unknown as jsPDF, [linha()]);

    const y = pdf.text.mock.calls[0][2] as number;
    expect(y).toBeGreaterThan(20);
    expect(y).toBeLessThan(24);
  });

  it('usa a Helvetica em negrito para o texto em negrito (mesmas medidas da Arial)', () => {
    const pdf = pdfFalso(25);

    escreverCamadaTexto(pdf as unknown as jsPDF, [linha({ negrito: true })]);

    expect(pdf.setFont).toHaveBeenCalledWith('helvetica', 'bold');
  });
});
