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
    id: "citra",
    name: "Citra",
    size: "61,5 MB",
    heroColor: "#372b03",
    logo: { width: 230, height: 84 },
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
];

export const graphicsPresets = [
  { id: "baixo", label: "Baixo", description: "Pra PC mais simples ou notebook. Leve e estável." },
  { id: "medio", label: "Médio", description: "Equilíbrio entre visual e desempenho." },
  { id: "alto", label: "Alto", description: "Pra placas dedicadas. Visual nítido." },
  { id: "ultra", label: "Ultra", description: "O máximo. Exige uma GPU forte." },
];
