import { describe, expect, test } from "bun:test";
import { continueGame, onlineExampleAt, recentlyPlayedGames, relativePlayedLabel } from "@/lib/home";
import { heroSlides } from "@/lib/data";
import type { InstalledGame } from "@/lib/installed-games";

const game = (id: string, lastPlayedAt?: string): InstalledGame => ({
  id,
  title: id,
  console: "PlayStation 2",
  cover: "capa.jpg",
  lastPlayedAt,
});

describe("banners do Início", () => {
  test("9 banners únicos, cada um com destino", () => {
    expect(heroSlides).toHaveLength(9);
    expect(new Set(heroSlides.map((s) => s.title)).size).toBe(9);
    expect(new Set(heroSlides.map((s) => s.image)).size).toBe(9);
    for (const slide of heroSlides) {
      expect(slide.subtitle.length).toBeGreaterThan(0);
      expect(slide.cta.length).toBeGreaterThan(0);
      expect(slide.href.startsWith("/")).toBe(true);
    }
  });
});

describe("online de exemplo do Início", () => {
  test("madrugada tem menos gente que a noite", () => {
    const madrugada = onlineExampleAt(new Date(2026, 11, 22, 3, 0));
    const noite = onlineExampleAt(new Date(2026, 11, 22, 20, 0));
    expect(madrugada).toBeLessThan(noite);
    expect(madrugada).toBeGreaterThan(0);
  });

  test("anda devagar: vizinhos de 20s não pulam", () => {
    const a = onlineExampleAt(new Date(2026, 11, 22, 20, 0, 0));
    const b = onlineExampleAt(new Date(2026, 11, 22, 20, 0, 20));
    expect(Math.abs(b - a)).toBeLessThanOrEqual(20);
  });
});

describe("tempo relativo do Início", () => {
  const now = new Date(2026, 11, 22, 12, 0).getTime();
  test("formatos como nos cartões", () => {
    expect(relativePlayedLabel(new Date(now - 30_000).toISOString(), now)).toBe("agora há pouco");
    expect(relativePlayedLabel(new Date(now - 9 * 3600_000).toISOString(), now)).toBe("há 9 h");
    expect(relativePlayedLabel(new Date(now - 26 * 3600_000).toISOString(), now)).toBe("há 1 dia");
    expect(relativePlayedLabel(new Date(now - 11 * 86400_000).toISOString(), now)).toBe("há 11 dias");
    expect(relativePlayedLabel(undefined, now)).toBe("nunca jogado");
  });
});

describe("continuar e recentes do Início", () => {
  const games = [
    game("antigo", "2026-12-20T10:00:00.000Z"),
    game("nunca"),
    game("ultimo", "2026-12-22T01:00:00.000Z"),
    game("meio", "2026-12-21T10:00:00.000Z"),
  ];

  test("recentes ordenados, sem nunca jogado", () => {
    expect(recentlyPlayedGames(games).map((g) => g.id)).toEqual(["ultimo", "meio", "antigo"]);
  });

  test("continuar é o último jogado; sem jogos, null", () => {
    expect(continueGame(games)?.id).toBe("ultimo");
    expect(continueGame([])).toBeNull();
    expect(continueGame([game("nunca")])).toBeNull();
  });
});
