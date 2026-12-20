// Catálogo NeoGeo Pocket importado de libretro-thumbnails (9 jogos).
import { mkCatalog } from "./catalog-shared";
const rows: [string, string][] = [
["King of Fighters R-1 - Pocket Fighting Series", "https://raw.githubusercontent.com/libretro-thumbnails/SNK_-_Neo_Geo_Pocket/master/Named_Boxarts/King%20of%20Fighters%20R-1%20-%20Pocket%20Fighting%20Series%20%28Japan%2C%20Europe%29%20%28En%2CJa%29.png"],
["Samurai Shodown! - Pocket Fighting Series", "https://raw.githubusercontent.com/libretro-thumbnails/SNK_-_Neo_Geo_Pocket/master/Named_Boxarts/Samurai%20Shodown%21%20-%20Pocket%20Fighting%20Series%20%28Japan%2C%20Europe%29%20%28En%2CJa%29.png"],
["Baseball Stars - Pocket Sports Series", "https://raw.githubusercontent.com/libretro-thumbnails/SNK_-_Neo_Geo_Pocket/master/Named_Boxarts/Baseball%20Stars%20-%20Pocket%20Sports%20Series%20%28Japan%2C%20Europe%29%20%28En%2CJa%29.png"],
["Melon-chan no Seichou Nikki", "https://raw.githubusercontent.com/libretro-thumbnails/SNK_-_Neo_Geo_Pocket/master/Named_Boxarts/Melon-chan%20no%20Seichou%20Nikki%20%28Japan%29.png"],
["Neo Cherry Master - Real Casino Series", "https://raw.githubusercontent.com/libretro-thumbnails/SNK_-_Neo_Geo_Pocket/master/Named_Boxarts/Neo%20Cherry%20Master%20-%20Real%20Casino%20Series%20%28Japan%29%20%28En%2CJa%29.png"],
["Neo Geo Cup '98", "https://raw.githubusercontent.com/libretro-thumbnails/SNK_-_Neo_Geo_Pocket/master/Named_Boxarts/Neo%20Geo%20Cup%20%2798%20%28Japan%2C%20Europe%29%20%28En%2CJa%29.png"],
["Pocket Tennis - Pocket Sports Series", "https://raw.githubusercontent.com/libretro-thumbnails/SNK_-_Neo_Geo_Pocket/master/Named_Boxarts/Pocket%20Tennis%20-%20Pocket%20Sports%20Series%20%28Japan%2C%20Europe%29%20%28En%2CJa%29.png"],
["Renketsu Puzzle Tsunagete Pon!", "https://raw.githubusercontent.com/libretro-thumbnails/SNK_-_Neo_Geo_Pocket/master/Named_Boxarts/Renketsu%20Puzzle%20Tsunagete%20Pon%21%20%28Japan%29.png"],
["Shougi no Tatsujin", "https://raw.githubusercontent.com/libretro-thumbnails/SNK_-_Neo_Geo_Pocket/master/Named_Boxarts/Shougi%20no%20Tatsujin%20%28Japan%29.png"],
];
export const catalog = mkCatalog(rows, "NeoGeo Pocket", "retro8", false);
