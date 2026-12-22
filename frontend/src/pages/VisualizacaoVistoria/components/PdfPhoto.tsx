import React, { useEffect, useState } from 'react';
import { FotoImagem } from '@/components';
import { fotoService } from '@/services';

interface PdfPhotoProps {
  url: string;
  label: string;
}

/**
 * Foto do servidor carregada via `fetch` (com cabeçalhos de dev) e exibida como base64.
 * Evita que o `<img>` receba a página de aviso do ngrok no celular, para casos de testes usando o ngrok
 */
const FotoRemota: React.FC<PdfPhotoProps> = ({ url, label }) => {
  const precisaCarregar = !url.startsWith('data:') && !url.startsWith('blob:');
  const [src, setSrc] = useState<string | null>(precisaCarregar ? null : url);

  useEffect(() => {
    if (!precisaCarregar) {
      setSrc(url);
      return;
    }
    let cancelado = false;
    setSrc(null);
    fotoService.baixarComoDataUrl(url).then((base64) => {
      // Se a conversão falhar, tenta a URL original como último recurso
      if (!cancelado) setSrc(base64 ?? url);
    });
    return () => {
      cancelado = true;
    };
  }, [url, precisaCarregar]);

  return src ? <img src={src} alt={label} className="pdf-photo-img" /> : <div className="pdf-photo-img" />;
};

/** Foto do PDF: arquivo no aparelho (vistoria ainda na fila) ou foto já no servidor. */
export const PdfPhoto: React.FC<PdfPhotoProps> = ({ url, label }) => (
  <div className="pdf-photo-item">
    {fotoService.ehLocal(url) ? (
      <FotoImagem valor={url} alt={label} className="pdf-photo-img" />
    ) : (
      <FotoRemota url={url} label={label} />
    )}
    <span className="pdf-photo-label">{label}</span>
  </div>
);
