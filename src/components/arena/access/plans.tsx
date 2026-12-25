/**
 * Os dois planos do Vyron. O Infinity leva tudo do Legacy.
 * O preço mora no banco (checkout_ofertas) e em checkout-api.tsx.
 */
export type PlanId = "legacy" | "infinity";

export const PLANS: Record<PlanId, { id: PlanId; name: string; tint: string; line: string }> = {
  legacy: {
    id: "legacy",
    name: "Legacy",
    tint: "#ffe11f",
    line: "Do Atari ao PS3 e Xbox 360",
  },
  infinity: {
    id: "infinity",
    name: "Infinity",
    tint: "#8f74f0",
    line: "Tudo do Legacy, mais Switch, PS4, PS5 e PC",
  },
};

export const isPlan = (value: unknown): value is PlanId =>
  value === "legacy" || value === "infinity";

/** Estes só vêm no Infinity; todo o resto está no Legacy. */
const ONLY_INFINITY =
  /^((nintendo )?switch|(nintendo )?wii u$|(nintendo )?3ds$|playstation [45]$|ps[45]$|xbox (one|series)|pc$|windows|steam)/i;

export const planOf = (platform: string): PlanId =>
  ONLY_INFINITY.test(platform.trim()) ? "infinity" : "legacy";

/**
 * Etiqueta do jogo na tela. No catálogo e no banco ela continua "Stars
 * Pack": quem decide o plano é o console.
 */
export function planName(game: { badge?: string | undefined; platform: string }): string {
  return game.badge === "Stars Pack" ? PLANS[planOf(game.platform)].name : (game.badge ?? "");
}
export function planTint(game: { badge?: string | undefined; platform: string }): string {
  return game.badge === "Stars Pack" ? PLANS[planOf(game.platform)].tint : "#34d399";
}
