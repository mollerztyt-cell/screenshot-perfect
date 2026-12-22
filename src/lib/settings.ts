import { useEffect, useState } from "react";

/**
 * Preferências do Vyron nesta fase (site). Ficam no localStorage deste
 * navegador; quando as contas (Supabase) entrarem, é aqui que elas passam
 * a sincronizar com a conta. Cada toggle da tela de Configurações lê e
 * grava daqui — e o comportamento ligado a ele lê daqui também.
 */
export const VYRON_VERSION = "0.1.0";
export const VYRON_CHANNEL = "web (prévia do app Windows)";

export const SETTINGS_STORAGE_KEY = "vyron.settings";
export const LAST_TAB_STORAGE_KEY = "vyron.lastTab";
export const GAME_REQUESTS_STORAGE_KEY = "vyron.gameRequests";
const SETTINGS_EVENT = "vyron:settings-changed";

export type VyronSettings = {
  /** Avisos do launcher (ex.: controle conectado). */
  notifications: boolean;
  /** Sons da interface (ex.: som ao conectar o controle). */
  interfaceSounds: boolean;
  /** Ao abrir o Vyron, voltar pra última aba usada. */
  openLastTab: boolean;
  /** Vídeo de entrada ao abrir o Big Picture. Desligado entra direto. */
  bigPictureIntro: boolean;
};

export const DEFAULT_SETTINGS: VyronSettings = {
  notifications: true,
  interfaceSounds: true,
  openLastTab: false,
  bigPictureIntro: true,
};

function readJson(key: string): unknown {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

/** False se não gravou (storage bloqueado/cheio) — quem chama não pode fingir sucesso. */
function writeJson(key: string, value: unknown): boolean {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function getSettings(): VyronSettings {
  const saved = readJson(SETTINGS_STORAGE_KEY);
  if (!saved || typeof saved !== "object") return { ...DEFAULT_SETTINGS };
  const partial = saved as Partial<Record<keyof VyronSettings, unknown>>;
  return {
    notifications:
      typeof partial.notifications === "boolean"
        ? partial.notifications
        : DEFAULT_SETTINGS.notifications,
    interfaceSounds:
      typeof partial.interfaceSounds === "boolean"
        ? partial.interfaceSounds
        : DEFAULT_SETTINGS.interfaceSounds,
    openLastTab:
      typeof partial.openLastTab === "boolean" ? partial.openLastTab : DEFAULT_SETTINGS.openLastTab,
    bigPictureIntro:
      typeof partial.bigPictureIntro === "boolean"
        ? partial.bigPictureIntro
        : DEFAULT_SETTINGS.bigPictureIntro,
  };
}

export function updateSettings(patch: Partial<VyronSettings>): VyronSettings {
  const next = { ...getSettings(), ...patch };
  // Se não gravou, não avisa: o hook releria o valor antigo e o toggle
  // voltaria sozinho, sem fingir que a preferência mudou.
  if (!writeJson(SETTINGS_STORAGE_KEY, next)) return getSettings();
  if (typeof window !== "undefined") window.dispatchEvent(new Event(SETTINGS_EVENT));
  return next;
}

/** Hook reativo: reflete a preferência salva e muda na hora ao alternar. */
export function useSettings(): VyronSettings {
  const [settings, setSettings] = useState<VyronSettings>(DEFAULT_SETTINGS);
  useEffect(() => {
    const sync = () => setSettings(getSettings());
    sync();
    window.addEventListener(SETTINGS_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(SETTINGS_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);
  return settings;
}

/** Abas que fazem sentido reabrir (nada de telas transitórias). */
export const RESTORABLE_TABS = [
  "/meus-jogos",
  "/consoles",
  "/multiplayer",
  "/celular",
  "/amigos",
  "/conexoes",
  "/downloads",
  "/emuladores",
  "/controle",
  "/loja",
  "/indique",
  "/perfil",
] as const;

export function recordLastTab(pathname: string): void {
  if (!(RESTORABLE_TABS as readonly string[]).includes(pathname)) return;
  try {
    window.localStorage.setItem(LAST_TAB_STORAGE_KEY, pathname);
  } catch {
    /* storage indisponível */
  }
}

export function getLastTab(): (typeof RESTORABLE_TABS)[number] | null {
  if (typeof window === "undefined") return null;
  try {
    const saved = window.localStorage.getItem(LAST_TAB_STORAGE_KEY);
    return saved && (RESTORABLE_TABS as readonly string[]).includes(saved)
      ? (saved as (typeof RESTORABLE_TABS)[number])
      : null;
  } catch {
    return null;
  }
}

/* ------------------------------------------------------------------ */
/* Pedidos de jogo (Suporte)                                           */
/* ------------------------------------------------------------------ */

export type GameRequest = {
  game: string;
  console: string;
  /** ISO da hora em que o pedido foi salvo neste navegador. */
  requestedAt: string;
};

export function listGameRequests(): GameRequest[] {
  const saved = readJson(GAME_REQUESTS_STORAGE_KEY);
  if (!Array.isArray(saved)) return [];
  return saved.filter(
    (item): item is GameRequest =>
      !!item &&
      typeof item === "object" &&
      typeof (item as GameRequest).game === "string" &&
      (item as GameRequest).game.trim().length > 0 &&
      typeof (item as GameRequest).console === "string" &&
      (item as GameRequest).console.trim().length > 0 &&
      typeof (item as GameRequest).requestedAt === "string" &&
      (item as GameRequest).requestedAt.length > 0,
  );
}

/**
 * Salva o pedido neste navegador. O envio de verdade pra equipe vem junto
 * com as contas — a tela de Suporte diz isso, sem fingir que já enviou.
 */
export function saveGameRequest(game: string, consoleName: string): GameRequest | null {
  const trimmed = game.trim().slice(0, 120);
  if (!trimmed) return null;
  const request: GameRequest = {
    game: trimmed,
    console: consoleName.trim().slice(0, 60) || "Outro / não sei",
    requestedAt: new Date().toISOString(),
  };
  // Pedir o mesmo jogo pro mesmo console de novo só atualiza a hora e
  // volta pro topo — sem duplicar na lista.
  const same = (other: GameRequest) =>
    other.game.trim().toLowerCase() === request.game.toLowerCase() &&
    other.console.trim().toLowerCase() === request.console.toLowerCase();
  const next = [request, ...listGameRequests().filter((other) => !same(other))].slice(0, 50);
  // Null também quando não deu pra gravar: a tela não pode dizer "salvo".
  return writeJson(GAME_REQUESTS_STORAGE_KEY, next) ? request : null;
}

/* ------------------------------------------------------------------ */
/* Diagnóstico copiável (Suporte)                                      */
/* ------------------------------------------------------------------ */

export type DiagnosticsEnv = {
  userAgent: string;
  language: string;
  screenWidth: number;
  screenHeight: number;
  devicePixelRatio: number;
  hardwareConcurrency?: number;
  /** GB aproximados (navigator.deviceMemory, só Chromium). */
  deviceMemoryGb?: number;
  touchPoints: number;
  online: boolean;
  comfortActive: boolean;
};

/** Lê só o que o navegador expõe — sem inventar GPU, disco ou modelo. */
export function collectDiagnosticsEnv(comfortActive: boolean): DiagnosticsEnv {
  const nav = navigator as Navigator & { deviceMemory?: number };
  return {
    userAgent: nav.userAgent,
    language: nav.language,
    screenWidth: window.screen.width,
    screenHeight: window.screen.height,
    devicePixelRatio: window.devicePixelRatio || 1,
    hardwareConcurrency: nav.hardwareConcurrency,
    ...(nav.deviceMemory !== undefined ? { deviceMemoryGb: nav.deviceMemory } : {}),
    touchPoints: nav.maxTouchPoints ?? 0,
    online: nav.onLine,
    comfortActive,
  };
}

export function buildDiagnosticsText(env: DiagnosticsEnv): string {
  const lines = [
    `Vyron Launcher ${VYRON_VERSION} — ${VYRON_CHANNEL}`,
    `Comfort: ${env.comfortActive ? "ativo" : "inativo"}`,
    `Navegador (user agent): ${env.userAgent}`,
    `Idioma: ${env.language}`,
    `Tela: ${env.screenWidth}×${env.screenHeight} (escala ${env.devicePixelRatio}x)`,
  ];
  if (env.hardwareConcurrency) lines.push(`Núcleos de CPU (navegador): ${env.hardwareConcurrency}`);
  if (env.deviceMemoryGb) lines.push(`Memória aproximada (navegador): ${env.deviceMemoryGb} GB`);
  lines.push(`Toque: ${env.touchPoints > 0 ? `sim (${env.touchPoints} pontos)` : "não"}`);
  lines.push(`Conexão: ${env.online ? "online" : "offline"}`);
  return lines.join("\n");
}
