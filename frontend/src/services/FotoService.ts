import { baixarFotoComoDataUrl, ehFotoLocal, fotoLocalStore } from '@/data';
import { compactarImagem } from '@/utils/compactarImagem';

export interface OpcoesCompactacao {
  /** Maior lado (largura ou altura) da imagem final, em px. */
  dimensaoMaxima: number;
  /** Qualidade do JPEG final, de 0 a 1. */
  qualidade: number;
}

/** URL pronta para o `<img>`. `liberar()` solta a memória quando a imagem sai da tela. */
export interface FotoExibivel {
  url: string;
  liberar: () => void;
}

/**
 * Ponto único da interface para as fotos da vistoria. As telas não sabem se a
 * foto está num arquivo do aparelho (`foto-local://`), em base64 ou no
 * servidor: pedem aqui o que precisam.
 */
export class FotoService {
  /** A foto ainda está só no aparelho (vistoria na fila ou em rascunho)? */
  ehLocal(valor: string): boolean {
    return ehFotoLocal(valor);
  }

  /**
   * Compacta a foto escolhida (câmera ou galeria) e a guarda no aparelho.
   * Devolve a referência curta que o formulário guarda no lugar da imagem.
   */
  async guardar(arquivo: Blob, { dimensaoMaxima, qualidade }: OpcoesCompactacao): Promise<string> {
    const jpeg = await compactarImagem(arquivo, dimensaoMaxima, qualidade);
    return fotoLocalStore.salvar(jpeg);
  }

  /** URL para exibir uma foto do formulário, em qualquer um dos formatos guardados. */
  async urlExibicao(valor: string): Promise<FotoExibivel> {
    if (!ehFotoLocal(valor)) return { url: valor, liberar: () => undefined };
    const { url, revogar } = await fotoLocalStore.urlExibicao(valor);
    return { url, liberar: revogar };
  }

  /** Foto do servidor como data:URL (ou `null` se não carregar). */
  baixarComoDataUrl(url: string): Promise<string | null> {
    return baixarFotoComoDataUrl(url);
  }
}

export const fotoService = new FotoService();
