import { featuredCovers } from "./featured-covers";
import { getAdminContent, refreshAdminContent } from "./admin-content";

export const currentUser = {
  name: "gbzin",
  tag: "8466",
  initial: "G",
  online: 288,
};

export type Game = {
  id: string;
  title: string;
  cover: string;
  platform: string;
  badge: "Grátis" | "Stars Pack";
  description?: string; downloadUrl?: string; url?: string; showTitle?: boolean; cropTop?: number; wideArt?: string; weight?: "leve" | "medio" | "pesado"; sizeGb?: number; spec?: { cpu: string; gpu: string; ram: string };
};


// Bibliotecas já montadas, por nome do console na grade.
// Catálogos grandes são carregados sob demanda (chunk separado por console).

// Arte larga (background_image RAWG) por console, em chunk preguiçoso
// junto do catálogo: fundo do Big Picture em alta resolução sem pesar
// o bundle inicial. Chave = título normalizado; valor sem o prefixo.
function wideArtKey(title: string): string {
  return title.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/['’]/g, "").replace(/[^a-z0-9]+/g, " ").trim().replace(/\s+/g, " ");
}
function withWideArt(games: Promise<Game[]>, art: Promise<{ wideArt: Record<string, string> }>): Promise<Game[]> {
  // Biblioteca abre assim que o catálogo chega; arte larga anexa depois
  // nos mesmos objetos (Big Picture lê quando focar).
  return games.then((list) => {
    art.then(({ wideArt }) => {
      for (const g of list) {
        if (g.wideArt) continue;
        const path = wideArt[wideArtKey(g.title)];
        if (path) g.wideArt = `https://media.rawg.io/media/${path}`;
      }
    }).catch(() => {});
    return list;
  });
}

export type ConsoleLibraryDef = { title: string; notice?: boolean; rawg?: boolean; load: () => Promise<Game[]> };
export const consoleLibraries: Record<string, ConsoleLibraryDef> = {
  "SWITCH 2": { title: "Nintendo Switch 2", notice: true, load: () => withWideArt(import("./catalog-switch-2").then((m) => m.switch2Games), import("./wide-art/switch-2")) },
  SWITCH: { title: "Nintendo Switch", rawg: true, load: () => withWideArt(import("./catalog-switch-library").then((m) => m.switchGames), import("./wide-art/switch")) },
  "PS5": { title: "PlayStation 5", rawg: true, load: () => withWideArt(import("./catalog-ps5").then((m) => m.catalog), import("./wide-art/ps5")) },
  "XBOX SERIES": { title: "Xbox Series", rawg: true, load: () => withWideArt(import("./catalog-xbox-series").then((m) => m.catalog), import("./wide-art/xbox-series")) },
  "PS4": { title: "PlayStation 4", rawg: true, load: () => withWideArt(import("./catalog-ps4").then((m) => m.catalog), import("./wide-art/ps4")) },
  "XBOX ONE": { title: "Xbox One", rawg: true, load: () => withWideArt(import("./catalog-xbox-one").then((m) => m.catalog), import("./wide-art/xbox-one")) },
  "PS3": { title: "PlayStation 3", rawg: true, load: () => withWideArt(import("./catalog-ps3").then((m) => m.catalog), import("./wide-art/ps3")) },
  "XBOX 360": { title: "Xbox 360", rawg: true, load: () => withWideArt(import("./catalog-xbox-360").then((m) => m.catalog), import("./wide-art/xbox-360")) },
  "PS2": { title: "PlayStation 2", rawg: true, load: () => withWideArt(import("./catalog-ps2").then((m) => m.catalog), import("./wide-art/ps2")) },
  "PlayStation": { title: "PlayStation", rawg: true, load: () => withWideArt(import("./catalog-playstation").then((m) => m.catalog), import("./wide-art/playstation")) },
  "PSP": { title: "PSP", rawg: true, load: () => withWideArt(import("./catalog-psp").then((m) => m.catalog), import("./wide-art/psp")) },
  "Wii U": { title: "Wii U", rawg: true, load: () => withWideArt(import("./catalog-wii-u").then((m) => m.catalog), import("./wide-art/wii-u")) },
  "SUPER NINTENDO": { title: "Super Nintendo", rawg: true, load: () => import("./catalog-super-nintendo").then((m) => m.catalog) },
  "NES": { title: "NES", rawg: true, load: () => import("./catalog-nes").then((m) => m.catalog) },
  "GAMECUBE": { title: "GameCube", rawg: true, load: () => withWideArt(import("./catalog-gamecube").then((m) => m.catalog), import("./wide-art/gamecube")) },
  "NINTENDO 64": { title: "Nintendo 64", rawg: true, load: () => import("./catalog-nintendo-64").then((m) => m.catalog) },
  "3DS": { title: "Nintendo 3DS", rawg: true, load: () => import("./catalog-3ds").then((m) => m.catalog) },
  "NINTENDO DS": { title: "Nintendo DS", rawg: true, load: () => import("./catalog-nintendo-ds").then((m) => m.catalog) },
  "GAME BOY ADVANCE": { title: "Game Boy Advance", rawg: true, load: () => import("./catalog-game-boy-advance").then((m) => m.catalog) },
  "GAME BOY": { title: "Game Boy", rawg: true, load: () => import("./catalog-game-boy").then((m) => m.catalog) },
  "GAME BOY COLOR": { title: "Game Boy Color", rawg: true, load: () => import("./catalog-game-boy-color").then((m) => m.catalog) },
  "ATARI 2600": { title: "Atari 2600", rawg: true, load: () => import("./catalog-atari-2600").then((m) => m.catalog) },
  "ATARI 5200": { title: "Atari 5200", rawg: true, load: () => import("./catalog-atari-5200").then((m) => m.catalog) },
  "ATARI 7800": { title: "Atari 7800", rawg: true, load: () => import("./catalog-atari-7800").then((m) => m.catalog) },
  "AMIGA": { title: "Amiga", rawg: true, load: () => import("./catalog-amiga").then((m) => m.catalog) },
  "XBOX": { title: "Xbox", rawg: true, load: () => import("./catalog-xbox").then((m) => m.catalog) },
  "Wii": { title: "Wii", rawg: true, load: () => import("./catalog-wii").then((m) => m.catalog) },
  "LYNX": { title: "Atari Lynx", rawg: true, load: () => import("./catalog-lynx").then((m) => m.catalog) },
  "Dreamcast": { title: "Dreamcast", rawg: false, load: () => import("./catalog-dreamcast").then((m) => m.catalog) },
  "SEGA SATURN": { title: "Sega Saturn", rawg: false, load: () => import("./catalog-sega-saturn").then((m) => m.catalog) },
  "MEGA DRIVE": { title: "Mega Drive", rawg: false, load: () => import("./catalog-mega-drive").then((m) => m.catalog) },
  "Master System": { title: "Master System", rawg: false, load: () => import("./catalog-master-system").then((m) => m.catalog) },
  "GAME GEAR": { title: "Game Gear", rawg: false, load: () => import("./catalog-game-gear").then((m) => m.catalog) },
  "MEGA-CD": { title: "Mega-CD", rawg: false, load: () => import("./catalog-mega-cd").then((m) => m.catalog) },
  "32X": { title: "Sega 32X", rawg: false, load: () => import("./catalog-32x").then((m) => m.catalog) },
  "SG-1000": { title: "SG-1000", rawg: false, load: () => import("./catalog-sg-1000").then((m) => m.catalog) },
  "MAME": { title: "MAME", rawg: false, load: () => import("./catalog-mame").then((m) => m.catalog) },
  "FINALBURN NEO": { title: "FinalBurn Neo", rawg: false, load: () => import("./catalog-finalburn-neo").then((m) => m.catalog) },
  "NEO GEO": { title: "Neo Geo", rawg: false, load: () => import("./catalog-neo-geo").then((m) => m.catalog) },
  "NEO·GEO CD": { title: "Neo Geo CD", rawg: false, load: () => import("./catalog-neogeo-cd").then((m) => m.catalog) },
  "NEOGEO POCKET": { title: "NeoGeo Pocket", rawg: false, load: () => import("./catalog-neogeo-pocket").then((m) => m.catalog) },
  "POCKET COLOR": { title: "NeoGeo Pocket Color", rawg: false, load: () => import("./catalog-pocket-color").then((m) => m.catalog) },
  "PC Engine": { title: "PC Engine", rawg: false, load: () => import("./catalog-pc-engine").then((m) => m.catalog) },
  "PC Engine CD": { title: "PC Engine CD", rawg: false, load: () => import("./catalog-pc-engine-cd").then((m) => m.catalog) },
  "SUPERGRAFX": { title: "SuperGrafx", rawg: false, load: () => import("./catalog-supergrafx").then((m) => m.catalog) },
  "WonderSwan Color": { title: "WonderSwan Color", rawg: false, load: () => import("./catalog-wonderswan-color").then((m) => m.catalog) },
  "WonderSwan": { title: "WonderSwan", rawg: false, load: () => import("./catalog-wonderswan").then((m) => m.catalog) },
  "JAGUAR": { title: "Atari Jaguar", rawg: false, load: () => import("./catalog-jaguar").then((m) => m.catalog) },
  "JAGUAR CD": { title: "Atari Jaguar CD", rawg: false, load: () => import("./catalog-jaguar-cd").then((m) => m.catalog) },
  "VIRTUAL BOY": { title: "Virtual Boy", rawg: false, load: () => import("./catalog-virtual-boy").then((m) => m.catalog) },
  "DISK SYSTEM": { title: "Famicom Disk System", rawg: false, load: () => import("./catalog-disk-system").then((m) => m.catalog) },
  "GAME & WATCH": { title: "Game & Watch", rawg: false, load: () => import("./catalog-game-watch").then((m) => m.catalog) },
  "64DD": { title: "Nintendo 64DD", rawg: false, load: () => import("./catalog-64dd").then((m) => m.catalog) },
  "Satellaview": { title: "Satellaview", rawg: false, load: () => import("./catalog-satellaview").then((m) => m.catalog) },
  "SUFAMI TURBO": { title: "Sufami Turbo", rawg: false, load: () => import("./catalog-sufami-turbo").then((m) => m.catalog) },
  "Pokémon mini": { title: "Pokémon mini", rawg: false, load: () => import("./catalog-pokemon-mini").then((m) => m.catalog) },
  "SEGA PICO": { title: "Sega Pico", rawg: false, load: () => import("./catalog-sega-pico").then((m) => m.catalog) },
  "PHILIPS CD-i": { title: "Philips CD-i", rawg: false, load: () => import("./catalog-philips-cd-i").then((m) => m.catalog) },
  "3DO": { title: "3DO", rawg: false, load: () => import("./catalog-3do").then((m) => m.catalog) },
  "COLECOVISION": { title: "ColecoVision", rawg: false, load: () => import("./catalog-colecovision").then((m) => m.catalog) },
  "ODYSSEY²": { title: "Odyssey²", rawg: false, load: () => import("./catalog-odyssey2").then((m) => m.catalog) },
  "VECTREX": { title: "Vectrex", rawg: false, load: () => import("./catalog-vectrex").then((m) => m.catalog) },
  "CHANNEL F": { title: "Channel F", rawg: false, load: () => import("./catalog-channel-f").then((m) => m.catalog) },
  "astrocade": { title: "Astrocade", rawg: false, load: () => import("./catalog-astrocade").then((m) => m.catalog) },
  "ARCADIA-2001": { title: "Arcadia 2001", rawg: false, load: () => import("./catalog-arcadia-2001").then((m) => m.catalog) },
  "Super Cassette Vision": { title: "Super Cassette Vision", rawg: false, load: () => import("./catalog-super-cassette-vision").then((m) => m.catalog) },
  "CASIO LOOPY": { title: "Casio Loopy", rawg: false, load: () => import("./catalog-casio-loopy").then((m) => m.catalog) },
  "CASIO PV-1000": { title: "Casio PV-1000", rawg: false, load: () => import("./catalog-casio-pv-1000").then((m) => m.catalog) },
  "SUPER A'CAN": { title: "Super A'Can", rawg: false, load: () => import("./catalog-super-a-can").then((m) => m.catalog) },
  "CREATIVISION": { title: "CreatiVision", rawg: false, load: () => import("./catalog-creativision").then((m) => m.catalog) },
  "V.SMILE": { title: "V.Smile", rawg: false, load: () => import("./catalog-v-smile").then((m) => m.catalog) },
  "GP32": { title: "GP32", rawg: false, load: () => import("./catalog-gp32").then((m) => m.catalog) },
  "game.com": { title: "game.com", rawg: false, load: () => import("./catalog-game-com").then((m) => m.catalog) },
  "SUPERVISION": { title: "Supervision", rawg: false, load: () => import("./catalog-supervision").then((m) => m.catalog) },
  "GAME MASTER": { title: "Game Master", rawg: false, load: () => import("./catalog-game-master").then((m) => m.catalog) },
  "ADVENTURE VISION": { title: "Adventure Vision", rawg: false, load: () => import("./catalog-adventure-vision").then((m) => m.catalog) },
  "CDTV": { title: "Commodore CDTV", rawg: false, load: () => import("./catalog-cdtv").then((m) => m.catalog) },
  "ATOMISWAVE": { title: "Atomiswave", rawg: false, load: () => import("./catalog-atomiswave").then((m) => m.catalog) },
  "NAOMI 2": { title: "NAOMI 2", rawg: false, load: () => import("./catalog-naomi-2").then((m) => m.catalog) },
  "CPS I": { title: "CPS I", rawg: false, load: () => import("./catalog-cps-i").then((m) => m.catalog) },
  "CPS II": { title: "CPS II", rawg: false, load: () => import("./catalog-cps-ii").then((m) => m.catalog) },
  "CPS III": { title: "CPS III", rawg: false, load: () => import("./catalog-cps-iii").then((m) => m.catalog) },
  "LIGHT GUN": { title: "Light Gun", rawg: false, load: () => import("./catalog-light-gun").then((m) => m.catalog) },
  "INTELLIVISION": { title: "Intellivision", rawg: false, load: () => import("./catalog-intellivision").then((m) => m.catalog) },
};

// Regras do painel admin: jogo que entra aparece no começo da
// biblioteca; jogo que sai some dela (pelo nome, sem acento/caixa).
for (const [consoleKey, def] of Object.entries(consoleLibraries)) {
  const loadFactory = def.load;
  def.load = async () => {
    const [games] = await Promise.all([loadFactory(), refreshAdminContent()]);
    const rules = getAdminContent().catalogOverrides.filter(
      (rule) => rule.active && rule.consoleKey === consoleKey,
    );
    if (!rules.length) return games;
    const norm = (value: string) =>
      value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
    const hidden = new Set(rules.filter((r) => r.action === "hide").map((r) => norm(r.title)));
    const added: Game[] = rules
      .filter((r) => r.action === "add")
      .map((r) => ({
        id: `admin-${r.id}`,
        title: r.title,
        cover: r.coverUrl,
        platform: def.title,
        badge: r.badge,
        ...(r.downloadUrl ? { downloadUrl: r.downloadUrl } : {}),
      }));
    return [...added, ...games.filter((game) => !hidden.has(norm(game.title)))];
  };
}

export const newArrivals: Game[] = [
  {
    id: "ff-resonance",
    title: "FINAL FANTASY RESONANCE",
    cover: featuredCovers["final-fantasy-resonance"]!,
    platform: "Nintendo Switch 2",
    badge: "Stars Pack",
  },
  {
    id: "aot3",
    title: "Attack on Titan 3",
    cover: featuredCovers["attack-on-titan-3"]!,
    platform: "Nintendo Switch 2",
    badge: "Grátis",
  },
  {
    id: "asteroids",
    title: "No Asteroids",
    cover: "/images/covers/real-no-asteroids.png",
    platform: "PlayStation 5",
    badge: "Grátis",
  },
  {
    id: "lawn",
    title: "One More Lawn",
    cover: "/images/covers/real-one-more-lawn.png",
    platform: "PlayStation 5",
    badge: "Grátis",
  },
  {
    id: "heir",
    title: "Heir of the Dog",
    cover: "/images/covers/real-heir-of-the-dog.png",
    platform: "PlayStation 5",
    badge: "Grátis",
  },
  {
    id: "trees",
    title: "Trees Hate You",
    cover: "/images/covers/real-trees-hate-you.png",
    platform: "PlayStation 5",
    badge: "Grátis",
  },
  {
    id: "journey",
    title: "The Journey Home",
    cover: "/images/covers/real-journey-home.png",
    platform: "PlayStation 5",
    badge: "Grátis",
  },
  {
    id: "playrooms",
    title: "Playrooms",
    cover: "/images/covers/real-playrooms.png",
    platform: "PlayStation 5",
    badge: "Grátis",
  },
];

export type ConsoleLogo = {
  name: string;
  color: string;
  style?: "italic" | "wide" | "serif" | "tight" | "outline";
};

export const consoles: ConsoleLogo[] = [
  { name: "SWITCH 2", color: "#e60012", style: "wide" },
  { name: "SWITCH", color: "#e60012", style: "wide" },
  { name: "PS5", color: "#ffffff", style: "wide" },
  { name: "XBOX SERIES", color: "#3dbb3d", style: "tight" },
  { name: "PS4", color: "#ffffff", style: "wide" },
  { name: "XBOX ONE", color: "#3dbb3d", style: "tight" },
  { name: "PS3", color: "#ffffff", style: "wide" },
  { name: "XBOX 360", color: "#7cc142", style: "tight" },
  { name: "PS2", color: "#2f6fe0", style: "wide" },
  { name: "PlayStation", color: "#ffffff" },
  { name: "PSP", color: "#d4d4d4", style: "wide" },
  { name: "Wii U", color: "#a1a1aa", style: "tight" },
  { name: "SUPER NINTENDO", color: "#e4002b", style: "italic" },
  { name: "NES", color: "#e4002b", style: "outline" },
  { name: "GAMECUBE", color: "#c7c7d1", style: "wide" },
  { name: "NINTENDO 64", color: "#2c8ad4", style: "tight" },
  { name: "Dreamcast", color: "#ff5a1f" },
  { name: "SEGA SATURN", color: "#7aa3ff", style: "wide" },
  { name: "3DS", color: "#e60012", style: "tight" },
  { name: "NINTENDO DS", color: "#ffffff", style: "wide" },
  { name: "GAME BOY ADVANCE", color: "#3b5bff", style: "italic" },
  { name: "GAME BOY", color: "#3b82f6", style: "italic" },
  { name: "GAME BOY COLOR", color: "#ff3ea5", style: "italic" },
  { name: "MEGA DRIVE", color: "#ffffff", style: "outline" },
  { name: "Master System", color: "#e30613", style: "serif" },
  { name: "GAME GEAR", color: "#ffffff", style: "italic" },
  { name: "MEGA-CD", color: "#ffffff", style: "wide" },
  { name: "32X", color: "#ffffff", style: "wide" },
  { name: "SG-1000", color: "#e30613", style: "wide" },
  { name: "MAME", color: "#2f6fe0", style: "italic" },
  { name: "FINALBURN NEO", color: "#e30613", style: "italic" },
  { name: "CPS I", color: "#f5c518", style: "wide" },
  { name: "CPS II", color: "#f5c518", style: "wide" },
  { name: "CPS III", color: "#f5c518", style: "wide" },
  { name: "NEO GEO", color: "#f5c518", style: "italic" },
  { name: "NEO·GEO CD", color: "#ffffff", style: "serif" },
  { name: "NEOGEO POCKET", color: "#ffffff" },
  { name: "POCKET COLOR", color: "#e30613" },
  { name: "ATOMISWAVE", color: "#ffffff", style: "italic" },
  { name: "LIGHT GUN", color: "#f97316", style: "italic" },
  { name: "ATARI 2600", color: "#e30613", style: "tight" },
  { name: "ATARI 5200", color: "#1e90ff", style: "tight" },
  { name: "ATARI 7800", color: "#e30613", style: "tight" },
  { name: "JAGUAR", color: "#e30613", style: "italic" },
  { name: "DISK SYSTEM", color: "#f5c518", style: "wide" },
  { name: "VIRTUAL BOY", color: "#c8102e", style: "tight" },
  { name: "GAME & WATCH", color: "#ffffff", style: "outline" },
  { name: "PC Engine", color: "#e30613", style: "italic" },
  { name: "PC Engine CD", color: "#e30613", style: "italic" },
  { name: "SUPERGRAFX", color: "#2f6fe0", style: "wide" },
  { name: "NAOMI 2", color: "#ffffff", style: "wide" },
  { name: "WonderSwan Color", color: "#e30613", style: "italic" },
  { name: "3DO", color: "#ffffff", style: "serif" },
  { name: "COLECOVISION", color: "#ff6fa8", style: "tight" },
  { name: "ODYSSEY²", color: "#ffb000", style: "italic" },
  { name: "VECTREX", color: "#3b82f6", style: "outline" },
  { name: "SUFAMI TURBO", color: "#2f3bff", style: "italic" },
  { name: "PHILIPS CD-i", color: "#ffffff", style: "outline" },
  { name: "AMIGA", color: "#ffffff", style: "italic" },
  { name: "XBOX", color: "#7cc142", style: "wide" },
  { name: "Wii", color: "#a1a1aa", style: "tight" },
  { name: "LYNX", color: "#f5c518", style: "wide" },
  { name: "WonderSwan", color: "#ffffff", style: "italic" },
  { name: "INTELLIVISION", color: "#ffffff", style: "tight" },
  { name: "Pokémon mini", color: "#ffffff" },
  { name: "SEGA PICO", color: "#3b5bff", style: "tight" },
  { name: "64DD", color: "#ffffff", style: "tight" },
  { name: "Satellaview", color: "#d4d4d4", style: "outline" },
  { name: "JAGUAR CD", color: "#e30613", style: "italic" },
  { name: "CDTV", color: "#e30613", style: "tight" },
  { name: "CHANNEL F", color: "#f5c518", style: "tight" },
  { name: "astrocade", color: "#f5c518" },
  { name: "ARCADIA-2001", color: "#ffffff", style: "tight" },
  { name: "Super Cassette Vision", color: "#ff3b1f", style: "italic" },
  { name: "CASIO LOOPY", color: "#7ab8ff", style: "italic" },
  { name: "CASIO PV-1000", color: "#f5c518", style: "tight" },
  { name: "SUPER A'CAN", color: "#e30613", style: "italic" },
  { name: "CREATIVISION", color: "#d4a64a", style: "wide" },
  { name: "V.SMILE", color: "#3b82f6", style: "italic" },
  { name: "GP32", color: "#7ab8ff", style: "italic" },
  { name: "game.com", color: "#d4d4d4", style: "tight" },
  { name: "SUPERVISION", color: "#ffffff", style: "tight" },
  { name: "GAME MASTER", color: "#ff3b1f", style: "wide" },
  { name: "ADVENTURE VISION", color: "#ff3b1f", style: "italic" },
];

export const stores = [
  { id: "steam", name: "Steam", initial: "S", bg: "bg-[#1b6fb8]" },
  { id: "epic", name: "Epic Games", initial: "E", bg: "bg-[#222226]" },
  { id: "xbox", name: "Xbox", initial: "X", bg: "bg-[#1f9d3a]" },
  { id: "ea", name: "EA App", initial: "EA", bg: "bg-[#e0303f]" },
  { id: "battle", name: "Battle.net", initial: "B", bg: "bg-[#1a8ae6]" },
  { id: "ubisoft", name: "Ubisoft Connect", initial: "U", bg: "bg-[#1f4fe0]" },
];

type Room = {
  id: string;
  host: string;
  tag: string;
  game: string;
  cover: string;
  players: number;
  max: number;
  private: boolean;
};

// Sem simulação: nenhuma sala de exemplo. Salas reais vêm do servidor;
// a sua, ao abrir, entra na lista na hora.
export const rooms: Room[] = [];

export const tiers = [
  { roman: "", name: "Jogador", reward: "R$ 12,50 + 5%", sales: 0, note: null },
  { roman: "I", name: "Estreante", reward: "R$ 25 + 10%", sales: 0, note: "na aprovação" },
  { roman: "II", name: "Criador", reward: "R$ 27 + 11%", sales: 50, note: "50 vendas" },
  { roman: "III", name: "Destaque", reward: "R$ 30 + 12%", sales: 200, note: "200 vendas" },
  { roman: "IV", name: "Embaixador", reward: "R$ 34 + 13%", sales: 500, note: "500 vendas" },
  { roman: "V", name: "Lenda", reward: "R$ 38 + 14%", sales: 1000, note: "1.000 vendas" },
  { roman: "VI", name: "GOAT", reward: "R$ 45 + 20%", sales: 2500, note: "2.500 vendas" },
];

export const tierRates = [12.5, 25, 27, 30, 34, 38, 45];
