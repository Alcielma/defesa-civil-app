import { Capacitor } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { gerarUuid } from '@/utils/uuid';

/**
 * Fotos das vistorias guardadas como ARQUIVO no aparelho, em vez de texto
 * base64 dentro do estado do React, da fila do SQLite e do JSON enviado.
 *
 * O formulário guarda só uma referência curta (`foto-local://<arquivo>.jpg`);
 * o conteúdo é lido do disco apenas na hora de exibir ou enviar.
 */
export const PREFIXO_FOTO_LOCAL = 'foto-local://';

const PASTA = 'fotos-vistoria';
const DIRETORIO = Directory.Data;

export const ehFotoLocal = (valor: string): boolean => valor.startsWith(PREFIXO_FOTO_LOCAL);

const nomeArquivo = (referencia: string): string => referencia.slice(PREFIXO_FOTO_LOCAL.length);
const caminho = (referencia: string): string => `${PASTA}/${nomeArquivo(referencia)}`;

const base64ParaBlob = (base64: string, tipo: string): Blob => {
  const binario = atob(base64);
  const bytes = new Uint8Array(binario.length);
  for (let i = 0; i < binario.length; i++) bytes[i] = binario.charCodeAt(i);
  return new Blob([bytes], { type: tipo });
};

/** Converte um `data:image/...;base64,...` (formato antigo das fotos) em Blob. */
export const dataUrlParaBlob = (dataUrl: string): Blob => {
  const [cabecalho, base64 = ''] = dataUrl.split(',', 2);
  const tipo = /^data:([^;]+)/.exec(cabecalho)?.[1] ?? 'image/jpeg';
  return base64ParaBlob(base64, tipo);
};

export const fotoLocalStore = {
  /** Grava a foto (data URL JPEG) e devolve a referência para guardar no formulário. */
  async salvar(dataUrl: string): Promise<string> {
    const referencia = `${PREFIXO_FOTO_LOCAL}${gerarUuid()}.jpg`;
    await Filesystem.writeFile({
      path: caminho(referencia),
      data: dataUrl.slice(dataUrl.indexOf(',') + 1),
      directory: DIRETORIO,
      recursive: true,
    });
    return referencia;
  },

  /** Conteúdo da foto, para envio por multipart. */
  async lerBlob(referencia: string): Promise<Blob> {
    if (Capacitor.isNativePlatform()) {
      // No aparelho o WebView serve o arquivo direto: nada de base64 em memória.
      const { uri } = await Filesystem.getUri({ path: caminho(referencia), directory: DIRETORIO });
      return (await fetch(Capacitor.convertFileSrc(uri))).blob();
    }
    const { data } = await Filesystem.readFile({ path: caminho(referencia), directory: DIRETORIO });
    return data instanceof Blob ? data : base64ParaBlob(data, 'image/jpeg');
  },

  /**
   * URL para usar no `<img>`. No navegador é um `blob:` que precisa ser
   * liberado com `revogar()` quando a imagem sair da tela.
   */
  async urlExibicao(referencia: string): Promise<{ url: string; revogar: () => void }> {
    if (Capacitor.isNativePlatform()) {
      const { uri } = await Filesystem.getUri({ path: caminho(referencia), directory: DIRETORIO });
      return { url: Capacitor.convertFileSrc(uri), revogar: () => undefined };
    }
    const url = URL.createObjectURL(await this.lerBlob(referencia));
    return { url, revogar: () => URL.revokeObjectURL(url) };
  },

  async remover(referencia: string): Promise<void> {
    try {
      await Filesystem.deleteFile({ path: caminho(referencia), directory: DIRETORIO });
    } catch {
      /* já não existia */
    }
  },

  /**
   * Apaga fotos que nenhum formulário usa mais (vistoria abandonada antes de
   * salvar, foto removida, envio concluído). `idadeMinimaMs` protege fotos
   * recém-tiradas de um formulário que ainda está sendo preenchido.
   */
  async removerOrfas(emUso: Set<string>, idadeMinimaMs: number): Promise<number> {
    let arquivos;
    try {
      ({ files: arquivos } = await Filesystem.readdir({ path: PASTA, directory: DIRETORIO }));
    } catch {
      return 0; // pasta ainda não existe
    }
    const limite = Date.now() - idadeMinimaMs;
    const orfas = arquivos.filter(
      (f) => f.type === 'file' && f.mtime < limite && !emUso.has(`${PREFIXO_FOTO_LOCAL}${f.name}`)
    );
    await Promise.all(orfas.map((f) => this.remover(`${PREFIXO_FOTO_LOCAL}${f.name}`)));
    return orfas.length;
  },
};
