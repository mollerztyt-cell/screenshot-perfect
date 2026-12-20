// Catálogo NAOMI 2 importado de libretro-thumbnails (10 jogos).
import { mkCatalog } from "./catalog-shared";
const rows: [string, string][] = [
["Virtua Fighter 4", "https://raw.githubusercontent.com/libretro-thumbnails/Sega_-_Naomi_2/master/Named_Boxarts/Virtua%20Fighter%204%20%28World%29.png"],
["Virtua Fighter 4_ Evolution", "https://raw.githubusercontent.com/libretro-thumbnails/Sega_-_Naomi_2/master/Named_Boxarts/Virtua%20Fighter%204_%20Evolution%20%28World%29.png"],
["Beach Spikers", "https://raw.githubusercontent.com/libretro-thumbnails/Sega_-_Naomi_2/master/Named_Boxarts/Beach%20Spikers%20%28GDS-0014%29.png"],
["Club Kart_ European Session", "https://raw.githubusercontent.com/libretro-thumbnails/Sega_-_Naomi_2/master/Named_Boxarts/Club%20Kart_%20European%20Session%20%28Rev%20D%29.png"],
["Initial D Arcade Stage", "https://raw.githubusercontent.com/libretro-thumbnails/Sega_-_Naomi_2/master/Named_Boxarts/Initial%20D%20Arcade%20Stage%20%28Japan%2C%20Rev%20B%29%20%28GDS-0020B%29.png"],
["Initial D Arcade Stage Ver. 3", "https://raw.githubusercontent.com/libretro-thumbnails/Sega_-_Naomi_2/master/Named_Boxarts/Initial%20D%20Arcade%20Stage%20Ver.%203%20%28Export%29%20%28GDS-0033%29.png"],
["Soul Surfer", "https://raw.githubusercontent.com/libretro-thumbnails/Sega_-_Naomi_2/master/Named_Boxarts/Soul%20Surfer%20%28Rev%20A%29.png"],
["The King of Route 66", "https://raw.githubusercontent.com/libretro-thumbnails/Sega_-_Naomi_2/master/Named_Boxarts/The%20King%20of%20Route%2066%20%28Rev%20A%29.png"],
["Virtua Striker 3", "https://raw.githubusercontent.com/libretro-thumbnails/Sega_-_Naomi_2/master/Named_Boxarts/Virtua%20Striker%203%20%28World%2C%20Rev%20B%29.png"],
["Wild Riders", "https://raw.githubusercontent.com/libretro-thumbnails/Sega_-_Naomi_2/master/Named_Boxarts/Wild%20Riders.png"],
];
export const catalog = mkCatalog(rows, "NAOMI 2", "arcade", false);
