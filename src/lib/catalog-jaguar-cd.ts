// Catálogo Atari Jaguar CD importado de libretro-thumbnails (10 jogos).
import { mkCatalog } from "./catalog-shared";
const rows: [string, string][] = [
["Baldies", "https://raw.githubusercontent.com/libretro-thumbnails/Atari_-_Jaguar_CD/master/Named_Snaps/Baldies%20%28USA%29%20%28Rev%201%29.png"],
["Battle Morph", "https://raw.githubusercontent.com/libretro-thumbnails/Atari_-_Jaguar_CD/master/Named_Snaps/Battle%20Morph%20%28USA%29.png"],
["Blue Lightning", "https://raw.githubusercontent.com/libretro-thumbnails/Atari_-_Jaguar_CD/master/Named_Snaps/Blue%20Lightning%20%28USA%29.png"],
["BrainDead 13", "https://raw.githubusercontent.com/libretro-thumbnails/Atari_-_Jaguar_CD/master/Named_Snaps/BrainDead%2013%20%28USA%29.png"],
["Dragon's Lair", "https://raw.githubusercontent.com/libretro-thumbnails/Atari_-_Jaguar_CD/master/Named_Snaps/Dragon%27s%20Lair%20%28USA%29.png"],
["Highlander - The Last of the MacLeods", "https://raw.githubusercontent.com/libretro-thumbnails/Atari_-_Jaguar_CD/master/Named_Snaps/Highlander%20-%20The%20Last%20of%20the%20MacLeods%20%28USA%29.png"],
["Hover Strike - Unconquered Lands", "https://raw.githubusercontent.com/libretro-thumbnails/Atari_-_Jaguar_CD/master/Named_Snaps/Hover%20Strike%20-%20Unconquered%20Lands%20%28USA%29.png"],
["Myst", "https://raw.githubusercontent.com/libretro-thumbnails/Atari_-_Jaguar_CD/master/Named_Snaps/Myst%20%28USA%29.png"],
["Primal Rage", "https://raw.githubusercontent.com/libretro-thumbnails/Atari_-_Jaguar_CD/master/Named_Snaps/Primal%20Rage%20%28USA%29.png"],
["Space Ace", "https://raw.githubusercontent.com/libretro-thumbnails/Atari_-_Jaguar_CD/master/Named_Snaps/Space%20Ace%20%28USA%29.png"],
];
export const catalog = mkCatalog(rows, "Atari Jaguar CD", "retro16", false);
