import { describe, expect, test } from "bun:test";
import {
  continueGame,
  FIRST_CONSOLE_OPTIONS,
  displayConsoleName,
  fromYourTimeSubtitle,
  homeRailTabLabel,
  isNostalgicConsole,
  memoryCardSlots,
  recentlyPlayedGames,
  relativePlayedLabel,
  resolveHomeRailTab,
  saveMediaKind,
  shortConsoleName,
  sinceConsoleLabel,
} from "@/lib/home";
import { consoles } from "@/lib/data";
import { consoleLogos } from "@/lib/console-logos";
import { heroSlides } from "@/lib/home-banners";
import type { InstalledGame } from "@/lib/installed-games";

const game = (id: string, lastPlayedAt?: string): InstalledGame => ({
  id,
  title: id,
  console: "PlayStation 2",
  cover: "capa.jpg",
  lastPlayedAt,
});

describe("banners do Início", () => {
  test("os 9 banners do modelo, na ordem e com os textos dele", () => {
    expect(heroSlides.map((s) => s.title)).toEqual([
      "Grand Theft Auto VI",
      "Phantom Blade Zero",
      "EA SPORTS FC 27",
      "Onimusha: Way of the Sword",
      "The Legend of Zelda: Ocarina of Time",
      "Call of Duty: Modern Warfare 4",
      "Donkey Kong: Bananza",
      "Gears Of War: E-Day",
      "Modo Mobile",
    ]);
    expect(new Set(heroSlides.map((s) => s.art)).size).toBe(9);
    // FC 27 e Onimusha têm botão no modelo; o Modo Mobile ganhou o
    // dele porque o mobile já existe (nada de "Em breve").
    expect(heroSlides.filter((s) => s.cta).map((s) => s.cta)).toEqual([
      "Jogar agora",
      "Conferir",
      "Jogar no celular",
    ]);
    const mobile = heroSlides.at(-1)!;
    expect(mobile.subtitle).toContain("Já disponível");
    expect(mobile.href).toBe("/celular");
    for (const slide of heroSlides) {
      expect(slide.subtitle.length).toBeGreaterThan(0);
      // Quebra do título fixada (máx. 2 linhas) e remontando o título:
      // é o que impede o bloco enorme cobrindo a arte.
      expect(slide.titleLines.length).toBeLessThanOrEqual(2);
      expect(slide.titleLines.join(" ")).toBe(slide.title);
      // Enquadramento conferido banner a banner no corte do hero:
      // sem position o object-cover centraliza e come cabeça/logo.
      expect(slide.position).toMatch(/^(\d+% center|center \d+%)$/);
      expect(slide.href.startsWith("/")).toBe(true);
    }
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

describe("nostalgia do Início", () => {
  test("selo do console do coração", () => {
    expect(sinceConsoleLabel("PS2")).toBe("Desde o PS2");
    expect(sinceConsoleLabel("SWITCH 2")).toBe("Desde o Switch 2");
    expect(sinceConsoleLabel("SUPER NINTENDO")).toBe("Desde o Super Nintendo");
    expect(displayConsoleName("GAME BOY ADVANCE")).toBe("Game Boy Advance");
    expect(displayConsoleName("XBOX 360")).toBe("Xbox 360");
    expect(displayConsoleName("NES")).toBe("NES");
  });

  test("mídia do save: disco nos de CD/DVD, cartucho nos de cartucho", () => {
    for (const name of ["PlayStation 2", "PS5", "Xbox 360", "GAMECUBE", "Dreamcast", "Wii"]) {
      expect(saveMediaKind(name)).toBe("disco");
    }
    for (const name of ["SUPER NINTENDO", "NES", "NINTENDO 64", "GAME BOY", "MEGA DRIVE", "ATARI 2600", "SWITCH"]) {
      expect(saveMediaKind(name)).toBe("cartucho");
    }
  });
});

describe("fileira única do Início", () => {
  test("aba inicial: lembra a última; sem memória, pelo console do coração", () => {
    expect(resolveHomeRailTab(null, true)).toBe("tempo");
    expect(resolveHomeRailTab(null, false)).toBe("chegados");
    expect(resolveHomeRailTab("chegados", true)).toBe("chegados");
    expect(resolveHomeRailTab("tempo", false)).toBe("tempo");
    expect(resolveHomeRailTab("outra", true)).toBe("tempo");
  });

  test("nome curto do console embaixo da capa", () => {
    expect(shortConsoleName("Nintendo Switch 2")).toBe("Switch 2");
    expect(shortConsoleName("Nintendo Switch")).toBe("Switch");
    expect(shortConsoleName("PlayStation 5")).toBe("PS5");
    expect(shortConsoleName("PlayStation 2")).toBe("PS2");
    expect(shortConsoleName("Xbox 360")).toBe("Xbox 360");
  });

  test("texto nostálgico só até a geração do PS3/Xbox 360", () => {
    for (const name of ["PS2", "PS3", "XBOX 360", "SUPER NINTENDO", "GAME BOY", "PSP"]) {
      expect(isNostalgicConsole(name)).toBe(true);
    }
    for (const name of ["SWITCH 2", "SWITCH", "PS5", "PS4", "XBOX SERIES", "XBOX ONE", "Wii U", "3DS"]) {
      expect(isNostalgicConsole(name)).toBe(false);
    }
    expect(fromYourTimeSubtitle("PS2", "PlayStation 2")).toContain("voltar pro quarto");
    // Nos mais novos não há linha de subtítulo: a aba já diz "Do Switch 2".
    expect(fromYourTimeSubtitle("SWITCH 2", "Nintendo Switch 2")).toBeNull();
    expect(homeRailTabLabel("SWITCH 2")).toBe("Do Switch 2");
    expect(homeRailTabLabel("PS5")).toBe("Do PS5");
    expect(homeRailTabLabel("PS2")).toBe("Do seu tempo");
    expect(homeRailTabLabel(null)).toBe("Do seu tempo");
  });

  test("12 opções do primeiro console, em ordem de época e com logo", () => {
    expect(FIRST_CONSOLE_OPTIONS).toEqual([
      "ATARI 2600",
      "Master System",
      "NES",
      "MEGA DRIVE",
      "SUPER NINTENDO",
      "GAME BOY",
      "PlayStation",
      "NINTENDO 64",
      "PS2",
      "GAME BOY ADVANCE",
      "PSP",
      "XBOX 360",
    ]);
    const names = new Set(consoles.map((c) => c.name));
    for (const name of FIRST_CONSOLE_OPTIONS) {
      expect(names.has(name)).toBe(true);
      expect(consoleLogos[name]?.src).toBeTruthy();
    }
  });

  test("espaços do memory card: outros recentes + vazios até 4", () => {
    const games = [
      game("ultimo", "2026-12-22T01:00:00.000Z"),
      game("meio", "2026-12-21T10:00:00.000Z"),
      game("antigo", "2026-12-20T10:00:00.000Z"),
      game("nunca"),
    ];
    const ids = (slots: ReturnType<typeof memoryCardSlots>) =>
      slots.map((s) => (s.kind === "game" ? s.game.id : s.kind));
    expect(ids(memoryCardSlots(games, "ultimo"))).toEqual([
      "meio",
      "antigo",
      "empty",
      "empty",
    ]);
    expect(ids(memoryCardSlots(games, "meio"))).toEqual([
      "ultimo",
      "antigo",
      "empty",
      "empty",
    ]);
    expect(ids(memoryCardSlots([], null))).toEqual(["empty", "empty", "empty", "empty"]);
  });

  test("memory card: excedente vira +N no último espaço", () => {
    const mk = (n: number) =>
      Array.from({ length: n }, (_, i) =>
        game(`g${i}`, `2026-12-${String(22 - i).padStart(2, "0")}T01:00:00.000Z`),
      );
    // Save principal + 4 recentes: cabem todos, sem +N.
    expect(memoryCardSlots(mk(5), "g0").map((s) => s.kind)).toEqual([
      "game",
      "game",
      "game",
      "game",
    ]);
    // Save principal + 5 recentes: 3 jogos + "+2" (os que ficaram de fora).
    const five = memoryCardSlots(mk(6), "g0");
    expect(five.map((s) => (s.kind === "game" ? s.game.id : s.kind))).toEqual([
      "g1",
      "g2",
      "g3",
      "more",
    ]);
    expect(five[3]).toEqual({ kind: "more", count: 2 });
    // Save principal + 7 recentes: "+4".
    expect(memoryCardSlots(mk(8), "g0")[3]).toEqual({ kind: "more", count: 4 });
  });
});
