import { describe, expect, it } from "vitest";
import { mergeMetadata, needsMetadata } from "@/lib/metadata-fill";
import { parseSteamDetails, parseWikipediaSummary, pickExactMatch } from "@/lib/metadata-api";

describe("preencher só o que falta", () => {
  it("busca só entra em campo vazio", () => {
    expect(mergeMetadata({ cover: "minha.jpg", description: "" }, {}, { cover: "buscada.jpg", description: "Texto" }))
      .toEqual({ cover: "minha.jpg", description: "Texto" });
    expect(mergeMetadata({ cover: "", description: "Minha" }, {}, { cover: "buscada.jpg", description: "Outra" }))
      .toEqual({ cover: "buscada.jpg", description: "Minha" });
  });
  it("escolha manual vence existente e busca", () => {
    expect(mergeMetadata({ cover: "catalogo.jpg", description: "Catálogo" },
      { cover: "manual.jpg", description: "Manual" }, { cover: "buscada.jpg", description: "Buscada" }))
      .toEqual({ cover: "manual.jpg", description: "Manual" });
  });
  it("completo não busca", () => {
    expect(needsMetadata({ cover: "a.jpg", description: "Texto" }, {})).toBe(false);
    expect(needsMetadata({ cover: "", description: "Texto" }, { cover: "manual.jpg" })).toBe(false);
    expect(needsMetadata({ cover: "a.jpg" }, {})).toBe(true);
  });
  it("só aceita título exato da Steam", () => {
    const items = [{ title: "Hollow Knight: Silksong" }, { title: "Hollow Knight" }];
    expect(pickExactMatch(items, "hollow knight")?.title).toBe("Hollow Knight");
    expect(pickExactMatch(items, "Hollow")).toBeNull();
  });
  it("parsers das fontes gratuitas", () => {
    expect(parseSteamDetails({ "367520": { success: true, data: { short_description: "Explore <b>Hallownest</b>." } } }, 367520))
      .toMatchObject({ description: "Explore Hallownest.", source: "Steam" });
    expect(parseWikipediaSummary({ extract: "Jogo de plataforma.", thumbnail: { source: "x.jpg" } }))
      .toEqual({ cover: "", description: "Jogo de plataforma.", source: "Wikipédia" });
  });
});
