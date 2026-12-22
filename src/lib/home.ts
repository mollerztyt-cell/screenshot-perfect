import type { InstalledGame } from "@/lib/installed-games";

/**
 * Lógica pura do Início (testável sem renderizar).
 * Online aqui é EXEMPLO rotulado na tela: presença real só com contas
 * (Supabase) — nunca apresentar como contagem de verdade.
 */

/** Curva de exemplo por hora: madrugada baixa, noite cheia. */
const ONLINE_EXAMPLE_BY_HOUR = [
  320, 280, 240, 210, 190, 200, 260, 340, 430, 520, 610, 680,
  740, 780, 760, 720, 700, 760, 860, 940, 980, 920, 760, 520,
];

/** Número de exemplo que anda devagar, como o contador ao vivo do modelo. */
export function onlineExampleAt(date: Date = new Date()): number {
  const hour = date.getHours();
  const base = ONLINE_EXAMPLE_BY_HOUR[hour] ?? 300;
  const next = ONLINE_EXAMPLE_BY_HOUR[(hour + 1) % 24] ?? base;
  const throughHour = date.getMinutes() / 60;
  const drift = base + (next - base) * throughHour;
  // Oscilação curta determinística: muda a cada ~20s sem pular de uma vez.
  const tick = Math.floor(date.getTime() / 20_000);
  const wobble = Math.round(Math.sin(tick * 1.7) * 6 + Math.cos(tick * 0.6) * 4);
  return Math.max(1, Math.round(drift) + wobble);
}

/** "há 9 h", "há 2 dias", "agora há pouco" — como nos cartões do modelo. */
export function relativePlayedLabel(iso?: string, now: number = Date.now()): string {
  if (!iso) return "nunca jogado";
  const diff = now - new Date(iso).getTime();
  if (!Number.isFinite(diff) || diff < 60_000) return "agora há pouco";
  const minutes = Math.floor(diff / 60_000);
  if (minutes < 60) return `há ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `há ${hours} h`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "há 1 dia";
  return `há ${days} dias`;
}

/** Instalados já jogados, do mais recente pro mais antigo. */
export function recentlyPlayedGames(games: InstalledGame[], limit = 8): InstalledGame[] {
  return games
    .filter((g) => g.lastPlayedAt)
    .sort((a, b) => (b.lastPlayedAt ?? "").localeCompare(a.lastPlayedAt ?? ""))
    .slice(0, limit);
}

/** Selo de nostalgia ao lado do nome: "Desde o PS2". */
export function sinceConsoleLabel(consoleName: string): string {
  return `Desde o ${consoleName}`;
}

export type SaveMediaKind = "disco" | "cartucho";

/**
 * Mídia que desliza pra fora da capa no cartão do save: disco nos
 * consoles de CD/DVD, cartucho nos de cartucho (Switch incluso, é cartão).
 * Nome desconhecido cai em cartucho, o desenho mais genérico.
 */
export function saveMediaKind(consoleName: string): SaveMediaKind {
  const name = consoleName
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();
  const disc =
    /playstation|^ps[1-5]$|^psp$|xbox|gamecube|wii|dreamcast|saturn|mega-?cd|sega cd|3do|cd-i|neo.?geo cd|pc engine cd|jaguar cd|cdtv|atomiswave|naomi|cps|finalburn|mame|light gun/;
  return disc.test(name) ? "disco" : "cartucho";
}

/** O jogo do cartão "Continuar jogando": o último jogado, se houver. */
export function continueGame(games: InstalledGame[]): InstalledGame | null {
  return recentlyPlayedGames(games, 1)[0] ?? null;
}
