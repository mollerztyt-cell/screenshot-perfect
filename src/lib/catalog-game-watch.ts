// Catálogo Game & Watch importado de libretro-thumbnails (13 jogos).
import { mkCatalog } from "./catalog-shared";
const rows: [string, string][] = [
["Donkey Kong", "https://raw.githubusercontent.com/libretro-thumbnails/Handheld_Electronic_Game/master/Named_Boxarts/Donkey%20Kong%20%28Nintendo%2C%20Multi%20Screen%29.png"],
["Donkey Kong Circus", "https://raw.githubusercontent.com/libretro-thumbnails/Handheld_Electronic_Game/master/Named_Boxarts/Donkey%20Kong%20Circus%20%28Nintendo%2C%20Panorama%20Screen%29.png"],
["Donkey Kong II", "https://raw.githubusercontent.com/libretro-thumbnails/Handheld_Electronic_Game/master/Named_Boxarts/Donkey%20Kong%20II%20%28Nintendo%2C%20Multi%20Screen%29.png"],
["Donkey Kong Jr.", "https://raw.githubusercontent.com/libretro-thumbnails/Handheld_Electronic_Game/master/Named_Boxarts/Donkey%20Kong%20Jr.%20%28Nintendo%2C%20Panorama%20Screen%29.png"],
["Mario Bros.", "https://raw.githubusercontent.com/libretro-thumbnails/Handheld_Electronic_Game/master/Named_Boxarts/Mario%20Bros.%20%28Nintendo%2C%20Multi%20Screen%29.png"],
["Mario's Bombs Away", "https://raw.githubusercontent.com/libretro-thumbnails/Handheld_Electronic_Game/master/Named_Boxarts/Mario%27s%20Bombs%20Away%20%28Nintendo%2C%20Panorama%20Screen%29.png"],
["Egg", "https://raw.githubusercontent.com/libretro-thumbnails/Handheld_Electronic_Game/master/Named_Boxarts/Egg%20%28Nintendo%2C%20Wide%20Screen%29.png"],
["Lifeboat", "https://raw.githubusercontent.com/libretro-thumbnails/Handheld_Electronic_Game/master/Named_Boxarts/Lifeboat%20%28Nintendo%2C%20Multi%20Screen%29.png"],
["Mickey Mouse", "https://raw.githubusercontent.com/libretro-thumbnails/Handheld_Electronic_Game/master/Named_Boxarts/Mickey%20Mouse%20%28Nintendo%2C%20Panorama%20Screen%29.png"],
["Parachute", "https://raw.githubusercontent.com/libretro-thumbnails/Handheld_Electronic_Game/master/Named_Boxarts/Parachute%20%28Nintendo%2C%20Wide%20Screen%29.png"],
["Snoopy", "https://raw.githubusercontent.com/libretro-thumbnails/Handheld_Electronic_Game/master/Named_Boxarts/Snoopy%20%28Nintendo%2C%20Panorama%20Screen%29.png"],
["Snoopy Tennis", "https://raw.githubusercontent.com/libretro-thumbnails/Handheld_Electronic_Game/master/Named_Boxarts/Snoopy%20Tennis%20%28Nintendo%2C%20Wide%20Screen%29.png"],
["Turtle Bridge", "https://raw.githubusercontent.com/libretro-thumbnails/Handheld_Electronic_Game/master/Named_Boxarts/Turtle%20Bridge%20%28Nintendo%2C%20Wide%20Screen%29.png"],
];
export const catalog = mkCatalog(rows, "Game & Watch", "retro8", false);
