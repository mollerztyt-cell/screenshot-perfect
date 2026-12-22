import { describe, expect, test } from "bun:test";
import {
  favoriteKey,
  formatPlayMinutes,
  mostPlayedConsole,
  mostPlayedGame,
  normalizeFavorites,
  profileStats,
  scaledImageSize,
} from "@/lib/profile-page";
import type { InstalledGame } from "@/lib/installed-games";

const game = (patch: Partial<InstalledGame>): InstalledGame => ({
  id: "g",
  title: "Jogo",
  console: "PlayStation 2",
  cover: "capa.jpg",
  ...patch,
});

describe("números do perfil", () => {
  test("soma minutos, jogos, consoles diferentes e favoritos", () => {
    const stats = profileStats([
      game({ id: "a", playMinutes: 6, favorite: true }),
      game({ id: "b", playMinutes: 3 }),
      game({ id: "c", console: "PS2", playMinutes: 10 }),
      game({ id: "d", console: "Nintendo Switch", favorite: true }),
    ]);
    // "PlayStation 2" e "PS2" são o mesmo console.
    expect(stats).toEqual({ totalMinutes: 19, games: 4, consoles: 2, favorites: 2 });
  });

  test("perfil novo, sem jogos: tudo zero, sem traço", () => {
    expect(profileStats([])).toEqual({ totalMinutes: 0, games: 0, consoles: 0, favorites: 0 });
    expect(mostPlayedGame([])).toBeNull();
    expect(mostPlayedConsole([])).toBeNull();
  });

  test("tempo de jogo legível", () => {
    expect(formatPlayMinutes(0)).toBe("0 min");
    expect(formatPlayMinutes(9)).toBe("9 min");
    expect(formatPlayMinutes(60)).toBe("1 h");
    expect(formatPlayMinutes(125)).toBe("2 h 5 min");
  });

  test("mais jogado e console mais jogado por playMinutes", () => {
    const games = [
      game({ id: "a", title: "Resident Evil 4", playMinutes: 6 }),
      game({ id: "b", title: "The Warriors", playMinutes: 3 }),
      game({ id: "c", title: "Mario Kart 8", console: "Nintendo Switch", playMinutes: 5 }),
    ];
    expect(mostPlayedGame(games)?.title).toBe("Resident Evil 4");
    expect(mostPlayedConsole(games)).toEqual({ console: "PS2", minutes: 9, games: 2 });
    // Instalado mas nunca jogado não vira "mais jogado".
    expect(mostPlayedGame([game({ playMinutes: 0 })])).toBeNull();
    expect(mostPlayedConsole([game({})])).toBeNull();
  });
});

describe("favoritos salvos", () => {
  const legacy = [
    { id: "ff-resonance", title: "FINAL FANTASY RESONANCE", cover: "ff.jpg", platform: "Nintendo Switch 2" },
  ];

  test("id antigo de newArrivals vira título, capa e console", () => {
    expect(normalizeFavorites(["ff-resonance"], legacy)).toEqual([
      { id: "ff-resonance", title: "FINAL FANTASY RESONANCE", cover: "ff.jpg", console: "Nintendo Switch 2" },
    ]);
  });

  test("objeto novo é preservado e id desconhecido não some", () => {
    const saved = { id: "gow2", title: "God of War II", cover: "gow.jpg", console: "PlayStation 2" };
    expect(normalizeFavorites([saved, "sumiu"], legacy)).toEqual([
      saved,
      { id: "sumiu", title: "sumiu", cover: "", console: "" },
    ]);
  });

  test("sem repetir o mesmo jogo e no máximo 6", () => {
    const many = Array.from({ length: 8 }, (_, i) => ({
      id: `g${i}`,
      title: `Jogo ${i}`,
      cover: "",
      console: "PS2",
    }));
    expect(normalizeFavorites([...many, many[0]], legacy)).toHaveLength(6);
    expect(favoriteKey({ title: "Pokémon Red", console: "GAME BOY" })).toBe(
      favoriteKey({ title: "pokemon red", console: "game boy" }),
    );
  });
});

describe("redução de foto e capa", () => {
  test("foto grande cai pra 512px mantendo a proporção", () => {
    expect(scaledImageSize(4000, 3000, 512)).toEqual({ width: 512, height: 384 });
  });

  test("capa grande cai pra 1600px e imagem pequena fica como está", () => {
    expect(scaledImageSize(3840, 2160, 1600)).toEqual({ width: 1600, height: 900 });
    expect(scaledImageSize(800, 600, 1600)).toEqual({ width: 800, height: 600 });
  });
});
