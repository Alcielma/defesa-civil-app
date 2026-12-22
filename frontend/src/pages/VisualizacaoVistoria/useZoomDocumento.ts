import { useEffect, useLayoutEffect, useRef, useState } from 'react';

/** Largura de uma folha A4 (210mm) em pixels CSS. */
const LARGURA_A4_PX = (210 * 96) / 25.4;

/**
 * Escala para a folha A4 caber de ponta a ponta na largura da tela.
 * Em telas maiores que a folha, mantém o tamanho real (1).
 */
export const useEscalaA4 = () => {
  const calcular = () => Math.min(1, window.innerWidth / LARGURA_A4_PX);
  const [escala, setEscala] = useState(calcular);

  useEffect(() => {
    const atualizar = () => setEscala(calcular());
    window.addEventListener('resize', atualizar);
    return () => window.removeEventListener('resize', atualizar);
  }, []);

  return escala;
};

/** Níveis da lupa, multiplicando o tamanho em que a folha cabe na tela. */
const NIVEIS_LUPA = [1, 1.5, 2, 2.5, 3, 4];

/**
 * Controla a lupa da pré-visualização. Ao mudar o nível, mantém no centro da
 * tela o mesmo trecho do documento que estava sendo analisado.
 */
export const useLupa = () => {
  const [nivel, setNivel] = useState(0);
  const contentRef = useRef<HTMLIonContentElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const ancoraRef = useRef<{ x: number; y: number; scrollEl: HTMLElement | null } | null>(null);

  const mudarNivel = async (novo: number) => {
    if (novo < 0 || novo >= NIVEIS_LUPA.length) return;
    const viewport = viewportRef.current;
    const scrollEl = (await contentRef.current?.getScrollElement()) ?? null;
    ancoraRef.current = {
      x: viewport ? (viewport.scrollLeft + viewport.clientWidth / 2) / viewport.scrollWidth : 0.5,
      y: scrollEl ? (scrollEl.scrollTop + scrollEl.clientHeight / 2) / scrollEl.scrollHeight : 0,
      scrollEl,
    };
    setNivel(novo);
  };

  useLayoutEffect(() => {
    const ancora = ancoraRef.current;
    const viewport = viewportRef.current;
    if (!ancora || !viewport) return;
    ancoraRef.current = null;
    viewport.scrollLeft = ancora.x * viewport.scrollWidth - viewport.clientWidth / 2;
    if (ancora.scrollEl) {
      ancora.scrollEl.scrollTop =
        ancora.y * ancora.scrollEl.scrollHeight - ancora.scrollEl.clientHeight / 2;
    }
  }, [nivel]);

  return {
    fator: NIVEIS_LUPA[nivel],
    contentRef,
    viewportRef,
    podeAumentar: nivel < NIVEIS_LUPA.length - 1,
    podeDiminuir: nivel > 0,
    aumentar: () => mudarNivel(nivel + 1),
    diminuir: () => mudarNivel(nivel - 1),
    resetar: () => mudarNivel(0),
  };
};
