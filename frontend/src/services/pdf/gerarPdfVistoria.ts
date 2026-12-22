import type { jsPDF } from 'jspdf';
import { fotoService } from '../FotoService';
import { escreverCamadaTexto, extrairLinhasTexto } from './camadaTexto';

/**
 * Qualidade do JPEG de cada folha. Com a folha em 2x (192 dpi), 0,85 mantém o
 * texto nítido ao ampliar e deixa o arquivo bem menor que 0,95; o texto
 * pesquisável vem da camada invisível, não da imagem.
 */
const QUALIDADE_JPEG = 0.85;

/**
 * `html2canvas` e `jspdf` (com as dependências, centenas de KB) só são
 * baixados quando o usuário toca em "Baixar" — não pesam na abertura do app.
 * Depois da primeira vez o navegador já tem os arquivos em cache.
 */
const carregarBibliotecasPdf = async () => {
  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
    import('html2canvas'),
    import('jspdf'),
  ]);
  return { html2canvas, jsPDF };
};

/** Aguarda uma imagem carregar (ou falhar) no DOM. */
const aguardarImagem = (img: HTMLImageElement): Promise<void> =>
  new Promise((resolve) => {
    if (img.complete && img.naturalWidth > 0) {
      resolve();
      return;
    }
    img.onload = () => resolve();
    img.onerror = () => resolve(); // resolve mesmo em erro para não travar o PDF
  });

/**
 * Gera o PDF das folhas (`.pdf-page`) dentro de `documento`: cada folha vira
 * uma página A4 com a imagem da folha e o texto invisível por cima.
 */
export const gerarPdfVistoria = async (documento: HTMLElement): Promise<jsPDF> => {
  const { html2canvas, jsPDF } = await carregarBibliotecasPdf();

  // 1. Cópia fora da tela, no layout de A4 (sem o zoom da tela)
  const areaTemporaria = document.createElement('div');
  areaTemporaria.className = 'pdf-export-temp-container force-desktop-layout';
  Object.assign(areaTemporaria.style, {
    position: 'fixed',
    left: '-10000px',
    top: '0',
    width: '210mm',
    background: '#ffffff',
    zIndex: '-9999',
  });

  const copia = documento.cloneNode(true) as HTMLElement;
  Object.assign(copia.style, {
    display: 'block',
    visibility: 'visible',
    width: '210mm',
    background: '#ffffff',
  });

  areaTemporaria.appendChild(copia);
  document.body.appendChild(areaTemporaria);

  try {
    // 2. Converte TODAS as imagens remotas para base64 ANTES de capturar o canvas.
    //    Isso garante que o html2canvas nunca precisará fazer requisições externas.
    const imagens = Array.from(copia.querySelectorAll('img'));
    await Promise.all(
      imagens.map(async (img) => {
        const src = img.src;
        if (!src || src.startsWith('data:') || src.startsWith('blob:')) return;

        const base64 = await fotoService.baixarComoDataUrl(src);
        if (base64) {
          img.src = base64;
          await aguardarImagem(img);
        }

        // Garante visibilidade (a marca d'água mantém a opacidade baixa do CSS)
        img.style.display = 'block';
        if (!img.classList.contains('pdf-marca-dagua')) img.style.opacity = '1';
        img.style.visibility = 'visible';
        img.removeAttribute('crossorigin');
        img.removeAttribute('loading');
      })
    );

    // 3. Aguarda um tick extra para o layout estabilizar
    await new Promise((resolve) => setTimeout(resolve, 800));

    const pdf = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait', compress: true });
    const folhas = Array.from(copia.querySelectorAll<HTMLElement>('.pdf-page'));

    for (const [i, folha] of folhas.entries()) {
      folha.style.display = 'flex';
      folha.style.visibility = 'visible';

      // Posições do texto lidas antes da captura, com o layout final da folha.
      const linhas = extrairLinhasTexto(folha);

      // As imagens já estão em base64 na cópia: sem CORS nem requisições.
      const canvas = await html2canvas(folha, {
        scale: 2,
        useCORS: false,
        allowTaint: false,
        logging: false,
        backgroundColor: '#ffffff',
        width: folha.offsetWidth || 794,
        height: folha.offsetHeight || 1123,
        windowWidth: 800,
      });

      if (i > 0) pdf.addPage();
      pdf.addImage(canvas.toDataURL('image/jpeg', QUALIDADE_JPEG), 'JPEG', 0, 0, 210, 297, undefined, 'SLOW');
      escreverCamadaTexto(pdf, linhas);
    }

    return pdf;
  } finally {
    areaTemporaria.remove();
  }
};
