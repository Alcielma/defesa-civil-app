import { ImgHTMLAttributes } from 'react';
import { useFotoSrc } from './useFotoSrc';

export interface FotoImagemProps extends Omit<ImgHTMLAttributes<HTMLImageElement>, 'src'> {
  /** Valor guardado no formulário (`foto-local://`, `data:` ou URL). */
  valor: string;
}

/** `<img>` para fotos do formulário, em qualquer um dos formatos guardados. */
const FotoImagem = ({ valor, alt, ...rest }: FotoImagemProps) => {
  const src = useFotoSrc(valor);
  return src ? <img src={src} alt={alt} {...rest} /> : null;
};

export default FotoImagem;
