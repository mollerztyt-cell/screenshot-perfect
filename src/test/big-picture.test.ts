import { describe, expect, it } from "vitest";
import {
  BP_KEYBOARD_ROWS,
  BP_PAD_BUTTONS,
  axisDirection,
  bpPadState,
  cycleSection,
  filterSearchGames,
  homeArtFor,
  homeRowOffset,
  preloadWindowUrls,
  spatialNext,
  type BpRect,
} from "@/lib/big-picture";

describe("Big Picture sections", () => {
  it("LB/RB gira pelas seções com volta nas pontas", () => {
    expect(cycleSection("inicio", 1)).toBe("biblioteca");
    expect(cycleSection("downloads", 1)).toBe("inicio");
    expect(cycleSection("inicio", -1)).toBe("downloads");
  });
});

describe("Big Picture spatial navigation", () => {
  // Grade 3x2 de cards 100x140 com respiro de 20.
  const rects: BpRect[] = [0, 1].flatMap((row) =>
    [0, 1, 2].map((col) => ({ x: col * 120, y: row * 160, width: 100, height: 140 })),
  );

  it("setas andam pela grade", () => {
    expect(spatialNext(rects, 0, "right")).toBe(1);
    expect(spatialNext(rects, 0, "down")).toBe(3);
    expect(spatialNext(rects, 4, "up")).toBe(1);
    expect(spatialNext(rects, 4, "left")).toBe(3);
  });

  it("sem vizinho na direção, fica onde está", () => {
    expect(spatialNext(rects, 0, "left")).toBe(0);
    expect(spatialNext(rects, 0, "up")).toBe(0);
    expect(spatialNext(rects, 5, "right")).toBe(5);
    expect(spatialNext(rects, 5, "down")).toBe(5);
  });
});

describe("Big Picture search", () => {
  const games = [
    { title: "Pokémon Legends Z-A", cover: "a", console: "Nintendo Switch 2" },
    { title: "Pokemon Quest", cover: "b", console: "Nintendo Switch" },
    { title: "Pokemon Quest", cover: "b", console: "Nintendo Switch" },
    { title: "Resident Evil 4", cover: "c", console: "PlayStation 2" },
  ];

  it("acha sem acento e sem repetir título+console", () => {
    const results = filterSearchGames(games, "pokemon");
    expect(results.map((g) => g.title)).toEqual(["Pokémon Legends Z-A", "Pokemon Quest"]);
  });

  it("dentro de um console, busca só nele; fora, em todos", () => {
    const shrek = [
      { title: "Shrek 2: The Game", cover: "a", console: "PlayStation 2" },
      { title: "Shrek SuperSlam", cover: "b", console: "PlayStation 2" },
      { title: "Shrek 2: The Game", cover: "c", console: "GameCube" },
      { title: "Shrek Smash n' Crash Racing", cover: "d", console: "Nintendo DS" },
    ];
    expect(filterSearchGames(shrek, "shrek").map((g) => g.console)).toEqual([
      "PlayStation 2",
      "PlayStation 2",
      "GameCube",
      "Nintendo DS",
    ]);
    expect(filterSearchGames(shrek, "shrek", 120, "PlayStation 2").map((g) => g.title)).toEqual([
      "Shrek 2: The Game",
      "Shrek SuperSlam",
    ]);
    expect(filterSearchGames(shrek, "shrek", 120, null)).toHaveLength(4);
  });

  it("menos de 2 letras não busca", () => {
    expect(filterSearchGames(games, "p")).toEqual([]);
    expect(filterSearchGames(games, " ")).toEqual([]);
  });

  it("teclado na tela tem 4 linhas de 10 teclas", () => {
    expect(BP_KEYBOARD_ROWS).toHaveLength(4);
    BP_KEYBOARD_ROWS.forEach((row) => expect(row).toHaveLength(10));
  });
});

describe("Big Picture gamepad", () => {
  it("botões padrão viram ações", () => {
    expect(BP_PAD_BUTTONS[0]).toBe("select");
    expect(BP_PAD_BUTTONS[1]).toBe("back");
    expect(BP_PAD_BUTTONS[2]).toBe("favorite");
    expect(BP_PAD_BUTTONS[3]).toBe("search");
    expect(BP_PAD_BUTTONS[4]).toBe("prevSection");
    expect(BP_PAD_BUTTONS[5]).toBe("nextSection");
    expect(BP_PAD_BUTTONS[9]).toBe("menu");
  });

  const pad = (
    down: number[],
    extra: Partial<Parameters<typeof bpPadState>[0]> = {},
  ): Parameters<typeof bpPadState>[0] => ({
    id: "Xbox 360 Controller (XInput STANDARD GAMEPAD)",
    mapping: "standard",
    buttons: Array.from({ length: 18 }, (_, i) => ({
      pressed: down.includes(i),
      value: down.includes(i) ? 1 : 0,
    })),
    axes: [0, 0, 0, 0],
    ...extra,
  });

  it("standard: A seleciona, direcional vira direção, Home abre menu", () => {
    expect(bpPadState(pad([0])).actions).toEqual(new Set(["select"]));
    expect(bpPadState(pad([15])).direction).toBe("right");
    expect(bpPadState(pad([16])).actions).toEqual(new Set(["menu"]));
    expect(bpPadState(pad([8])).actions).toEqual(new Set(["back"]));
  });

  it("PlayStation sem standard (Firefox/Safari): ✕ é o botão 1", () => {
    const ps = (down: number[], axes = [0, 0, 0, -1, -1, 0]) =>
      pad(down, { id: "054c-09cc-Wireless Controller", mapping: "", axes });
    expect(bpPadState(ps([1])).actions).toEqual(new Set(["select"]));
    expect(bpPadState(ps([2])).actions).toEqual(new Set(["back"]));
    expect(bpPadState(ps([0])).actions).toEqual(new Set(["favorite"]));
    expect(bpPadState(ps([9])).actions).toEqual(new Set(["menu"]));
    expect(bpPadState(ps([])).direction).toBeNull(); // gatilhos em -1 não andam
    expect(bpPadState(ps([], [0, 0, 0.9, -1, -1, 0])).direction).toBe("right");
  });

  it("Xbox sem standard e genérico com direcional em eixo", () => {
    const xbox = pad([7], { id: "045e-028e-Xbox 360 Controller", mapping: "" });
    expect(bpPadState(xbox).actions).toEqual(new Set(["menu"]));
    const generic = pad([], { id: "USB Gamepad", mapping: "", axes: [0, 0, 0, 0, 0, 0, 1, 0] });
    expect(bpPadState(generic).direction).toBe("right");
    const hat = pad([], {
      id: "USB Gamepad",
      mapping: "",
      axes: [0, 0, 0, 0, 0, 0, 0, 0, 0, -1],
    });
    expect(bpPadState(hat).direction).toBe("up");
  });

  it("botão conta pelo valor mesmo sem pressed; analógico direito anda", () => {
    const analog = pad([], { axes: [0, 0, -0.9, 0] });
    expect(bpPadState(analog).direction).toBe("left");
    const byValue = pad([]);
    (byValue.buttons as { pressed: boolean; value: number }[])[0] = {
      pressed: false,
      value: 0.8,
    };
    expect(bpPadState(byValue).actions).toEqual(new Set(["select"]));
  });

  it("analógico só vira direção depois do limiar", () => {
    expect(axisDirection(0.2, 0.1)).toBeNull();
    expect(axisDirection(0.9, 0.1)).toBe("right");
    expect(axisDirection(-0.9, 0)).toBe("left");
    expect(axisDirection(0, 0.9)).toBe("down");
    expect(axisDirection(0.1, -0.9)).toBe("up");
  });
});

describe("Big Picture Início", () => {
  it("arte larga por jogo instalado, capa como reserva", () => {
    expect(homeArtFor({ id: "resident-evil-4-ps2", cover: "capa.jpg" })).toContain("image_bio4");
    expect(homeArtFor({ id: "example-the-warriors-ps2", cover: "capa.jpg" })).toContain(
      "the-warriors-5e6a4c984eaea",
    );
    expect(homeArtFor({ id: "outro", cover: "capa.jpg" })).toBe("capa.jpg");
    expect(homeArtFor({ cover: "capa.jpg" })).toBe("capa.jpg");
  });

  it("fileira desliza mantendo o focado na primeira posição", () => {
    expect(homeRowOffset(0, 176, 12)).toBe(0);
    expect(homeRowOffset(1, 176, 12)).toBe(-188);
    expect(homeRowOffset(3, 176, 12)).toBe(-564);
  });
});

describe("Big Picture pré-carregamento", () => {
  it("foco primeiro, vizinhos alternando, sem repetir", () => {
    const urls = ["a", "b", "c", "d", "e", "c"];
    expect(preloadWindowUrls(urls, 2, 2)).toEqual(["c", "d", "b", "e", "a"]);
    expect(preloadWindowUrls(urls, 0, 2)).toEqual(["a", "b", "c"]);
    expect(preloadWindowUrls(urls, 99, 1)).toEqual(["c", "e"]);
    expect(preloadWindowUrls([], 0)).toEqual([]);
  });
});
