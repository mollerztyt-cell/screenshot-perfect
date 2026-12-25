import { useEffect, useState } from "react";

/**
 * Estado do Vyron Comfort nesta fase (site, sem pagamento real).
 * A compra simulada na Loja grava a flag local; quando o Supabase entrar,
 * é aqui que a checagem passa a vir da conta/pagamento confirmado.
 */
export const COMFORT_STORAGE_KEY = "vyron.comfortOwned";

/**
 * Preço único do Comfort. Mora aqui (módulo leve) e não em store-products
 * porque o modal de upsell é importado por Emuladores/Controle/Multiplayer
 * e store-products carrega as artes da Loja em base64 junto.
 */
export const COMFORT_PRICE = "R$ 49,90";
const COMFORT_EVENT = "vyron:comfort-changed";

/** Níveis de Gráficos que só liberam com o Comfort (só o Baixo é livre). */
export const COMFORT_GRAPHICS_PRESETS = ["medio", "alto", "ultra", "personalizado"] as const;

export function isComfortGraphicsPreset(preset: string): boolean {
  return (COMFORT_GRAPHICS_PRESETS as readonly string[]).includes(preset);
}

export function hasComfort(): boolean {
  if (typeof window === "undefined") return false;
  // ?comfort=1 força o Comfort pra testar as telas (não grava nada).
  // Só em desenvolvimento: no Vyron publicado, seria Comfort de graça.
  if (import.meta.env.DEV && new URLSearchParams(window.location.search).get("comfort") === "1") {
    return true;
  }
  try {
    return window.localStorage.getItem(COMFORT_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

/**
 * Compra simulada: marca o Comfort como ativo neste navegador.
 * Retorna false se não conseguiu gravar (storage bloqueado/cheio) —
 * quem chama não pode confirmar a compra nesse caso.
 */
export function grantComfort(): boolean {
  if (typeof window === "undefined") return false;
  try {
    window.localStorage.setItem(COMFORT_STORAGE_KEY, "1");
  } catch {
    return false;
  }
  window.dispatchEvent(new Event(COMFORT_EVENT));
  return true;
}

/** Hook reativo: atualiza na hora quando a compra simulada acontece. */
export function useComfort(): boolean {
  const [owned, setOwned] = useState(false);
  useEffect(() => {
    const sync = () => setOwned(hasComfort());
    sync();
    window.addEventListener(COMFORT_EVENT, sync);
    window.addEventListener("storage", sync);
    // Voltar/avançar pode entrar/sair do ?comfort=1 sem remontar a tela:
    // sem isso o gate fica com o valor da URL anterior até recarregar.
    window.addEventListener("popstate", sync);
    return () => {
      window.removeEventListener(COMFORT_EVENT, sync);
      window.removeEventListener("storage", sync);
      window.removeEventListener("popstate", sync);
    };
  }, []);
  return owned;
}
