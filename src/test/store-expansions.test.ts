import { describe, expect, it } from "vitest";
import { EXPAND_COVERS, STARS_COVERS } from "@/components/arena/store/store-expansions";

const FAMOUS = [
  "Grand Theft Auto VI",
  "God of War: Ragnarök",
  "The Legend of Zelda: Tears of the Kingdom",
  "Mario Kart 8 Deluxe",
  "Resident Evil 4",
  "The Last of Us Part I",
  "Elden Ring",
  "Minecraft",
  "EA Sports FC 26",
  "Call of Duty: Modern Warfare III",
  "Grand Theft Auto: San Andreas",
  "God of War II",
  "Super Mario 64",
  "Pokémon Emerald",
];

describe("parede de capas das Expansões", () => {
  it("só jogos famosos, sem repetir jogo nem capa", () => {
    const all = [...STARS_COVERS, ...EXPAND_COVERS];
    expect(new Set(all.map((c) => c.name)).size).toBe(all.length);
    expect(new Set(all.map((c) => c.src)).size).toBe(all.length);
    expect(STARS_COVERS.length).toBeGreaterThanOrEqual(36);
    expect(EXPAND_COVERS.length).toBeGreaterThanOrEqual(36);
    for (const name of FAMOUS) expect(all.some((c) => c.name === name)).toBe(true);
  });

  it("nenhuma franquia domina a parede", () => {
    const all = [...STARS_COVERS, ...EXPAND_COVERS].map((c) => c.name);
    for (const franchise of [
      "Grand Theft Auto",
      "God of War",
      "Zelda",
      "Mario",
      "Final Fantasy",
      "Persona",
      "Street Fighter",
      "Mortal Kombat",
      "Halo",
      "Donkey Kong",
    ]) {
      expect(all.filter((n) => n.includes(franchise)).length).toBeLessThanOrEqual(2);
    }
  });

  it("cada coluna tem capas próprias, sem cruzar com as outras", () => {
    for (const covers of [STARS_COVERS, EXPAND_COVERS]) {
      const cols = [0, 1, 2].map((col) => covers.filter((_, i) => i % 3 === col));
      const seen = new Set<string>();
      for (const col of cols) {
        expect(col.length).toBeGreaterThanOrEqual(12);
        for (const cover of col) {
          expect(seen.has(cover.src)).toBe(false);
          seen.add(cover.src);
        }
      }
    }
  });
});
