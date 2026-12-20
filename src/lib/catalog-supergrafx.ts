// Catálogo SuperGrafx importado de libretro-thumbnails (5 jogos).
import { mkCatalog } from "./catalog-shared";
const rows: [string, string][] = [
["1941 - Counter Attack", "https://raw.githubusercontent.com/libretro-thumbnails/NEC_-_PC_Engine_SuperGrafx/master/Named_Boxarts/1941%20-%20Counter%20Attack%20%28Japan%29.png"],
["Aldynes - The Misson Code for Rage Crisis", "https://raw.githubusercontent.com/libretro-thumbnails/NEC_-_PC_Engine_SuperGrafx/master/Named_Boxarts/Aldynes%20-%20The%20Misson%20Code%20for%20Rage%20Crisis%20%28Japan%29%20%28En%29.png"],
["Battle Ace", "https://raw.githubusercontent.com/libretro-thumbnails/NEC_-_PC_Engine_SuperGrafx/master/Named_Boxarts/Battle%20Ace%20%28Japan%29%20%28En%29.png"],
["Daimakaimura", "https://raw.githubusercontent.com/libretro-thumbnails/NEC_-_PC_Engine_SuperGrafx/master/Named_Boxarts/Daimakaimura%20%28Japan%29%20%28En%29.png"],
["Madou King Granzort", "https://raw.githubusercontent.com/libretro-thumbnails/NEC_-_PC_Engine_SuperGrafx/master/Named_Boxarts/Madou%20King%20Granzort%20%28Japan%29%20%28En%29.png"],
];
export const catalog = mkCatalog(rows, "SuperGrafx", "retro16", false);
