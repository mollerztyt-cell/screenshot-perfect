// Catálogo CPS III importado de libretro-thumbnails (5 jogos).
import { mkCatalog } from "./catalog-shared";
const rows: [string, string][] = [
["Street Fighter III_ New Generation", "https://raw.githubusercontent.com/libretro-thumbnails/FBNeo_-_Arcade_Games/master/Named_Boxarts/Street%20Fighter%20III_%20New%20Generation%20%28USA%20970204%29.png"],
["JoJo's Bizarre Adventure", "https://raw.githubusercontent.com/libretro-thumbnails/FBNeo_-_Arcade_Games/master/Named_Boxarts/JoJo%27s%20Bizarre%20Adventure%20%28Euro%20990913%29.png"],
["JoJo's Venture", "https://raw.githubusercontent.com/libretro-thumbnails/FBNeo_-_Arcade_Games/master/Named_Boxarts/JoJo%27s%20Venture%20%28USA%20981202%29.png"],
["Red Earth", "https://raw.githubusercontent.com/libretro-thumbnails/FBNeo_-_Arcade_Games/master/Named_Boxarts/Red%20Earth%20%28Asia%20961023%2C%20NO%20CD%29.png"],
["Warzard", "https://raw.githubusercontent.com/libretro-thumbnails/FBNeo_-_Arcade_Games/master/Named_Boxarts/Warzard%20%28Japan%20961023%29.png"],
];
export const catalog = mkCatalog(rows, "CPS III", "arcade", false);
