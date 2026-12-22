import { useEffect, useState } from 'react';
import { fotoService } from '@/services';

/**
 * Resolve o valor de uma foto do formulário para algo que o `<img>` entende:
 * - `foto-local://...` → arquivo no aparelho (lido do disco);
 * - `data:` / `http(s):` → usado como está.
 * Devolve `null` enquanto o arquivo local é localizado.
 */
export const useFotoSrc = (valor: string): string | null => {
  const local = fotoService.ehLocal(valor);
  const [src, setSrc] = useState<string | null>(local ? null : valor);

  useEffect(() => {
    if (!local) {
      setSrc(valor);
      return;
    }
    let ativo = true;
    let liberar: () => void = () => undefined;
    setSrc(null);
    fotoService
      .urlExibicao(valor)
      .then((foto) => {
        if (!ativo) {
          foto.liberar();
          return;
        }
        liberar = foto.liberar;
        setSrc(foto.url);
      })
      .catch((e) => console.warn('Foto local não encontrada:', valor, e));
    return () => {
      ativo = false;
      liberar();
    };
  }, [valor, local]);

  return src;
};
