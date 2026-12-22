import { consoleLogos } from "./console-logos";

export type SettingTone = "plain" | "accent" | "on" | "off";

export type EmulatorSetting = { label: string; value: string; tone?: SettingTone };

export type EmulatorChoice = {
  label: string;
  description: string;
  options: string[];
  /** Descrição exibida à esquerda para cada opção; sem entrada, usa `description`. */
  descriptions?: Record<string, string>;
};

export type ConsoleLogo = { id: string; name: string; width: number; height: number; src?: string };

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
/** Console do RetroArch com o logo local do projeto (public/images/console-logos). */
const rc = (key: string, name: string): ConsoleLogo => ({
  id: key.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
  name,
  width: 152,
  height: 74,
  src: consoleLogos[key].src,
});

/**
 * Os 69 consoles do RetroArch, na ordem do painel "Abre os jogos de":
 * os 12 primeiros usam o logo do manifest e o restante o logo local,
 * nenhum fica só com o nome em texto.
 */
const retroAllConsoles: ConsoleLogo[] = [
  ...retroConsoles,
  rc("MEGA-CD", "Mega-CD"),
  rc("32X", "32X"),
  rc("SG-1000", "SG-1000"),
  rc("MAME", "MAME"),
  rc("FINALBURN NEO", "FinalBurn Neo"),
  rc("CPS I", "CPS I"),
  rc("CPS II", "CPS II"),
  rc("CPS III", "CPS III"),
  rc("NEO GEO", "Neo Geo"),
  rc("NEO·GEO CD", "Neo Geo CD"),
  rc("NEOGEO POCKET", "NeoGeo Pocket"),
  rc("POCKET COLOR", "NeoGeo Pocket Color"),
  rc("ATOMISWAVE", "Atomiswave"),
  rc("LIGHT GUN", "Light Gun"),
  rc("ATARI 2600", "Atari 2600"),
  rc("ATARI 5200", "Atari 5200"),
  rc("ATARI 7800", "Atari 7800"),
  rc("JAGUAR", "Jaguar"),
  rc("DISK SYSTEM", "Disk System"),
  rc("VIRTUAL BOY", "Virtual Boy"),
  rc("GAME & WATCH", "Game & Watch"),
  rc("PC Engine", "PC Engine"),
  rc("PC Engine CD", "PC Engine CD"),
  rc("SUPERGRAFX", "SuperGrafx"),
  rc("NAOMI 2", "NAOMI 2"),
  rc("WonderSwan Color", "WonderSwan Color"),
  rc("3DO", "3DO"),
  rc("COLECOVISION", "ColecoVision"),
  rc("ODYSSEY²", "Odyssey²"),
  rc("VECTREX", "Vectrex"),
  rc("SUFAMI TURBO", "Sufami Turbo"),
  rc("PHILIPS CD-i", "Philips CD-i"),
  rc("AMIGA", "Amiga"),
  rc("PlayStation", "PlayStation"),
  rc("LYNX", "Lynx"),
  rc("WonderSwan", "WonderSwan"),
  rc("INTELLIVISION", "Intellivision"),
  rc("Pokémon mini", "Pokémon mini"),
  rc("SEGA PICO", "Sega Pico"),
  rc("64DD", "64DD"),
  rc("Satellaview", "Satellaview"),
  rc("JAGUAR CD", "Jaguar CD"),
  rc("CDTV", "CDTV"),
  rc("CHANNEL F", "Channel F"),
  rc("astrocade", "Astrocade"),
  rc("ARCADIA-2001", "Arcadia 2001"),
  rc("Super Cassette Vision", "Super Cassette Vision"),
  rc("CASIO LOOPY", "Casio Loopy"),
  rc("CASIO PV-1000", "Casio PV-1000"),
  rc("SUPER A'CAN", "Super A'Can"),
  rc("CREATIVISION", "CreatiVision"),
  rc("V.SMILE", "V.Smile"),
  rc("GP32", "GP32"),
  rc("game.com", "game.com"),
  rc("SUPERVISION", "Supervision"),
  rc("GAME MASTER", "Game Master"),
  rc("ADVENTURE VISION", "Adventure Vision"),
];
const retroById = Object.fromEntries(retroConsoles.map((x) => [x.id, x]));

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
    consoles: retroAllConsoles,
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
      descriptions: {
        "TV de tubo": "Linhas e brilho de TV dos anos 90. O mais bonito.",
        "Tubo curvo": "Tela curva com linhas suaves. Pesa pouco.",
        "Linhas leves": "Só as linhas de varredura. Pra PC mais simples.",
        "Sem filtro": "A imagem limpa, pixel por pixel.",
      },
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
    settings: [
      { label: "Resolução", value: "1× · 720p" },
      { label: "Anti-aliasing", value: "Desligado", tone: "off" },
      { label: "Filtro anisotrópico", value: "Padrão" },
      { label: "Filtro de escala", value: "Bilinear" },
    ],
    hasAdjustments: true,
  },
  {
    id: "ryujinx",
    name: "Ryujinx",
    size: "1,1 GB",
    heroColor: "#0a1317",
    logo: { width: 337, height: 84 },
    consoles: [consoles.switch],
    settings: [
      { label: "Resolução", value: "1× · 720p" },
      { label: "Anti-aliasing", value: "Desligado", tone: "off" },
      { label: "Filtro anisotrópico", value: "Automático" },
      { label: "Filtro de escala", value: "Bilinear" },
    ],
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
    settings: [
      { label: "Resolução", value: "1× · 720p" },
      { label: "Anti-aliasing", value: "Desligado", tone: "off" },
      { label: "Filtro anisotrópico", value: "Padrão" },
      { label: "Filtro de escala", value: "Bilinear" },
    ],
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

const onOffOptions: string[] = ["Desligado", "Ligado"];

/**
 * Opções exatas do Personalizado de Gráficos por emulador e item, inspecionadas
 * no Arena em 2026-12-21. `null` = item fixo, sem dropdown mesmo no
 * Personalizado. Azahar corresponde ao Citra do Arena. Emuladores fora desta
 * tabela mantêm o comportamento simples: Ligado/Desligado vira dropdown e o
 * resto fica fixo, sem inventar opções.
 */
export const graphicsCustomOptions: Record<string, Record<string, string[] | null>> = {
  cemu: {
    Resolução: ["Nativa · 720p", "1080p", "1440p"],
    "Filtro de escala": ["Bilinear", "Bicúbico"],
  },
  azahar: {
    "Resolução interna": ["1× · 240p", "2× · 480p", "3× · 720p", "4× · 960p"],
    "Suavização da tela": onOffOptions,
    "Filtro de textura": null,
  },
  dolphin: {
    "Resolução interna": ["1× · 528p", "2× · 720p", "3× · 1080p", "4× · 1440p"],
    "Anti-aliasing (MSAA)": ["Desligado", "2×", "4×"],
    "Filtro anisotrópico": ["Desligado", "2×", "4×", "16×"],
    "Cor real (24 bits)": onOffOptions,
    "Sem borrão de cópia": onOffOptions,
    "Proporção da tela": null,
    "Hack de widescreen": null,
  },
  duckstation: {
    "Resolução interna": ["1× · 240p", "2× · 480p", "3× · 720p", "5× · 1200p", "6× · 1440p"],
    "Anti-aliasing (MSAA)": ["Desligado", "2×", "4×"],
    "Cor real (24 bits)": onOffOptions,
    "Suavização de croma": onOffOptions,
    "Geometria sem tremor (PGXP)": onOffOptions,
    "Correção de textura (PGXP)": onOffOptions,
    "Descarte de polígonos (PGXP)": onOffOptions,
    "Filtro de textura": null,
    "Proporção da tela": null,
  },
  pcsx2: {
    "Resolução interna": ["1× · 448p", "2× · 896p", "3× · 1344p", "4× · 1792p"],
    "Filtro anisotrópico": ["Desligado", "4×", "8×", "16×"],
    "Patches de widescreen": onOffOptions,
    "Nitidez (AMD CAS)": onOffOptions,
    "Filtro de textura": null,
    "Filtragem trilinear": null,
    "Proporção da tela": null,
    FXAA: null,
    "Shader de TV": null,
  },
  ppsspp: {
    "Resolução interna": ["1× · 272p", "2× · 544p", "3× · 816p", "4× · 1088p", "6× · 1632p"],
    "Filtro anisotrópico": ["Desligado", "4×", "8×", "16×"],
    "Texturas de alta resolução": onOffOptions,
    "Filtro de textura": null,
    "Pós-processamento": null,
  },
  retroarch: {
    "Nintendo 64": ["240p", "480p", "960p", "1440p"],
    "Dreamcast e Naomi": ["480p", "960p", "1440p", "1920p"],
    "Nintendo DS": ["1×", "2×", "3×", "4×", "5×"],
    "Filtro anisotrópico (Dreamcast)": ["Desligado", "4×", "8×", "16×"],
    "3DO em alta resolução": onOffOptions,
    "Suavização nos jogos 3D": onOffOptions,
    "Pixel inteiro nos 2D": null,
  },
  rpcs3: {
    Resolução: ["100% · 720p", "125% · 900p", "150% · 1080p", "200% · 1440p"],
    "Filtro anisotrópico": ["Desligado", "4×", "8×", "16×"],
    "Escala de saída": ["Bilinear", "AMD FSR"],
  },
  eden: {
    Resolução: ["1× · 720p", "1,25× · 900p", "1,5× · 1080p"],
    "Anti-aliasing": ["Desligado", "FXAA", "SMAA"],
    "Filtro anisotrópico": ["Padrão", "4×", "8×", "16×"],
    "Filtro de escala": ["Bilinear", "Nítido"],
  },
  ryujinx: {
    Resolução: ["1× · 720p", "2× · 1440p"],
    "Anti-aliasing": ["Desligado", "SMAA baixo", "SMAA alto"],
    "Filtro anisotrópico": ["Automático", "4×", "16×"],
    "Filtro de escala": ["Bilinear", "Área"],
  },
  sudachi: {
    Resolução: ["1× · 720p", "1,5× · 1080p", "2× · 1440p"],
    "Anti-aliasing": ["Desligado", "FXAA", "SMAA"],
    "Filtro anisotrópico": ["Padrão", "4×", "8×", "16×"],
    "Filtro de escala": null,
  },
  xemu: {
    "Resolução interna": ["1× · 480p", "2× · 960p", "3× · 1440p", "4× · 1920p"],
    "Proporção da tela": null,
  },
  xenia: {
    Resolução: ["720p", "1440p"],
  },
};

export type GraphicsLevel = "baixo" | "medio" | "alto" | "ultra";

/**
 * Valores de cada nível de Gráficos (Baixo/Médio/Alto/Ultra) por emulador,
 * inspecionados no Arena em 2026-12-21. Azahar corresponde ao Citra do Arena.
 * Itens fora da tabela mantêm o valor-base de `settings` (que é o Baixo);
 * itens fixos (sem dropdown no Personalizado) nunca mudam de nível.
 */
export const graphicsPresetValues: Record<
  string,
  Partial<Record<GraphicsLevel, Record<string, string>>>
> = {
  cemu: {
    baixo: { Resolução: "Nativa · 720p", "Filtro de escala": "Bicúbico" },
    medio: { Resolução: "1080p", "Filtro de escala": "Bicúbico" },
    alto: { Resolução: "1080p", "Filtro de escala": "Bicúbico" },
    ultra: { Resolução: "1440p", "Filtro de escala": "Bicúbico" },
  },
  azahar: {
    baixo: { "Resolução interna": "1× · 240p", "Suavização da tela": "Ligado" },
    medio: { "Resolução interna": "2× · 480p", "Suavização da tela": "Ligado" },
    alto: { "Resolução interna": "3× · 720p", "Suavização da tela": "Ligado" },
    ultra: { "Resolução interna": "4× · 960p", "Suavização da tela": "Ligado" },
  },
  dolphin: {
    baixo: {
      "Resolução interna": "1× · 528p",
      "Anti-aliasing (MSAA)": "Desligado",
      "Filtro anisotrópico": "2×",
      "Cor real (24 bits)": "Ligado",
      "Sem borrão de cópia": "Ligado",
    },
    medio: {
      "Resolução interna": "2× · 720p",
      "Anti-aliasing (MSAA)": "Desligado",
      "Filtro anisotrópico": "4×",
      "Cor real (24 bits)": "Ligado",
      "Sem borrão de cópia": "Ligado",
    },
    alto: {
      "Resolução interna": "3× · 1080p",
      "Anti-aliasing (MSAA)": "2×",
      "Filtro anisotrópico": "16×",
      "Cor real (24 bits)": "Ligado",
      "Sem borrão de cópia": "Ligado",
    },
    ultra: {
      "Resolução interna": "4× · 1440p",
      "Anti-aliasing (MSAA)": "4×",
      "Filtro anisotrópico": "16×",
      "Cor real (24 bits)": "Ligado",
      "Sem borrão de cópia": "Ligado",
    },
  },
  duckstation: {
    baixo: {
      "Resolução interna": "2× · 480p",
      "Anti-aliasing (MSAA)": "Desligado",
      "Cor real (24 bits)": "Ligado",
      "Suavização de croma": "Ligado",
      "Geometria sem tremor (PGXP)": "Ligado",
      "Correção de textura (PGXP)": "Ligado",
      "Descarte de polígonos (PGXP)": "Ligado",
    },
    medio: {
      "Resolução interna": "3× · 720p",
      "Anti-aliasing (MSAA)": "Desligado",
      "Cor real (24 bits)": "Ligado",
      "Suavização de croma": "Ligado",
      "Geometria sem tremor (PGXP)": "Ligado",
      "Correção de textura (PGXP)": "Ligado",
      "Descarte de polígonos (PGXP)": "Ligado",
    },
    alto: {
      "Resolução interna": "5× · 1200p",
      "Anti-aliasing (MSAA)": "2×",
      "Cor real (24 bits)": "Ligado",
      "Suavização de croma": "Ligado",
      "Geometria sem tremor (PGXP)": "Ligado",
      "Correção de textura (PGXP)": "Ligado",
      "Descarte de polígonos (PGXP)": "Ligado",
    },
    ultra: {
      "Resolução interna": "6× · 1440p",
      "Anti-aliasing (MSAA)": "4×",
      "Cor real (24 bits)": "Ligado",
      "Suavização de croma": "Ligado",
      "Geometria sem tremor (PGXP)": "Ligado",
      "Correção de textura (PGXP)": "Ligado",
      "Descarte de polígonos (PGXP)": "Ligado",
    },
  },
  pcsx2: {
    baixo: {
      "Resolução interna": "1× · 448p",
      "Filtro anisotrópico": "4×",
      "Patches de widescreen": "Ligado",
      "Nitidez (AMD CAS)": "Desligado",
    },
    medio: {
      "Resolução interna": "2× · 896p",
      "Filtro anisotrópico": "8×",
      "Patches de widescreen": "Ligado",
      "Nitidez (AMD CAS)": "Desligado",
    },
    alto: {
      "Resolução interna": "3× · 1344p",
      "Filtro anisotrópico": "16×",
      "Patches de widescreen": "Ligado",
      "Nitidez (AMD CAS)": "Desligado",
    },
    ultra: {
      "Resolução interna": "4× · 1792p",
      "Filtro anisotrópico": "16×",
      "Patches de widescreen": "Ligado",
      "Nitidez (AMD CAS)": "Ligado",
    },
  },
  ppsspp: {
    baixo: {
      "Resolução interna": "2× · 544p",
      "Filtro anisotrópico": "4×",
      "Texturas de alta resolução": "Desligado",
    },
    medio: {
      "Resolução interna": "3× · 816p",
      "Filtro anisotrópico": "8×",
      "Texturas de alta resolução": "Ligado",
    },
    alto: {
      "Resolução interna": "4× · 1088p",
      "Filtro anisotrópico": "16×",
      "Texturas de alta resolução": "Ligado",
    },
    ultra: {
      "Resolução interna": "6× · 1632p",
      "Filtro anisotrópico": "16×",
      "Texturas de alta resolução": "Ligado",
    },
  },
  retroarch: {
    baixo: {
      "Nintendo 64": "480p",
      "Dreamcast e Naomi": "480p",
      "Nintendo DS": "2×",
      "Filtro anisotrópico (Dreamcast)": "4×",
      "3DO em alta resolução": "Desligado",
      "Suavização nos jogos 3D": "Ligado",
    },
    medio: {
      "Nintendo 64": "960p",
      "Dreamcast e Naomi": "960p",
      "Nintendo DS": "3×",
      "Filtro anisotrópico (Dreamcast)": "8×",
      "3DO em alta resolução": "Ligado",
      "Suavização nos jogos 3D": "Ligado",
    },
    alto: {
      "Nintendo 64": "1440p",
      "Dreamcast e Naomi": "1440p",
      "Nintendo DS": "4×",
      "Filtro anisotrópico (Dreamcast)": "16×",
      "3DO em alta resolução": "Ligado",
      "Suavização nos jogos 3D": "Ligado",
    },
    ultra: {
      "Nintendo 64": "1440p",
      "Dreamcast e Naomi": "1920p",
      "Nintendo DS": "5×",
      "Filtro anisotrópico (Dreamcast)": "16×",
      "3DO em alta resolução": "Ligado",
      "Suavização nos jogos 3D": "Ligado",
    },
  },
  rpcs3: {
    baixo: { Resolução: "100% · 720p", "Filtro anisotrópico": "4×", "Escala de saída": "Bilinear" },
    medio: { Resolução: "125% · 900p", "Filtro anisotrópico": "8×", "Escala de saída": "AMD FSR" },
    alto: { Resolução: "150% · 1080p", "Filtro anisotrópico": "16×", "Escala de saída": "AMD FSR" },
    ultra: { Resolução: "200% · 1440p", "Filtro anisotrópico": "16×", "Escala de saída": "AMD FSR" },
  },
  eden: {
    baixo: {
      Resolução: "1× · 720p",
      "Anti-aliasing": "Desligado",
      "Filtro anisotrópico": "4×",
      "Filtro de escala": "Bilinear",
    },
    medio: {
      Resolução: "1,25× · 900p",
      "Anti-aliasing": "FXAA",
      "Filtro anisotrópico": "8×",
      "Filtro de escala": "Nítido",
    },
    alto: {
      Resolução: "1,5× · 1080p",
      "Anti-aliasing": "SMAA",
      "Filtro anisotrópico": "16×",
      "Filtro de escala": "Nítido",
    },
    ultra: {
      Resolução: "1,5× · 1080p",
      "Anti-aliasing": "SMAA",
      "Filtro anisotrópico": "16×",
      "Filtro de escala": "Nítido",
    },
  },
  ryujinx: {
    baixo: {
      Resolução: "1× · 720p",
      "Anti-aliasing": "Desligado",
      "Filtro anisotrópico": "4×",
      "Filtro de escala": "Bilinear",
    },
    medio: {
      Resolução: "1× · 720p",
      "Anti-aliasing": "SMAA baixo",
      "Filtro anisotrópico": "16×",
      "Filtro de escala": "Área",
    },
    alto: {
      Resolução: "2× · 1440p",
      "Anti-aliasing": "SMAA baixo",
      "Filtro anisotrópico": "16×",
      "Filtro de escala": "Área",
    },
    ultra: {
      Resolução: "2× · 1440p",
      "Anti-aliasing": "SMAA alto",
      "Filtro anisotrópico": "16×",
      "Filtro de escala": "Área",
    },
  },
  sudachi: {
    baixo: {
      Resolução: "1× · 720p",
      "Anti-aliasing": "Desligado",
      "Filtro anisotrópico": "4×",
    },
    medio: {
      Resolução: "1,5× · 1080p",
      "Anti-aliasing": "FXAA",
      "Filtro anisotrópico": "8×",
    },
    alto: {
      Resolução: "1,5× · 1080p",
      "Anti-aliasing": "SMAA",
      "Filtro anisotrópico": "16×",
    },
    ultra: {
      Resolução: "2× · 1440p",
      "Anti-aliasing": "SMAA",
      "Filtro anisotrópico": "16×",
    },
  },
  xemu: {
    baixo: { "Resolução interna": "1× · 480p" },
    medio: { "Resolução interna": "2× · 960p" },
    alto: { "Resolução interna": "3× · 1440p" },
    ultra: { "Resolução interna": "4× · 1920p" },
  },
  xenia: {
    baixo: { Resolução: "720p" },
    medio: { Resolução: "720p" },
    alto: { Resolução: "1440p" },
    ultra: { Resolução: "1440p" },
  },
};

/** Opções do dropdown de um item no Personalizado; null = item fixo, sem dropdown. */
export function customGraphicsOptions(
  emulator: Emulator,
  setting: EmulatorSetting,
): string[] | null {
  const table = graphicsCustomOptions[emulator.id];
  if (table && setting.label in table) return table[setting.label] ?? null;
  if (setting.value === "Ligado" || setting.value === "Desligado") return ["Ligado", "Desligado"];
  return null;
}

/** Valor de um item num nível (Baixo/Médio/Alto/Ultra); sem tabela, o valor-base. */
export function graphicsPresetValue(
  emulator: Emulator,
  level: string,
  setting: EmulatorSetting,
): string {
  const value =
    graphicsPresetValues[emulator.id]?.[level as GraphicsLevel]?.[setting.label];
  return value ?? setting.value;
}

/**
 * Valor do Personalizado já validado contra as opções do item: um valor salvo
 * antigo que não existe mais nas opções cai pro valor do nível de referência
 * (Alto por padrão) ou pro valor-base, nunca exibe uma opção errada.
 */
export function validatedCustomValue(
  emulator: Emulator,
  setting: EmulatorSetting,
  stored: string | undefined,
  fallbackLevel = "alto",
): string {
  const options = customGraphicsOptions(emulator, setting);
  if (!options) return setting.value;
  if (stored !== undefined && options.includes(stored)) return stored;
  const fallback = graphicsPresetValue(emulator, fallbackLevel, setting);
  if (options.includes(fallback)) return fallback;
  if (options.includes(setting.value)) return setting.value;
  return options[0]!;
}

/**
 * Limpa os valores salvos do Personalizado: descarta itens que não existem
 * mais neste emulador e troca valores fora das opções pelo valor do Alto/base.
 */
export function sanitizeCustomGraphics(
  emulator: Emulator,
  stored: Record<string, string>,
  fallbackLevel = "alto",
): Record<string, string> {
  if (!emulator.settings) return {};
  const clean: Record<string, string> = {};
  for (const setting of emulator.settings) {
    if (setting.label in stored) {
      clean[setting.label] = validatedCustomValue(
        emulator,
        setting,
        stored[setting.label],
        fallbackLevel,
      );
    }
  }
  return clean;
}

/**
 * Valores iniciais do Personalizado ao entrar nele: cópia exata do nível que
 * estava ativo, item a item, validada contra as opções de cada dropdown.
 */
export function customGraphicsFromLevel(
  emulator: Emulator,
  level: string,
): Record<string, string> {
  if (!emulator.settings) return {};
  return Object.fromEntries(
    emulator.settings.map((s) => [
      s.label,
      validatedCustomValue(emulator, s, graphicsPresetValue(emulator, level, s), level),
    ]),
  );
}

/**
 * Escolha extra do painel Gráficos (Filtro de TV do RetroArch, Renderizador
 * do Ryujinx), independente do nível Baixo–Personalizado: valor salvo fora
 * das opções cai pra primeira opção, que é o padrão (TV de tubo / Vulkan).
 */
export function validatedEmulatorChoice(emulator: Emulator, stored: unknown): string {
  const options = emulator.choice?.options ?? [];
  if (typeof stored === "string" && options.includes(stored)) return stored;
  return options[0] ?? "";
}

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
