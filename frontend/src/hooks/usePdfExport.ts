import { useIonToast, useIonLoading } from '@ionic/react';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { Capacitor } from '@capacitor/core';
import { reportarErro } from '@/data';
import { gerarPdfVistoria } from '@/services';

interface PrintOptions {
  fileName: string;
  containerSelector: string;
}

/**
 * Hook para gerenciar a exportação de documentos para PDF.
 * Suporta download direto no navegador e integração com sistema de arquivos/compartilhamento no mobile (Capacitor).
 * A montagem do PDF fica em `services/pdf`; aqui só o carregando, o aviso e o compartilhamento.
 */
export const usePdfExport = () => {
  const [presentToast] = useIonToast();
  const [presentLoading, dismissLoading] = useIonLoading();

  const exportToPdf = async ({ fileName, containerSelector }: PrintOptions) => {
    const element = document.querySelector(containerSelector) as HTMLElement;

    if (!element) {
      presentToast({
        message: 'Erro: Conteúdo não encontrado.',
        duration: 3000,
        color: 'danger',
        position: 'bottom',
      });
      return;
    }

    await presentLoading({
      message: 'Gerando PDF...',
      spinner: 'crescent',
    });

    try {
      const pdf = await gerarPdfVistoria(element);

      const isNative = Capacitor.isNativePlatform();

      if (isNative) {
        const pdfBase64 = pdf.output('datauristring');
        const base64Content = pdfBase64.split(',')[1];
        const fullFileName = `${fileName}.pdf`;

        const savedFile = await Filesystem.writeFile({
          path: fullFileName,
          data: base64Content,
          directory: Directory.Cache,
        });

        await Share.share({
          title: 'Vistoria Técnica',
          text: 'PDF da Vistoria Técnica',
          url: savedFile.uri,
          dialogTitle: 'Abrir ou Salvar PDF',
        });
      } else {
        pdf.save(`${fileName}.pdf`);
      }

      presentToast({
        message: isNative ? 'PDF pronto para salvar ou compartilhar!' : 'PDF baixado com sucesso!',
        duration: 2000,
        color: 'success',
        position: 'bottom',
      });
    } catch (error) {
      console.error('[usePdfExport] Erro ao gerar PDF:', error);
      reportarErro(error, { etapa: 'gerar-pdf' });
      presentToast({
        message: 'Não foi possível gerar o PDF.',
        duration: 3000,
        color: 'danger',
        position: 'bottom',
      });
    } finally {
      dismissLoading();
    }
  };

  return { exportToPdf };
};
