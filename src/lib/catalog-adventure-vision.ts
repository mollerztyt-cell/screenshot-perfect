// Catálogo Adventure Vision importado de libretro-thumbnails (4 jogos).
import { mkCatalog } from "./catalog-shared";
const rows: [string, string][] = [
["Defender", "https://raw.githubusercontent.com/libretro-thumbnails/Entex_-_Adventure_Vision/master/Named_Boxarts/Defender%20%28USA%2C%20Europe%29.png"],
["Turtles", "https://raw.githubusercontent.com/libretro-thumbnails/Entex_-_Adventure_Vision/master/Named_Boxarts/Turtles%20%28USA%2C%20Europe%29.png"],
["Space Force", "https://raw.githubusercontent.com/libretro-thumbnails/Entex_-_Adventure_Vision/master/Named_Boxarts/Space%20Force%20%28USA%2C%20Europe%29.png"],
["Super Cobra", "https://raw.githubusercontent.com/libretro-thumbnails/Entex_-_Adventure_Vision/master/Named_Boxarts/Super%20Cobra%20%28USA%2C%20Europe%29.png"],
];
export const catalog = mkCatalog(rows, "Adventure Vision", "retro8", false);
