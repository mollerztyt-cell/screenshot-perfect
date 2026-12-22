import { switch2ExtraCovers } from "./switch2-extra-covers";
import { switch2Covers } from "./switch2-covers";
import { switchCovers } from "./switch-covers";
import { switchCatalog } from "./catalog-switch";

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
  showTitle?: boolean; cropTop?: number; weight?: "leve" | "medio" | "pesado"; sizeGb?: number; spec?: { cpu: string; gpu: string; ram: string };
};

// Catálogo visual do Nintendo Switch 2 (sem download nesta versão).
export const switch2Games: Game[] = [
  { id: "aot3", title: "Attack on Titan 3", cover: switch2Covers["attack-on-titan-3"], platform: "Nintendo Switch 2", badge: "Stars Pack" },
  { id: "dk-bananza", title: "Donkey Kong Bananza", cover: switch2Covers["donkey-kong-bananza"], platform: "Nintendo Switch 2", badge: "Stars Pack" },
  { id: "shrek-2-remastered", title: "Shrek 2 Remastered", cover: switch2Covers["shrek-2-remastered"], platform: "Nintendo Switch 2", badge: "Stars Pack" },
  { id: "ff-resonance", title: "FINAL FANTASY RESONANCE", cover: switch2Covers["final-fantasy-resonance"], platform: "Nintendo Switch 2", badge: "Stars Pack" },
  { id: "mario-kart-world", title: "Mario Kart World", cover: switch2Covers["mario-kart-world"], platform: "Nintendo Switch 2", badge: "Stars Pack" },
  { id: "mario-tennis-fever", title: "Mario Tennis Fever", cover: switch2Covers["mario-tennis-fever"], platform: "Nintendo Switch 2", badge: "Stars Pack" },
  { id: "pokemon-legends-z-a", title: "Pokémon Legends Z-A", cover: switch2Covers["pokemon-legends-z-a"], platform: "Nintendo Switch 2", badge: "Grátis" },
  { id: "pokemon-pokopia", title: "Pokémon Pokopia", cover: switch2Covers["pokemon-pokopia"], platform: "Nintendo Switch 2", badge: "Stars Pack" },
  { id: "star-fox", title: "Star Fox", cover: switch2Covers["star-fox"], platform: "Nintendo Switch 2", badge: "Stars Pack" },
  { id: "zelda-ocarina", title: "The Legend of Zelda: Ocarina of Time", cover: switch2Covers["zelda-ocarina-of-time"], platform: "Nintendo Switch 2", badge: "Stars Pack" },
  { id: "metroid-prime-4-beyond", title: "Metroid Prime 4: Beyond", cover: switch2ExtraCovers["metroid-prime-4-beyond"], platform: "Nintendo Switch 2", badge: "Stars Pack", weight: "pesado", sizeGb: 46.8, spec: {"cpu": "Intel Core i7-13700F (16 núcleos)", "gpu": "AMD Radeon RX 7700 XT (12 GB)", "ram": "32 GB DDR5"} },
  { id: "kirby-air-riders", title: "Kirby Air Riders", cover: switch2ExtraCovers["kirby-air-riders"], platform: "Nintendo Switch 2", badge: "Stars Pack", weight: "pesado", sizeGb: 23.6, spec: {"cpu": "Intel Core i5-13600K (14 núcleos)", "gpu": "NVIDIA GeForce RTX 4060 Ti (8 GB)", "ram": "32 GB DDR5"} },
  { id: "hyrule-warriors-age-of-imprisonment", title: "Hyrule Warriors: Age of Imprisonment", cover: switch2ExtraCovers["hyrule-warriors-age-of-imprisonment"], platform: "Nintendo Switch 2", badge: "Stars Pack", weight: "pesado", sizeGb: 10.4, spec: {"cpu": "AMD Ryzen 7 7800X3D (8 núcleos)", "gpu": "AMD Radeon RX 7800 XT (16 GB)", "ram": "16 GB DDR5"} },
  { id: "super-mario-party-jamboree-switch-2", title: "Super Mario Party Jamboree — Switch 2 Edition", cover: switch2ExtraCovers["super-mario-party-jamboree-switch-2"], platform: "Nintendo Switch 2", badge: "Stars Pack", weight: "pesado", sizeGb: 12.0, spec: {"cpu": "Intel Core i7-12700 (12 núcleos)", "gpu": "AMD Radeon RX 7800 XT (16 GB)", "ram": "32 GB DDR4"} },
  { id: "the-legend-of-zelda-breath-of-the-wild-switch-2", title: "The Legend of Zelda: Breath of the Wild — Switch 2 Edition", cover: switch2ExtraCovers["the-legend-of-zelda-breath-of-the-wild-switch-2"], platform: "Nintendo Switch 2", badge: "Stars Pack", weight: "pesado", sizeGb: 17.2, spec: {"cpu": "AMD Ryzen 9 7900 (12 núcleos)", "gpu": "NVIDIA GeForce RTX 4060 Ti (8 GB)", "ram": "32 GB DDR5"} },
  { id: "the-legend-of-zelda-tears-of-the-kingdom-switch-2", title: "The Legend of Zelda: Tears of the Kingdom — Switch 2 Edition", cover: switch2ExtraCovers["the-legend-of-zelda-tears-of-the-kingdom-switch-2"], platform: "Nintendo Switch 2", badge: "Stars Pack", weight: "pesado", sizeGb: 46.4, spec: {"cpu": "Intel Core i7-13700F (16 núcleos)", "gpu": "NVIDIA GeForce RTX 3080 (10 GB)", "ram": "32 GB DDR4"} },
  { id: "animal-crossing-new-horizons-switch-2", title: "Animal Crossing: New Horizons — Switch 2 Edition", cover: switch2ExtraCovers["animal-crossing-new-horizons-switch-2"], platform: "Nintendo Switch 2", badge: "Stars Pack", weight: "pesado", sizeGb: 34.8, spec: {"cpu": "AMD Ryzen 9 7900 (12 núcleos)", "gpu": "NVIDIA GeForce RTX 3080 (10 GB)", "ram": "32 GB DDR5"} },
  { id: "super-mario-bros-wonder-switch-2", title: "Super Mario Bros. Wonder — Switch 2 Edition", cover: switch2ExtraCovers["super-mario-bros-wonder-switch-2"], platform: "Nintendo Switch 2", badge: "Stars Pack", weight: "pesado", sizeGb: 35.6, spec: {"cpu": "AMD Ryzen 7 7700 (8 núcleos)", "gpu": "NVIDIA GeForce RTX 4060 Ti (8 GB)", "ram": "32 GB DDR5"} },
  { id: "fire-emblem-fortunes-weave", title: "Fire Emblem: Fortune's Weave", cover: switch2ExtraCovers["fire-emblem-fortunes-weave"], platform: "Nintendo Switch 2", badge: "Stars Pack", weight: "pesado", sizeGb: 15.2, spec: {"cpu": "Intel Core i5-13600K (14 núcleos)", "gpu": "NVIDIA GeForce RTX 4070 (12 GB)", "ram": "32 GB DDR5"} },
  { id: "splatoon-raiders", title: "Splatoon Raiders", cover: switch2ExtraCovers["splatoon-raiders"], platform: "Nintendo Switch 2", badge: "Stars Pack", weight: "pesado", sizeGb: 21.6, spec: {"cpu": "Intel Core i7-12700 (12 núcleos)", "gpu": "NVIDIA GeForce RTX 4060 Ti (8 GB)", "ram": "32 GB DDR5"} },
  { id: "bravely-default-flying-fairy-hd-remaster", title: "Bravely Default: Flying Fairy HD Remaster", cover: switch2ExtraCovers["bravely-default-flying-fairy-hd-remaster"], platform: "Nintendo Switch 2", badge: "Stars Pack", weight: "pesado", sizeGb: 43.2, spec: {"cpu": "Intel Core i7-12700 (12 núcleos)", "gpu": "NVIDIA GeForce RTX 3080 (10 GB)", "ram": "32 GB DDR5"} },
  { id: "xenoblade-chronicles-x-definitive-edition-switch-2", title: "Xenoblade Chronicles X — Switch 2 Edition", cover: switch2ExtraCovers["xenoblade-chronicles-x-definitive-edition-switch-2"], platform: "Nintendo Switch 2", badge: "Stars Pack", weight: "pesado", sizeGb: 44.8, spec: {"cpu": "Intel Core i7-13700F (16 núcleos)", "gpu": "AMD Radeon RX 6800 XT (16 GB)", "ram": "32 GB DDR5"} },
  { id: "kirby-and-the-forgotten-land-switch-2", title: "Kirby and the Forgotten Land — Switch 2 Edition", cover: switch2ExtraCovers["kirby-and-the-forgotten-land-switch-2"], platform: "Nintendo Switch 2", badge: "Stars Pack", weight: "pesado", sizeGb: 14.0, spec: {"cpu": "Intel Core i7-13700F (16 núcleos)", "gpu": "AMD Radeon RX 6800 XT (16 GB)", "ram": "32 GB DDR5"} },
  { id: "drag-x-drive", title: "Drag x Drive", cover: switch2ExtraCovers["drag-x-drive"], platform: "Nintendo Switch 2", badge: "Stars Pack", weight: "pesado", sizeGb: 29.2, spec: {"cpu": "AMD Ryzen 7 7800X3D (8 núcleos)", "gpu": "NVIDIA GeForce RTX 4070 (12 GB)", "ram": "32 GB DDR5"} },
  { id: "welcome-tour-nintendo-switch-2", title: "Nintendo Switch 2 Welcome Tour", cover: switch2ExtraCovers["welcome-tour-nintendo-switch-2"], platform: "Nintendo Switch 2", badge: "Stars Pack", weight: "pesado", sizeGb: 25.2, spec: {"cpu": "AMD Ryzen 7 7700 (8 núcleos)", "gpu": "AMD Radeon RX 6800 XT (16 GB)", "ram": "16 GB DDR5"} },
  { id: "fast-fusion", title: "Fast Fusion", cover: switch2ExtraCovers["fast-fusion"], platform: "Nintendo Switch 2", badge: "Stars Pack", weight: "pesado", sizeGb: 26.4, spec: {"cpu": "AMD Ryzen 7 7800X3D (8 núcleos)", "gpu": "AMD Radeon RX 6800 XT (16 GB)", "ram": "16 GB DDR5"} },
  { id: "daemon-x-machina-titanic-scion", title: "Daemon X Machina: Titanic Scion", cover: switch2ExtraCovers["daemon-x-machina-titanic-scion"], platform: "Nintendo Switch 2", badge: "Stars Pack", weight: "pesado", sizeGb: 40.4, spec: {"cpu": "Intel Core i5-13600K (14 núcleos)", "gpu": "AMD Radeon RX 6800 XT (16 GB)", "ram": "32 GB DDR4"} },
  { id: "rune-factory-guardians-of-azuma", title: "Rune Factory: Guardians of Azuma", cover: switch2ExtraCovers["rune-factory-guardians-of-azuma"], platform: "Nintendo Switch 2", badge: "Stars Pack", weight: "pesado", sizeGb: 29.6, spec: {"cpu": "AMD Ryzen 9 7900 (12 núcleos)", "gpu": "NVIDIA GeForce RTX 4060 Ti (8 GB)", "ram": "16 GB DDR5"} },
];

// Catálogo visual do Nintendo Switch (primeira leva, sem download nesta versão).
const switchCurated: Game[] = [
  { id: "super-smash-bros-ultimate", title: "Super Smash Bros Ultimate", cover: switchCovers["super-smash-bros-ultimate"], platform: "Nintendo Switch", badge: "Stars Pack" },
  { id: "super-mario-party-jamboree", title: "Super Mario Party Jamboree", cover: switchCovers["super-mario-party-jamboree"], platform: "Nintendo Switch", badge: "Stars Pack" },
  { id: "super-mario-galaxy", title: "Super Mario Galaxy", cover: switchCovers["super-mario-galaxy"], platform: "Nintendo Switch", badge: "Stars Pack" },
  { id: "super-mario-galaxy-2", title: "Super Mario Galaxy 2", cover: switchCovers["super-mario-galaxy-2"], platform: "Nintendo Switch", badge: "Stars Pack" },
  { id: "mario-rabbids-sparks-of-hope", title: "Mario + Rabbids Sparks of Hope", cover: switchCovers["mario-rabbids-sparks-of-hope"], platform: "Nintendo Switch", badge: "Stars Pack" },
  { id: "super-mario-bros-wonder", title: "Super Mario Bros Wonder", cover: switchCovers["super-mario-bros-wonder"], platform: "Nintendo Switch", badge: "Stars Pack" },
  { id: "new-super-mario-bros-u-deluxe", title: "New Super Mario Bros U Deluxe", cover: switchCovers["new-super-mario-bros-u-deluxe"], platform: "Nintendo Switch", badge: "Stars Pack" },
  { id: "super-mario-odyssey", title: "Super Mario Odyssey", cover: switchCovers["super-mario-odyssey"], platform: "Nintendo Switch", badge: "Stars Pack" },
  { id: "mario-golf-super-rush", title: "Mario Golf Super Rush", cover: switchCovers["mario-golf-super-rush"], platform: "Nintendo Switch", badge: "Stars Pack" },
  { id: "mario-party-superstars", title: "Mario Party Superstars", cover: switchCovers["mario-party-superstars"], platform: "Nintendo Switch", badge: "Stars Pack" },
  { id: "super-mario-maker-2", title: "Super Mario Maker 2", cover: switchCovers["super-mario-maker-2"], platform: "Nintendo Switch", badge: "Stars Pack" },
  { id: "super-mario-party", title: "Super Mario Party", cover: switchCovers["super-mario-party"], platform: "Nintendo Switch", badge: "Stars Pack" },
  { id: "mario-tennis-aces", title: "Mario Tennis Aces", cover: switchCovers["mario-tennis-aces"], platform: "Nintendo Switch", badge: "Stars Pack" },
  { id: "mario-vs-donkey-kong", title: "Mario vs. Donkey Kong", cover: switchCovers["mario-vs-donkey-kong"], platform: "Nintendo Switch", badge: "Stars Pack" },
  { id: "mario-rabbids-kingdom-battle", title: "Mario + Rabbids Kingdom Battle", cover: switchCovers["mario-rabbids-kingdom-battle"], platform: "Nintendo Switch", badge: "Stars Pack" },
  { id: "super-mario-3d-all-stars", title: "Super Mario 3D All-Stars", cover: switchCovers["super-mario-3d-all-stars"], platform: "Nintendo Switch", badge: "Stars Pack" },
  { id: "super-mario-3d-world-bowser-s-fury", title: "Super Mario 3D World + Bowser's Fury", cover: switchCovers["super-mario-3d-world-bowser-s-fury"], platform: "Nintendo Switch", badge: "Stars Pack" },
  { id: "paper-mario-the-thousand-year-door", title: "Paper Mario: The Thousand-Year Door", cover: switchCovers["paper-mario-the-thousand-year-door"], platform: "Nintendo Switch", badge: "Stars Pack" },
  { id: "paper-mario-the-origami-king", title: "Paper Mario: The Origami King", cover: switchCovers["paper-mario-the-origami-king"], platform: "Nintendo Switch", badge: "Stars Pack" },
  { id: "super-mario-rpg", title: "Super Mario RPG", cover: switchCovers["super-mario-rpg"], platform: "Nintendo Switch", badge: "Stars Pack" },
  { id: "mario-and-luigi-brothership", title: "Mario & Luigi: Brothership", cover: switchCovers["mario-and-luigi-brothership"], platform: "Nintendo Switch", badge: "Stars Pack" },
  { id: "hyrule-warriors-definitive-edition", title: "Hyrule Warriors: Definitive Edition", cover: switchCovers["hyrule-warriors-definitive-edition"], platform: "Nintendo Switch", badge: "Stars Pack" },
  { id: "hyrule-warriors-age-of-calamity", title: "Hyrule Warriors: Age of Calamity", cover: switchCovers["hyrule-warriors-age-of-calamity"], platform: "Nintendo Switch", badge: "Stars Pack" },
  { id: "the-legend-of-zelda-echoes-of-wisdom", title: "The Legend of Zelda: Echoes of Wisdom", cover: switchCovers["the-legend-of-zelda-echoes-of-wisdom"], platform: "Nintendo Switch", badge: "Stars Pack" },
];

export const switchGames: Game[] = [...switchCurated, ...switchCatalog];

// Bibliotecas já montadas, por nome do console na grade.
// Catálogos grandes são carregados sob demanda (chunk separado por console).
export type ConsoleLibraryDef = { title: string; notice?: boolean; rawg?: boolean; load: () => Promise<Game[]> };
export const consoleLibraries: Record<string, ConsoleLibraryDef> = {
  "SWITCH 2": { title: "Nintendo Switch 2", notice: true, load: async () => switch2Games },
  SWITCH: { title: "Nintendo Switch", rawg: true, load: async () => switchGames },
  "PS5": { title: "PlayStation 5", rawg: true, load: () => import("./catalog-ps5").then((m) => m.catalog) },
  "XBOX SERIES": { title: "Xbox Series", rawg: true, load: () => import("./catalog-xbox-series").then((m) => m.catalog) },
  "PS4": { title: "PlayStation 4", rawg: true, load: () => import("./catalog-ps4").then((m) => m.catalog) },
  "XBOX ONE": { title: "Xbox One", rawg: true, load: () => import("./catalog-xbox-one").then((m) => m.catalog) },
  "PS3": { title: "PlayStation 3", rawg: true, load: () => import("./catalog-ps3").then((m) => m.catalog) },
  "XBOX 360": { title: "Xbox 360", rawg: true, load: () => import("./catalog-xbox-360").then((m) => m.catalog) },
  "PS2": { title: "PlayStation 2", rawg: true, load: () => import("./catalog-ps2").then((m) => m.catalog) },
  "PlayStation": { title: "PlayStation", rawg: true, load: () => import("./catalog-playstation").then((m) => m.catalog) },
  "PSP": { title: "PSP", rawg: true, load: () => import("./catalog-psp").then((m) => m.catalog) },
  "Wii U": { title: "Wii U", rawg: true, load: () => import("./catalog-wii-u").then((m) => m.catalog) },
  "SUPER NINTENDO": { title: "Super Nintendo", rawg: true, load: () => import("./catalog-super-nintendo").then((m) => m.catalog) },
  "NES": { title: "NES", rawg: true, load: () => import("./catalog-nes").then((m) => m.catalog) },
  "GAMECUBE": { title: "GameCube", rawg: true, load: () => import("./catalog-gamecube").then((m) => m.catalog) },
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

export const newArrivals: Game[] = [
  {
    id: "ff-resonance",
    title: "FINAL FANTASY RESONANCE",
    cover: "/images/covers/real-final-fantasy-resonance.png",
    platform: "Nintendo Switch 2",
    badge: "Stars Pack",
  },
  {
    id: "aot3",
    title: "Attack on Titan 3",
    cover: "/images/covers/real-attack-on-titan-3.png",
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

export type HeroSlide = {
  title: string;
  subtitle: string;
  /** Sem cta = banner só de vitrine, como a maioria dos do modelo. */
  cta?: string;
  image: string;
  /** Enquadramento da arte (object-position), pra o assunto não ficar atrás do título. */
  position?: string;
  href: "/consoles" | "/celular" | "/big-picture" | "/loja" | "/multiplayer";
  search?: { produto: "comfort" };
};

/**
 * Banners do Início: os mesmos 9 do modelo, na mesma ordem e com os
 * mesmos textos visíveis (conferidos ao vivo em 2026-12-22), com artes
 * largas públicas equivalentes — nenhum arquivo extraído do Arena.
 * Cada arte foi conferida banner a banner contra o modelo aberto no PC
 * e no corte real do hero (conteúdo de 1920px menos a sidebar, altura
 * de 64dvh, como lá): assunto à direita, título à esquerda, sem cabeça
 * ou logo comido pelo corte — o `position` de cada uma é o
 * enquadramento conferido, não o centro padrão do object-cover.
 */
export const heroSlides: HeroSlide[] = [
  {
    title: "Grand Theft Auto VI",
    subtitle: "Em breve no Vyron Launcher!",
    image: "https://rockstarintel.com/wp-content/uploads/2024/01/GTA-VI-Page-v2.png",
    position: "50% center",
    href: "/consoles",
  },
  {
    title: "Phantom Blade Zero",
    subtitle: "Já disponível!",
    image:
      "https://cdn.gadgetpilipinas.net/wp-content/uploads/2026/10/phantom-blade-zero-rtx-spark-key-art.webp",
    position: "center 0%",
    href: "/consoles",
  },
  {
    title: "EA SPORTS FC 27",
    subtitle: "Já disponível no Stars Pack",
    cta: "Jogar agora",
    image:
      "https://drop-assets.ea.com/images/19pEISzDIp6IF142w1mOeY/754ffc1e73f08114adfe1b2edf3d4994/New_Project__10_.png?im=AspectCrop%3D%2816%2C9%29%2CxPosition%3D0.5%2CyPosition%3D0.5",
    position: "center 0%",
    href: "/consoles",
  },
  {
    title: "Onimusha: Way of the Sword",
    subtitle: "Já disponível no catálogo",
    cta: "Conferir",
    image:
      "https://gamingally.net/content/images/2026/09/onimusha--way-of-the-sword-pre-order-rewards-GamingAlly.webp",
    position: "center 12%",
    href: "/consoles",
  },
  {
    title: "The Legend of Zelda: Ocarina of Time",
    subtitle: "Disponível no catálogo",
    image: "https://cdn.mos.cms.futurecdn.net/y6SGjGUiqnmToi4yH3aZTG.jpg",
    position: "center 0%",
    href: "/consoles",
  },
  {
    title: "Call of Duty: Modern Warfare 4",
    subtitle: "A guerra evoluiu. O campo de batalha nunca foi tão perigoso.",
    image:
      "https://gmedia.playstation.com/is/image/SIEPDC/COD-Modern-Warfare-4-beta-hero-desktop-01-en-25aug26?$4000px$",
    position: "50% center",
    href: "/consoles",
  },
  {
    title: "Donkey Kong: Bananza",
    subtitle: "Disponível na expansão Stars Pack",
    image:
      "https://www.gematsu.com/wp-content/uploads/2025/04/Game-Page-Featured_Donkey-Kong-Bananza.jpg",
    position: "center 8%",
    href: "/consoles",
  },
  {
    title: "Gears Of War: E-Day",
    subtitle:
      "Prepare-se para uma batalha brutal e inesquecível, com muita ação, emoção e o início de uma das maiores histórias dos games. Disponível no pacote Stars Pack",
    image: "https://gamepass.es/uploads/noticias/n2312_aa4c6cf48bbc.webp",
    position: "center 18%",
    href: "/consoles",
  },
  {
    title: "Modo Mobile",
    subtitle: "Em Breve",
    image: "/images/mobile-hands-cinematic.webp",
    position: "center 55%",
    href: "/celular",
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

export const rooms: Room[] = [
  {
    id: "sala-nozes",
    host: "Nozes",
    tag: "4666",
    game: "Super Mario Party Jamboree",
    cover: switchCovers["super-mario-party-jamboree"],
    players: 2,
    max: 2,
    private: true,
  },
  {
    id: "sala-gacs",
    host: "Gacs",
    tag: "3124",
    game: "NARUTO X BORUTO Ultimate Ninja STORM CONNECTIONS",
    cover:
      "https://cdn11.bigcommerce.com/s-k0hjo2yyrq/images/stencil/1280x1280/products/3800/18575/NSC_-_Ultimate_Edition_RESIZE__13348.1723193226.jpg?c=1",
    players: 2,
    max: 2,
    private: true,
  },
  {
    id: "sala-rafa",
    host: "Rafa",
    tag: "2048",
    game: "Super Smash Bros. Ultimate",
    cover: switchCovers["super-smash-bros-ultimate"],
    players: 2,
    max: 4,
    private: false,
  },
];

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
