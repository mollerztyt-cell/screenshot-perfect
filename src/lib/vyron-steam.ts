import { useEffect, useState } from "react";

/** Preço único do Vyron Steam: a tela dele e a Loja leem daqui. */
export const VYRON_STEAM_PRICE = "R$ 59,90";

/** Mesma chave que a compra simulada da Loja grava (`useOwned`). */
export const VYRON_STEAM_OWNED_KEY = "vyron.owned.vyron-steam";
const OWNED_EVENT = "vyron:owned-changed";

export function hasVyronSteam(): boolean {
  try {
    return window.localStorage.getItem(VYRON_STEAM_OWNED_KEY) === "1";
  } catch {
    return false;
  }
}

/**
 * Quem comprou entra direto na área própria; quem não comprou vê a
 * apresentação (VSL, teste e preço). `ready` evita mostrar a
 * apresentação por um instante pra quem já tem o produto.
 */
export function useVyronSteamOwned(): { ready: boolean; owned: boolean } {
  const [state, setState] = useState({ ready: false, owned: false });
  useEffect(() => {
    const sync = () => setState({ ready: true, owned: hasVyronSteam() });
    sync();
    window.addEventListener(OWNED_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(OWNED_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);
  return state;
}
