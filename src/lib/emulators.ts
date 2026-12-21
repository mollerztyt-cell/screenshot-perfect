export type SettingTone = "plain" | "accent" | "on" | "off";

export type EmulatorSetting = { label: string; value: string; tone?: SettingTone };

export type EmulatorChoice = { label: string; description: string; options: string[] };

export type ConsoleLogo = { id: string; name: string; width: number; height: number };

export type Emulator = {
  id: string;
  name: string;
  size: string;
  heroColor: string;
  logo: { width: number; height: number } | null;
  art?: string;
  consoles: ConsoleLogo[];
  totalConsoles?: number;
  settings: EmulatorSetting[] | null;
  choice?: EmulatorChoice;
  hasAdjustments: boolean;
};

const c = (id: string, name: string, width: number, height: number): ConsoleLogo => ({
  id,
  name,
  width,
  height,
});

const consoles = {
  wiiu: c("wiiu", "Wii U", 114, 42),
  "3ds": c("3ds", "Nintendo 3DS", 110, 28),
  gamecube: c("gamecube", "GameCube", 110, 62),
  wii: c("wii", "Wii", 72, 42),
  playstation: c("playstation", "PlayStation", 110, 70),
  ps2: c("ps2", "PlayStation 2", 105, 46),
  psp: c("psp", "PlayStation Portable", 110, 42),
  ps3: c("ps3", "PlayStation 3", 108, 44),
  switch: c("switch", "Nintendo Switch", 68, 66),
  switch2: c("switch2", "Nintendo Switch 2", 68, 62),
  xbox: c("xbox", "Xbox", 72, 64),
  xbox360: c("xbox360", "Xbox 360", 96, 66),
};

const retroConsoles: ConsoleLogo[] = [
  c("snes", "Super Nintendo", 152, 82),
  c("nes", "Nintendo Entertainment System", 152, 82),
  c("n64", "Nintendo 64", 152, 82),
  c("dreamcast", "Dreamcast", 152, 74),
  c("saturn", "Sega Saturn", 152, 74),
  c("nds", "Nintendo DS", 152, 74),
  c("gba", "Game Boy Advance", 152, 62),
  c("gameboy", "Game Boy", 152, 62),
  c("gbc", "Game Boy Color", 152, 62),
  c("megadrive", "Mega Drive", 152, 56),
  c("mastersystem", "Master System", 152, 56),
  c("gamegear", "Game Gear", 152, 56),
];

const extraConsoles = {
  naomi: c("naomi", "NAOMI", 152, 74),
  atomiswave: c("atomiswave", "Atomiswave", 152, 74),
  pcengine: c("pcengine", "PC Engine", 152, 74),
  megacd: c("megacd", "Mega-CD", 152, 56),
  sega32x: c("sega32x", "32X", 152, 56),
  sg1000: c("sg1000", "SG-1000", 152, 56),
  arcade: c("arcade", "Arcade", 152, 74),
  atari2600: c("atari2600", "Atari 2600", 152, 74),
  amiga: c("amiga", "Amiga", 152, 74),
  ngp: c("ngp", "Neo Geo Pocket", 152, 62),
  pokemonmini: c("pokemonmini", "Pokémon mini", 152, 62),
  "3do": c("3do", "3DO", 152, 74),
};
const retroById = Object.fromEntries(retroConsoles.map((x) => [x.id, x]));


const switchSettings: EmulatorSetting[] = [
  { label: "Resolução", value: "1× · 720p" },
  { label: "Anti-aliasing", value: "Desligado", tone: "off" },
  { label: "Filtro anisotrópico", value: "4×", tone: "accent" },
  { label: "Filtro de escala", value: "Bilinear" },
];

export const emulators: Emulator[] = [
  {
    id: "cemu",
    name: "Cemu",
    size: "572,9 MB",
    heroColor: "#061f27",
    logo: { width: 196, height: 82 },
    consoles: [consoles.wiiu],
    settings: [
      { label: "Resolução", value: "Nativa · 720p" },
      { label: "Filtro de escala", value: "Bicúbico", tone: "accent" },
    ],
    hasAdjustments: true,
  },
  {
    id: "azahar",
    name: "Azahar",
    size: "61,5 MB",
    heroColor: "#372b03",
    logo: null,
    art: "https://github.com/azahar-emu.png?size=512",
    consoles: [consoles["3ds"]],
    settings: [
      { label: "Resolução interna", value: "1× · 240p" },
      { label: "Suavização da tela", value: "Ligado", tone: "on" },
      { label: "Filtro de textura", value: "Nenhum" },
    ],
    hasAdjustments: true,
  },
  {
    id: "dolphin",
    name: "Dolphin",
    size: "228,0 MB",
    heroColor: "#090a14",
    logo: { width: 445, height: 80 },
    consoles: [consoles.gamecube, consoles.wii],
    settings: [
      { label: "Resolução interna", value: "1× · 528p" },
      { label: "Anti-aliasing (MSAA)", value: "Desligado", tone: "off" },
      { label: "Filtro anisotrópico", value: "2×", tone: "accent" },
      { label: "Cor real (24 bits)", value: "Ligado", tone: "on" },
      { label: "Sem borrão de cópia", value: "Ligado", tone: "on" },
      { label: "Proporção da tela", value: "Automática" },
      { label: "Hack de widescreen", value: "Desligado", tone: "off" },
    ],
    hasAdjustments: true,
  },
  {
    id: "duckstation",
    name: "DuckStation",
    size: "66,1 MB",
    heroColor: "#04040e",
    logo: { width: 397, height: 83 },
    consoles: [consoles.playstation],
    settings: [
      { label: "Resolução interna", value: "2× · 480p", tone: "accent" },
      { label: "Anti-aliasing (MSAA)", value: "Desligado", tone: "off" },
      { label: "Cor real (24 bits)", value: "Ligado", tone: "on" },
      { label: "Suavização de croma", value: "Ligado", tone: "on" },
      { label: "Geometria sem tremor (PGXP)", value: "Ligado", tone: "on" },
      { label: "Correção de textura (PGXP)", value: "Ligado", tone: "on" },
      { label: "Descarte de polígonos (PGXP)", value: "Ligado", tone: "on" },
      { label: "Filtro de textura", value: "Mais próximo" },
      { label: "Proporção da tela", value: "Do jogo" },
    ],
    hasAdjustments: true,
  },
  {
    id: "pcsx2",
    name: "PCSX2",
    size: "158,4 MB",
    heroColor: "#020305",
    logo: { width: 240, height: 80 },
    consoles: [consoles.ps2],
    settings: [
      { label: "Resolução interna", value: "1× · 448p" },
      { label: "Filtro anisotrópico", value: "4×", tone: "accent" },
      { label: "Patches de widescreen", value: "Ligado", tone: "on" },
      { label: "Nitidez (AMD CAS)", value: "Desligado", tone: "off" },
      { label: "Filtro de textura", value: "Bilinear" },
      { label: "Filtragem trilinear", value: "Automática" },
      { label: "Proporção da tela", value: "Automática" },
      { label: "FXAA", value: "Desligado", tone: "off" },
      { label: "Shader de TV", value: "Desligado", tone: "off" },
    ],
    hasAdjustments: true,
  },
  {
    id: "ppsspp",
    name: "PPSSPP",
    size: "27,6 MB",
    heroColor: "#060e14",
    logo: { width: 272, height: 80 },
    consoles: [consoles.psp],
    settings: [
      { label: "Resolução interna", value: "2× · 544p", tone: "accent" },
      { label: "Filtro anisotrópico", value: "4×", tone: "accent" },
      { label: "Texturas de alta resolução", value: "Desligado", tone: "off" },
      { label: "Filtro de textura", value: "Automático" },
      { label: "Pós-processamento", value: "Desligado", tone: "off" },
    ],
    hasAdjustments: true,
  },
  {
    id: "retroarch",
    name: "RetroArch",
    size: "668,3 MB",
    heroColor: "#1a1214",
    logo: { width: 432, height: 76 },
    consoles: retroConsoles,
    totalConsoles: 69,
    settings: [
      { label: "Nintendo 64", value: "480p", tone: "accent" },
      { label: "Dreamcast e Naomi", value: "480p" },
      { label: "Nintendo DS", value: "2×", tone: "accent" },
      { label: "Filtro anisotrópico (Dreamcast)", value: "4×", tone: "accent" },
      { label: "3DO em alta resolução", value: "Desligado", tone: "off" },
      { label: "Suavização nos jogos 3D", value: "Ligado", tone: "on" },
      { label: "Pixel inteiro nos 2D", value: "Ligado", tone: "on" },
    ],
    choice: {
      label: "Filtro de TV",
      description: "Linhas e brilho de TV dos anos 90. O mais bonito.",
      options: ["TV de tubo", "Tubo curvo", "Linhas leves", "Sem filtro"],
    },
    hasAdjustments: false,
  },
  {
    id: "rpcs3",
    name: "RPCS3",
    size: "295,7 MB",
    heroColor: "#0c1528",
    logo: { width: 347, height: 85 },
    consoles: [consoles.ps3],
    settings: [
      { label: "Resolução", value: "100% · 720p" },
      { label: "Filtro anisotrópico", value: "4×", tone: "accent" },
      { label: "Escala de saída", value: "Bilinear" },
    ],
    hasAdjustments: true,
  },
  {
    id: "eglantine",
    name: "Eglantine",
    size: "404,5 MB",
    heroColor: "#050308",
    logo: null,
    consoles: [consoles.switch2],
    settings: null,
    hasAdjustments: true,
  },
  {
    id: "eden",
    name: "Eden",
    size: "23,8 MB",
    heroColor: "#0a0b0d",
    logo: { width: 203, height: 82 },
    consoles: [consoles.switch],
    settings: switchSettings,
    hasAdjustments: true,
  },
  {
    id: "ryujinx",
    name: "Ryujinx",
    size: "1,1 GB",
    heroColor: "#0a1317",
    logo: { width: 337, height: 84 },
    consoles: [consoles.switch],
    settings: switchSettings,
    choice: {
      label: "Renderizador",
      description: "O mais rápido na maioria das placas. Se o jogo fecha sozinho, use o OpenGL.",
      options: ["Vulkan", "OpenGL"],
    },
    hasAdjustments: true,
  },
  {
    id: "sudachi",
    name: "Sudachi",
    size: "2,3 GB",
    heroColor: "#012a18",
    logo: { width: 270, height: 85 },
    consoles: [consoles.switch],
    settings: switchSettings,
    hasAdjustments: true,
  },
  {
    id: "xemu",
    name: "xemu",
    size: "50,3 MB",
    heroColor: "#1a2505",
    logo: { width: 322, height: 90 },
    consoles: [consoles.xbox],
    settings: [
      { label: "Resolução interna", value: "1× · 480p" },
      { label: "Proporção da tela", value: "Do jogo" },
    ],
    hasAdjustments: false,
  },
  {
    id: "xenia",
    name: "Xenia Canary",
    size: "7,6 MB",
    heroColor: "#1b251d",
    logo: { width: 202, height: 69 },
    consoles: [consoles.xbox360],
    settings: [{ label: "Resolução", value: "720p" }],
    hasAdjustments: true,
  },
  {
    id: "mesen",
    name: "Mesen",
    size: "12,4 MB",
    heroColor: "#1a0f0f",
    logo: null,
    art: "https://kodi.tv/images/addons/omega/game.libretro.mesen/resources/icon.png",
    consoles: [retroById.nes],
    settings: [
      { label: "Filtro de vídeo", value: "Nenhum" },
      { label: "Pixel inteiro", value: "Ligado", tone: "on" },
      { label: "Proporção da tela", value: "Automática" },
    ],
    hasAdjustments: true,
  },
  {
    id: "snes9x",
    name: "Snes9x",
    size: "18,2 MB",
    heroColor: "#14101f",
    logo: null,
    art: "https://kodi.tv/images/addons/omega/game.libretro.snes9x/resources/icon.png",
    consoles: [retroById.snes],
    settings: [
      { label: "Filtro de vídeo", value: "Nenhum" },
      { label: "Pixel inteiro", value: "Ligado", tone: "on" },
      { label: "Proporção da tela", value: "Automática" },
    ],
    hasAdjustments: true,
  },
  {
    id: "mgba",
    name: "mGBA",
    size: "21,7 MB",
    heroColor: "#0d1a12",
    logo: null,
    art: "https://kodi.tv/images/addons/omega/game.libretro.mgba/resources/icon.png",
    consoles: [retroById.gba],
    settings: [
      { label: "Filtro de vídeo", value: "Nenhum" },
      { label: "Correção de cor", value: "Ligado", tone: "on" },
      { label: "Pixel inteiro", value: "Ligado", tone: "on" },
    ],
    hasAdjustments: true,
  },
  {
    id: "melonds",
    name: "melonDS",
    size: "24,9 MB",
    heroColor: "#0a1420",
    logo: null,
    art: "https://kodi.tv/images/addons/omega/game.libretro.melonds/resources/icon.png",
    consoles: [retroById.nds],
    settings: [
      { label: "Resolução interna", value: "2× · 384p", tone: "accent" },
      { label: "Suavização da tela", value: "Ligado", tone: "on" },
      { label: "Disposição das telas", value: "Vertical" },
    ],
    hasAdjustments: true,
  },
  {
    id: "flycast",
    name: "Flycast",
    size: "38,6 MB",
    heroColor: "#101826",
    logo: null,
    art: "https://kodi.tv/images/addons/omega/game.libretro.flycast/resources/icon.png",
    consoles: [retroById.dreamcast, extraConsoles.naomi, extraConsoles.atomiswave],
    settings: [
      { label: "Resolução interna", value: "2× · 960p", tone: "accent" },
      { label: "Filtro anisotrópico", value: "4×", tone: "accent" },
      { label: "Proporção da tela", value: "Automática" },
    ],
    hasAdjustments: true,
  },
  {
    id: "mednafen",
    name: "Mednafen",
    size: "16,3 MB",
    heroColor: "#16121c",
    logo: null,
    art: "https://github.com/mednafen.png?size=512",
    consoles: [retroById.saturn, extraConsoles.pcengine],
    settings: [
      { label: "Filtro de vídeo", value: "Nenhum" },
      { label: "Pixel inteiro", value: "Ligado", tone: "on" },
      { label: "Proporção da tela", value: "Automática" },
    ],
    hasAdjustments: true,
  },
  {
    id: "rmg",
    name: "RMG",
    size: "29,5 MB",
    heroColor: "#0f1a0f",
    logo: null,
    art: "https://storage.superdown.org/i/windows/rosalie-s-mupen-gui/icon.a7d6ec48.jpg",
    consoles: [retroById.n64],
    settings: [
      { label: "Resolução interna", value: "2× · 960p", tone: "accent" },
      { label: "Anti-aliasing", value: "Desligado", tone: "off" },
      { label: "Proporção da tela", value: "Automática" },
    ],
    hasAdjustments: true,
  },
  {
    id: "sameboy",
    name: "SameBoy",
    size: "9,8 MB",
    heroColor: "#121a10",
    logo: null,
    art: "https://kodi.tv/images/addons/omega/game.libretro.sameboy/resources/icon.png",
    consoles: [retroById.gameboy, retroById.gbc],
    settings: [
      { label: "Correção de cor", value: "Ligado", tone: "on" },
      { label: "Filtro de vídeo", value: "Nenhum" },
      { label: "Pixel inteiro", value: "Ligado", tone: "on" },
    ],
    hasAdjustments: true,
  },
  {
    id: "genesis-plus-gx",
    name: "Genesis Plus GX",
    size: "14,1 MB",
    heroColor: "#0d1226",
    logo: null,
    consoles: [
      retroById.megadrive,
      retroById.mastersystem,
      retroById.gamegear,
      extraConsoles.megacd,
      extraConsoles.sega32x,
      extraConsoles.sg1000,
    ],
    settings: [
      { label: "Filtro de vídeo", value: "Nenhum" },
      { label: "Pixel inteiro", value: "Ligado", tone: "on" },
      { label: "Proporção da tela", value: "Automática" },
    ],
    hasAdjustments: true,
  },
  {
    id: "mame",
    name: "MAME",
    size: "312,8 MB",
    heroColor: "#1c1410",
    logo: null,
    art: "https://github.com/mamedev.png?size=512",
    consoles: [extraConsoles.arcade],
    settings: [
      { label: "Filtro de vídeo", value: "Nenhum" },
      { label: "Pixel inteiro", value: "Ligado", tone: "on" },
      { label: "Proporção da tela", value: "Automática" },
    ],
    hasAdjustments: true,
  },
  {
    id: "finalburn-neo",
    name: "FinalBurn Neo",
    size: "46,2 MB",
    heroColor: "#1a1016",
    logo: null,
    art: "https://kodi.tv/images/addons/omega/game.libretro.fbneo/resources/icon.png",
    consoles: [extraConsoles.arcade],
    settings: [
      { label: "Filtro de vídeo", value: "Nenhum" },
      { label: "Pixel inteiro", value: "Ligado", tone: "on" },
      { label: "Proporção da tela", value: "Automática" },
    ],
    hasAdjustments: true,
  },
  {
    id: "stella",
    name: "Stella",
    size: "11,6 MB",
    heroColor: "#201410",
    logo: null,
    art: "https://kodi.tv/images/addons/omega/game.libretro.stella/resources/icon.png",
    consoles: [extraConsoles.atari2600],
    settings: [
      { label: "Filtro de TV", value: "Desligado", tone: "off" },
      { label: "Pixel inteiro", value: "Ligado", tone: "on" },
      { label: "Proporção da tela", value: "Automática" },
    ],
    hasAdjustments: true,
  },
  {
    id: "fs-uae",
    name: "FS-UAE",
    size: "58,4 MB",
    heroColor: "#101820",
    logo: null,
    art: "https://s3-new.macosicons.com/macosicons/parse/iOS_FS-UAE__macOS_27__alR8VSETP5-1c508b465d.png",
    consoles: [extraConsoles.amiga],
    settings: [
      { label: "Filtro de vídeo", value: "Nenhum" },
      { label: "Pixel inteiro", value: "Ligado", tone: "on" },
      { label: "Proporção da tela", value: "Automática" },
    ],
    hasAdjustments: true,
  },
  {
    id: "beetle-neopop",
    name: "Beetle NeoPop",
    size: "8,9 MB",
    heroColor: "#181022",
    logo: null,
    art: "https://kodi.tv/images/addons/omega/game.libretro.beetle-ngp/resources/icon.png",
    consoles: [extraConsoles.ngp],
    settings: [
      { label: "Correção de cor", value: "Ligado", tone: "on" },
      { label: "Pixel inteiro", value: "Ligado", tone: "on" },
    ],
    hasAdjustments: true,
  },
  {
    id: "pokemini",
    name: "PokeMini",
    size: "3,2 MB",
    heroColor: "#1c1808",
    logo: null,
    art: "https://kodi.tv/images/addons/omega/game.libretro.pokemini/resources/icon.png",
    consoles: [extraConsoles.pokemonmini],
    settings: [
      { label: "Filtro de vídeo", value: "Nenhum" },
      { label: "Pixel inteiro", value: "Ligado", tone: "on" },
    ],
    hasAdjustments: false,
  },
  {
    id: "opera",
    name: "Opera",
    size: "13,7 MB",
    heroColor: "#0c1a1a",
    logo: null,
    art: "https://kodi.tv/images/addons/omega/game.libretro.opera/resources/icon.png",
    consoles: [extraConsoles["3do"]],
    settings: [
      { label: "Alta resolução", value: "Desligado", tone: "off" },
      { label: "Pixel inteiro", value: "Ligado", tone: "on" },
      { label: "Proporção da tela", value: "Automática" },
    ],
    hasAdjustments: true,
  },
];

export const graphicsPresets = [
  { id: "baixo", label: "Baixo", description: "Pra PC mais simples ou notebook. Leve e estável." },
  { id: "medio", label: "Médio", description: "O equilíbrio: bem mais nítido, sem pesar." },
  {
    id: "alto",
    label: "Alto",
    description: "Pra PC de jogos e tela grande. O padrão do Comfort.",
  },
  {
    id: "ultra",
    label: "Ultra",
    description: "Resolução de monitor 1440p ou 4K. Pede placa de vídeo forte.",
  },
  {
    id: "personalizado",
    label: "Personalizado",
    description: "Você escolhe cada item. Começa igual ao nível que estava.",
  },
];

export const INSTALLED_EMULATORS_STORAGE_KEY = "vyron.installedEmulators";

/** Installed emulator ids persisted by the Windows app. Empty in the web prototype. */
export function loadInstalledEmulatorIds(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(INSTALLED_EMULATORS_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const known = new Set(emulators.map((e) => e.id));
    return parsed.filter((id): id is string => typeof id === "string" && known.has(id));
  } catch {
    return [];
  }
}

/** Demo state, only shown with ?demo=1 so the installed layout can be previewed. */
export function demoInstalledEmulatorIds(): string[] {
  return ["pcsx2"];
}
