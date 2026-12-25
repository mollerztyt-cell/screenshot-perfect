import { useNavigate } from "@tanstack/react-router";
import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type ReactNode,
} from "react";
import { Lock } from "lucide-react";
import { toast } from "sonner";
import { money, OFFERS, readOffer, type OfferId } from "@/components/arena/checkout/checkout-api";
import { playLoginSound } from "@/components/arena/login/login-sounds";
import { ACCESS_CHECKED_KEY, syncEntitlementsToLocal } from "@/lib/admin-content";
import { getStoredSession } from "@/lib/supabase";
import { PLANS, planOf } from "./plans";
import "./access.css";

/**
 * O que a conta comprou. Quem decide é o banco (syncEntitlementsToLocal);
 * aqui só se lê. Todo mundo passeia pelo Vyron inteiro: o que trava é o
 * botão de adicionar jogo, conforme o plano.
 */
export type Access = {
  /** false até o banco responder pela primeira vez nesta conta. */
  ready: boolean;
  /** Tem o Vyron, em qualquer um dos planos. */
  vyron: boolean;
  /** Tem o plano maior, que leva tudo do Legacy. */
  infinity: boolean;
  steam: boolean;
};

const has = (id: string) => window.localStorage.getItem(`vyron.owned.${id}`) === "1";

/** Em texto, porque useSyncExternalStore compara por igualdade. */
function snapshot(): string {
  try {
    const session = getStoredSession();
    if (!session || window.localStorage.getItem(ACCESS_CHECKED_KEY) !== session.user.id) return "";
    const infinity = has("infinity");
    return `ok${infinity || has("vyron") ? " vyron" : ""}${infinity ? " infinity" : ""}${has("vyron-steam") ? " steam" : ""}`;
  } catch {
    return "";
  }
}

const EVENTS = ["vyron:owned-changed", "vyron:auth-changed", "storage"];
function subscribe(listener: () => void) {
  for (const event of EVENTS) window.addEventListener(event, listener);
  return () => {
    for (const event of EVENTS) window.removeEventListener(event, listener);
  };
}

export function useAccess(): Access {
  const now = useSyncExternalStore(subscribe, snapshot, () => "");
  return {
    ready: now !== "",
    vyron: now.includes(" vyron"),
    infinity: now.includes(" infinity"),
    steam: now.includes(" steam"),
  };
}

let lastCheck = 0;
/** Confere no banco ao abrir, quando a pessoa volta pra janela e, sem o Vyron, de vez em quando. */
export function useAccessSync() {
  const { ready, vyron, infinity } = useAccess();
  useEffect(() => {
    const check = () => {
      if (document.visibilityState !== "visible" || Date.now() - lastCheck < 15_000) return;
      lastCheck = Date.now();
      void syncEntitlementsToLocal();
    };
    check();
    window.addEventListener("focus", check);
    document.addEventListener("visibilitychange", check);
    // Pagou no celular com o Vyron aberto no PC: libera sozinho.
    const timer = vyron ? 0 : window.setInterval(check, 25_000);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", check);
      document.removeEventListener("visibilitychange", check);
    };
  }, [vyron]);

  const before = useRef({ id: "", level: 0 });
  useEffect(() => {
    if (!ready) return;
    const id = getStoredSession()?.user.id ?? "";
    const level = infinity ? 2 : vyron ? 1 : 0;
    // Só comemora se o plano desta conta subiu agora, com o Vyron aberto.
    const rose = before.current.id === id && level > before.current.level;
    before.current = { id, level };
    if (!rose || window.location.pathname === "/comprar") return;
    playLoginSound("abre");
    toast.success(`O Vyron ${infinity ? "Infinity" : "Legacy"} é seu`, {
      description: "Agora é só escolher o jogo.",
      duration: 5000,
    });
  }, [ready, vyron, infinity]);
}

/** Uma vez por conta: quem só tem o Vyron Steam cai direto nele. */
let welcomed = "";
export function useSteamStart(pathname: string) {
  const { ready, vyron, steam } = useAccess();
  const navigate = useNavigate();
  useEffect(() => {
    const id = getStoredSession()?.user.id ?? "";
    if (!id) welcomed = "";
    if (!ready || !id || welcomed === id) return;
    welcomed = id;
    if (steam && !vyron && pathname === "/") void navigate({ to: "/vyron-steam", replace: true });
  }, [ready, vyron, steam, pathname, navigate]);
}

/** Preço do banco, com o do site até ele chegar. */
export function usePrice(id: OfferId): string {
  const [cents, setCents] = useState(OFFERS[id].price);
  useEffect(() => {
    let alive = true;
    readOffer(id).then(
      (offer) => alive && setCents(offer.price),
      () => undefined,
    );
    return () => {
      alive = false;
    };
  }, [id]);
  return money(cents);
}

/** Depois de pagar, o checkout devolve a pessoa pro jogo que ela queria. */
export const RETURN_KEY = "vyron.checkout.volta";

/** Rodapé do detalhe do jogo: o plano em que ele está e o botão de adicionar. */
export function AddGame({
  label,
  platform,
  consoleKey,
  gameId,
  onAdd,
  children,
}: {
  /** Etiqueta do jogo: Legacy, Infinity ou Grátis. */
  label: string;
  /** Nome do console por extenso. */
  platform: string;
  consoleKey: string;
  gameId: string;
  onAdd: () => void;
  /** O "Cancelar" da janela. */
  children?: ReactNode;
}) {
  const plan = PLANS[planOf(platform)];
  const { ready, vyron, infinity } = useAccess();
  const open = plan.id === "infinity" ? infinity : vyron;
  const price = usePrice(plan.id);
  const upgrade = usePrice("infinity-upgrade");
  const navigate = useNavigate();

  const unlock = async () => {
    // O banco ainda não respondeu nesta conta: pergunta antes de cobrar.
    if (!ready) {
      await syncEntitlementsToLocal();
      if (snapshot().includes(plan.id === "infinity" ? " infinity" : " vyron")) return;
    }
    // O Voltar do checkout reabre este mesmo jogo.
    await navigate({
      to: "/consoles",
      search: { console: consoleKey, jogo: gameId },
      replace: true,
    });
    try {
      const { pathname, search } = window.location;
      window.sessionStorage.setItem(RETURN_KEY, pathname + search);
    } catch {
      /* sem storage: volta pro Início */
    }
    await navigate({ to: "/comprar", search: { produto: plan.id } });
  };

  return (
    <>
      <div className="ac-pack" style={{ "--pl-tint": plan.tint } as CSSProperties}>
        <small>{open ? "Disponibilidade no catálogo" : vyron ? "Você tem o Legacy" : null}</small>
        <b>
          {open
            ? label
            : vyron
              ? `${platform} vem no Infinity. Passe pra ele por ${upgrade}.`
              : `${platform} vem no Vyron ${plan.name}. ${price}, uma vez só.`}
        </b>
      </div>
      <div className="ac-do">
        {children}
        <button
          type="button"
          className="ac-add"
          data-locked={open ? undefined : ""}
          onClick={() => (open ? onAdd() : void unlock())}
        >
          {!open && <Lock aria-hidden="true" />}
          {open ? "Instalar jogo" : "Adicionar jogo"}
          {!open && <span className="sr-only">, bloqueado. Abre a compra do {plan.name}</span>}
        </button>
      </div>
    </>
  );
}
