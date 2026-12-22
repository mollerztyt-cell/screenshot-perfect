import { useEffect, useState } from "react";

/**
 * Estado do Vyron Comfort nesta fase (site, sem pagamento real).
 * A compra simulada na Loja grava a flag local; quando o Supabase entrar,
 * é aqui que a checagem passa a vir da conta/pagamento confirmado.
 */
export const COMFORT_STORAGE_KEY = "vyron.comfortOwned";
const COMFORT_EVENT = "vyron:comfort-changed";

/** Níveis de Gráficos que só liberam com o Comfort (só o Baixo é livre). */
export const COMFORT_GRAPHICS_PRESETS = ["medio", "alto", "ultra", "personalizado"] as const;

export function isComfortGraphicsPreset(preset: string): boolean {
  return (COMFORT_GRAPHICS_PRESETS as readonly string[]).includes(preset);
}

export function hasComfort(): boolean {
  if (typeof window === "undefined") return false;
  // ?comfort=1 força o Comfort pra testar as telas (não grava nada).
  if (new URLSearchParams(window.location.search).get("comfort") === "1") return true;
  try {
    return window.localStorage.getItem(COMFORT_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

/** Compra simulada: marca o Comfort como ativo neste navegador. */
export function grantComfort(): void {
  try {
    window.localStorage.setItem(COMFORT_STORAGE_KEY, "1");
  } catch {
    /* storage indisponível */
  }
  window.dispatchEvent(new Event(COMFORT_EVENT));
}

/** Hook reativo: atualiza na hora quando a compra simulada acontece. */
export function useComfort(): boolean {
  const [owned, setOwned] = useState(false);
  useEffect(() => {
    const sync = () => setOwned(hasComfort());
    sync();
    window.addEventListener(COMFORT_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(COMFORT_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);
  return owned;
}
