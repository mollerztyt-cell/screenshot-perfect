import { useEffect, useState } from "react";

// Par de imagens da comparação do Vyron Comfort — único lugar pra trocar.
// Usado no modal (comfort-upsell-modal.tsx) e na página do Comfort na Loja.
// As imagens (WebP 1920x1080 embutidas em ./comfort-compare/) só são
// carregadas sob demanda, via dynamic import: o ~1,3 MB de base64 vira
// chunk separado e não entra no bundle inicial de quem importa o modal
// ou a Loja. Pra trocar o par, substitua os módulos em ./comfort-compare/.

export interface ComfortCompareImages {
  /** Sem o Comfort (gráficos originais). */
  without: string;
  /** Com o Comfort (gráficos aprimorados / Ultra). */
  with: string;
}

let cache: ComfortCompareImages | null = null;
let pending: Promise<ComfortCompareImages | null> | null = null;

function loadComfortCompareImages(): Promise<ComfortCompareImages | null> {
  if (cache) return Promise.resolve(cache);
  pending ??= Promise.all([
    import("./comfort-compare/original"),
    import("./comfort-compare/aprimorado"),
  ])
    .then(([original, aprimorado]) => {
      // Export vazio/quebrado viraria <img src=""> (ícone quebrado na tela):
      // trata como falha de carga e deixa a próxima abertura tentar de novo.
      if (!original.default || !aprimorado.default) {
        pending = null;
        return null;
      }
      cache = { without: original.default, with: aprimorado.default };
      return cache;
    })
    .catch(() => {
      pending = null;
      return null;
    });
  return pending;
}

/**
 * Imagens da comparação do Comfort, ou `null` enquanto o chunk carrega
 * (nesse meio-tempo fica só o fundo escuro do contêiner). Depois da
 * primeira carga o par fica em cache no módulo, então reabrir o modal
 * não recarrega nada.
 */
export function useComfortCompareImages(): ComfortCompareImages | null {
  const [images, setImages] = useState<ComfortCompareImages | null>(cache);

  useEffect(() => {
    if (cache) {
      setImages(cache);
      return;
    }
    let active = true;
    loadComfortCompareImages().then((loaded) => {
      if (active && loaded) setImages(loaded);
    });
    return () => {
      active = false;
    };
  }, []);

  return images;
}
