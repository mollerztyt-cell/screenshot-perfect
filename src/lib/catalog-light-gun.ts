// Catálogo Light Gun importado de libretro-thumbnails (20 jogos).
import { mkCatalog } from "./catalog-shared";
const rows: [string, string][] = [
["Beast Busters", "https://raw.githubusercontent.com/libretro-thumbnails/MAME/master/Named_Boxarts/Beast%20Busters%20%28World%20%5BQ%5D%29.png"],
["Cheyenne", "https://raw.githubusercontent.com/libretro-thumbnails/MAME/master/Named_Boxarts/Cheyenne%20%28version%201.0%29.png"],
["Chiller", "https://raw.githubusercontent.com/libretro-thumbnails/MAME/master/Named_Boxarts/Chiller%20%28version%203.0%29.png"],
["Crisis Zone", "https://raw.githubusercontent.com/libretro-thumbnails/MAME/master/Named_Boxarts/Crisis%20Zone%20%28World%2C%20CSZO4%20Ver.%20B%29.png"],
["Crossbow", "https://raw.githubusercontent.com/libretro-thumbnails/MAME/master/Named_Boxarts/Crossbow%20%28version%202.0%29.png"],
["Gunblade NY", "https://raw.githubusercontent.com/libretro-thumbnails/MAME/master/Named_Boxarts/Gunblade%20NY%20%28Revision%20A%29.png"],
["Jurassic Park", "https://raw.githubusercontent.com/libretro-thumbnails/MAME/master/Named_Boxarts/Jurassic%20Park%20%28World%29.png"],
["Lethal Enforcers", "https://raw.githubusercontent.com/libretro-thumbnails/MAME/master/Named_Boxarts/Lethal%20Enforcers%20%28ver%20UAE%29.png"],
["Mechanized Attack", "https://raw.githubusercontent.com/libretro-thumbnails/MAME/master/Named_Boxarts/Mechanized%20Attack%20%28World%29.png"],
["Operation Thunderbolt", "https://raw.githubusercontent.com/libretro-thumbnails/MAME/master/Named_Boxarts/Operation%20Thunderbolt%20%28World%29.png"],
["Operation Wolf", "https://raw.githubusercontent.com/libretro-thumbnails/MAME/master/Named_Boxarts/Operation%20Wolf%20%28World%2C%20rev%202%2C%20set%201%29.png"],
["Point Blank", "https://raw.githubusercontent.com/libretro-thumbnails/MAME/master/Named_Boxarts/Point%20Blank%20%28World%2C%20GN2%20Rev%20B%29.png"],
["Rail Chase", "https://raw.githubusercontent.com/libretro-thumbnails/MAME/master/Named_Boxarts/Rail%20Chase%20%28World%29.png"],
["Revolution X", "https://raw.githubusercontent.com/libretro-thumbnails/MAME/master/Named_Boxarts/Revolution%20X%20%28Rev.%201.0%206-16-94%29.png"],
["Steel Gunner", "https://raw.githubusercontent.com/libretro-thumbnails/MAME/master/Named_Boxarts/Steel%20Gunner%20%28Japan%29.png"],
["Terminator 2 - Judgment Day", "https://raw.githubusercontent.com/libretro-thumbnails/MAME/master/Named_Boxarts/Terminator%202%20-%20Judgment%20Day%20%28rev%20LA1%2011-01-91%29.png"],
["The House of the Dead", "https://raw.githubusercontent.com/libretro-thumbnails/MAME/master/Named_Boxarts/The%20House%20of%20the%20Dead%20%28Revision%20A%29.png"],
["Time Crisis", "https://raw.githubusercontent.com/libretro-thumbnails/MAME/master/Named_Boxarts/Time%20Crisis%20%28Rev.%20TS2%20Ver.A%29.png"],
["Virtua Cop", "https://raw.githubusercontent.com/libretro-thumbnails/MAME/master/Named_Boxarts/Virtua%20Cop%20%28Revision%20B%29.png"],
["Virtua Cop 2", "https://raw.githubusercontent.com/libretro-thumbnails/MAME/master/Named_Boxarts/Virtua%20Cop%202.png"],
];
export const catalog = mkCatalog(rows, "Light Gun", "arcade", false);
