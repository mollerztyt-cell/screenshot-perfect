import { describe, expect, it } from "vitest";
import { EXPAND_COVERS, STARS_COVERS } from "@/components/arena/store/store-expansions";

describe("parede de capas das Expansões", () => {
  it("não repete nenhum jogo", () => {
    const all = [...STARS_COVERS, ...EXPAND_COVERS];
    expect(new Set(all).size).toBe(all.length);
    expect(STARS_COVERS.length).toBeGreaterThanOrEqual(36);
    expect(EXPAND_COVERS.length).toBeGreaterThanOrEqual(36);
  });

  it("cada coluna tem capas próprias, sem cruzar com as outras", () => {
    for (const covers of [STARS_COVERS, EXPAND_COVERS]) {
      const cols = [0, 1, 2].map((col) => covers.filter((_, i) => i % 3 === col));
      const seen = new Set<string>();
      for (const col of cols) {
        // 12 capas por coluna: o loop só repete depois de passar todas,
        // então nenhuma aparece duas vezes na tela ao mesmo tempo.
        expect(col.length).toBeGreaterThanOrEqual(12);
        for (const src of col) {
          expect(seen.has(src)).toBe(false);
          seen.add(src);
        }
      }
    }
  });
});
