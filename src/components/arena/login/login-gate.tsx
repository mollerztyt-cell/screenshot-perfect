import { lazy, Suspense, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { getProfileIdentity } from "@/lib/profile";
import { getStoredSession, signOutAdmin } from "@/lib/supabase";
import { bringAccount, localAccountId, saveAccountProfile, stashAccount } from "./login-auth";
import { isSamePc } from "./login-machine";

/**
 * Porta do Vyron. Sem ninguém dentro, cobre o app com a tela de entrada.
 * Fica uma vez só no __root; a tela pesada só baixa quando precisa
 * aparecer. O painel admin fica de fora: ele tem a entrada dele.
 */

const loadScreen = () => import("./login-screen");
const LoginScreen = lazy(loadScreen);

type Gate = "conferindo" | "aberta" | "passou";

let gate: Gate = "conferindo";
const listeners = new Set<() => void>();

function setGate(next: Gate) {
  if (gate === next) return;
  gate = next;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** true enquanto a tela de entrada cobre o app. */
export function useLoginOpen(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => gate !== "passou",
    () => true,
  );
}

/** Botão Sair do menu da conta. */
export function leaveAccount() {
  const session = getStoredSession();
  setGate("aberta");
  if (!session) return;
  stashAccount(session.user.id);
  void signOutAdmin();
}

export function LoginGate({ off = false }: { off?: boolean }) {
  const state = useSyncExternalStore(
    subscribe,
    () => gate,
    (): Gate => "conferindo",
  );
  const [closing, setClosing] = useState(false);
  const offRef = useRef(off);
  offRef.current = off;

  useEffect(() => {
    // Saiu em outra aba, pelo painel admin, ou o servidor encerrou a conta.
    const check = () => {
      const session = getStoredSession();
      // Entrou pelo painel admin, com esta tela fora do caminho.
      if (gate === "aberta" && offRef.current && session) setGate("passou");
      if (gate !== "passou") return;
      if (!session) {
        const id = localAccountId();
        if (id) stashAccount(id);
        setGate("aberta");
      } else if (session.user.id !== localAccountId()) {
        // Entrou por outro lugar (o painel admin): traz o nome e as compras.
        void bringAccount(session);
      }
    };
    if (getStoredSession()) {
      setGate("passou");
      check();
      // Pasta do Vyron copiada pra outro computador: a conta não vai junto.
      void isSamePc().then((same) => {
        if (!same) leaveAccount();
      });
    } else setGate("aberta");
    const other = (event: StorageEvent) => {
      if (event.key !== "vyron.supabase.session" && event.key !== null) return;
      if (event.newValue && gate === "aberta") setGate("passou");
      else check();
    };
    window.addEventListener("vyron:auth-changed", check);
    window.addEventListener("storage", other);
    return () => {
      window.removeEventListener("vyron:auth-changed", check);
      window.removeEventListener("storage", other);
    };
  }, []);

  // Trocou o nome no Perfil: vai pra conta também.
  useEffect(() => {
    let timer = 0;
    let known = getProfileIdentity().name;
    const save = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        const session = getStoredSession();
        const { name } = getProfileIdentity();
        if (gate !== "passou" || !session) {
          known = name;
          return;
        }
        if (name === known) return;
        known = name;
        void saveAccountProfile(session.user.id, { display_name: name }).catch(() => undefined);
      }, 1500);
    };
    window.addEventListener("vyron:profile-changed", save);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("vyron:profile-changed", save);
    };
  }, []);

  if (off || (state === "passou" && !closing)) return null;
  return (
    <div className="lg-gate" data-closing={closing || undefined} style={COVER}>
      {state === "aberta" || closing ? (
        <Suspense fallback={<Splash />}>
          <LoginScreen
            onDone={() => {
              setClosing(true);
              setGate("passou");
              window.setTimeout(() => setClosing(false), 620);
            }}
          />
        </Suspense>
      ) : (
        <Splash />
      )}
    </div>
  );
}

/** Vale antes do CSS da tela chegar: nada do app pisca por baixo. */
const COVER = {
  position: "fixed",
  inset: 0,
  zIndex: 60,
  background: "#07060c",
  display: "grid",
  placeItems: "center",
} as const;

function Splash() {
  return <img src="/images/vyron-logo.svg" alt="Abrindo o Vyron" width={72} height={72} />;
}

/** Linha da conta nas Configurações: o e-mail de quem entrou. */
export function AccountLine() {
  const email = useSyncExternalStore(
    (listener) => {
      window.addEventListener("vyron:auth-changed", listener);
      return () => window.removeEventListener("vyron:auth-changed", listener);
    },
    () => getStoredSession()?.user.email ?? "",
    () => "",
  );
  return email || "Ninguém entrou neste PC";
}
