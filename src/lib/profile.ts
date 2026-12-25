import { useSyncExternalStore } from "react";
import { currentUser } from "@/lib/data";

/**
 * Identidade única do usuário no Vyron (fase local, sem contas).
 * A fonte é o Perfil (`vyron-profile` no localStorage: nome + avatar);
 * sem nada salvo — ou com nome vazio/inválido — cai no usuário padrão
 * (`currentUser`, gbzin#8466). Salvar no Perfil dispara o evento abaixo
 * pra sidebar, Início, Configurações, Big Picture e Multiplayer
 * atualizarem na hora, na mesma aba e sem reload. Outra aba chega pelo
 * evento `storage` do navegador.
 */
export const PROFILE_STORAGE_KEY = "vyron-profile";
const PROFILE_EVENT = "vyron:profile-changed";

export type ProfileIdentity = {
  name: string;
  tag: string;
  /** Primeira letra do nome, maiúscula — o que aparece sem foto. */
  initial: string;
  /** Foto do Perfil (data URL) ou "" quando não há. */
  avatar: string;
  /** Primeiro console / console do coração (`profile.console`), ou "". */
  console: string;
};

export const fallbackIdentity: ProfileIdentity = {
  name: currentUser.name,
  tag: currentUser.tag,
  initial: currentUser.initial,
  avatar: "",
  console: "",
};

/** Número da conta (nome#1234), gravado ao entrar. Sem conta, o padrão. */
export function accountTag(): string {
  try {
    return window.localStorage.getItem("vyron.account.tag") || currentUser.tag;
  } catch {
    return currentUser.tag;
  }
}

export function initialFromName(name: string): string {
  // Primeiro caractere de verdade (code point, com acento composto):
  // charAt(0) quebrava emoji em meio surrogate e "é" decomposto
  // perdia o acento na inicial do avatar.
  const first = [...name.normalize("NFC").trim()][0];
  return first ? first.toUpperCase() : fallbackIdentity.initial;
}

/** Lê nome/avatar do JSON salvo pelo Perfil; qualquer problema = fallback. */
export function parseProfileIdentity(raw: string | null): ProfileIdentity {
  if (!raw) return fallbackIdentity;
  try {
    const saved = JSON.parse(raw) as { name?: unknown; avatar?: unknown; console?: unknown };
    const name = typeof saved.name === "string" ? saved.name.trim() : "";
    const avatar = typeof saved.avatar === "string" ? saved.avatar.trim() : "";
    const consoleName = typeof saved.console === "string" ? saved.console.trim() : "";
    if (!name && !avatar && !consoleName) return fallbackIdentity;
    const resolvedName = name || fallbackIdentity.name;
    return {
      name: resolvedName,
      tag: accountTag(),
      initial: initialFromName(resolvedName),
      avatar,
      console: consoleName,
    };
  } catch {
    return fallbackIdentity;
  }
}

function readRawProfile(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(PROFILE_STORAGE_KEY);
  } catch {
    return null;
  }
}

// Cache do snapshot: useSyncExternalStore exige a mesma referência
// enquanto nada mudou, senão entra em loop de render.
let cachedRaw: string | null | undefined;
let cachedIdentity: ProfileIdentity = fallbackIdentity;

export function getProfileIdentity(): ProfileIdentity {
  const raw = readRawProfile();
  if (raw !== cachedRaw || cachedIdentity.tag !== accountTag()) {
    cachedRaw = raw;
    cachedIdentity = parseProfileIdentity(raw);
  }
  return cachedIdentity;
}

/**
 * Grava o console do coração no campo que já existe (`profile.console`),
 * preservando nome, foto e o resto do Perfil salvo.
 */
export function saveProfileConsole(consoleName: string): void {
  if (typeof window === "undefined") return;
  try {
    let saved: Record<string, unknown> = {};
    try {
      const parsed: unknown = JSON.parse(readRawProfile() ?? "{}");
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        saved = parsed as Record<string, unknown>;
      }
    } catch {
      saved = {};
    }
    window.localStorage.setItem(
      PROFILE_STORAGE_KEY,
      // Sem espaços nas pontas: " PS2 " não casava com logo/cor do
      // console do coração nem com a opção do seletor no Perfil.
      JSON.stringify({ ...saved, console: consoleName.trim() }),
    );
    notifyProfileChanged();
  } catch {
    // Storage indisponível: a escolha vale só nesta visita.
  }
}

/** Chamar depois de gravar `vyron-profile` (o Perfil faz isso ao salvar). */
export function notifyProfileChanged(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(PROFILE_EVENT));
}

function subscribeProfileIdentity(onChange: () => void): () => void {
  window.addEventListener(PROFILE_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(PROFILE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

/** Hook reativo: nome, tag, inicial e avatar atuais do usuário. */
export function useProfileIdentity(): ProfileIdentity {
  return useSyncExternalStore(
    subscribeProfileIdentity,
    getProfileIdentity,
    () => fallbackIdentity,
  );
}

/** Saudação do Início pelo horário local. */
export function greetingForHour(
  hour: number,
): "Boa madrugada" | "Bom dia" | "Boa tarde" | "Boa noite" {
  if (hour >= 0 && hour < 5) return "Boa madrugada";
  if (hour >= 5 && hour < 12) return "Bom dia";
  if (hour >= 12 && hour < 18) return "Boa tarde";
  return "Boa noite";
}

export function greetingForDate(date: Date = new Date()): string {
  return greetingForHour(date.getHours());
}
