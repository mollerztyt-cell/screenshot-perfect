// Catálogo Casio Loopy importado de libretro-thumbnails (10 jogos).
import { mkCatalog } from "./catalog-shared";
const rows: [string, string][] = [
["Anime Land", "https://raw.githubusercontent.com/libretro-thumbnails/Casio_-_Loopy/master/Named_Boxarts/Anime%20Land%20%28Japan%29.png"],
["Dream Change - Kogane-chan no Fashion Party", "https://raw.githubusercontent.com/libretro-thumbnails/Casio_-_Loopy/master/Named_Boxarts/Dream%20Change%20-%20Kogane-chan%20no%20Fashion%20Party%20%28Japan%29.png"],
["HARIHARI Seal Paradise", "https://raw.githubusercontent.com/libretro-thumbnails/Casio_-_Loopy/master/Named_Boxarts/HARIHARI%20Seal%20Paradise%20%28Japan%29.png"],
["Little Romance", "https://raw.githubusercontent.com/libretro-thumbnails/Casio_-_Loopy/master/Named_Boxarts/Little%20Romance%20%28Japan%29.png"],
["Loopy Town no Oheya ga Hoshii!", "https://raw.githubusercontent.com/libretro-thumbnails/Casio_-_Loopy/master/Named_Boxarts/Loopy%20Town%20no%20Oheya%20ga%20Hoshii%21%20%28Japan%29.png"],
["Lupiton no Wonder Palette", "https://raw.githubusercontent.com/libretro-thumbnails/Casio_-_Loopy/master/Named_Boxarts/Lupiton%20no%20Wonder%20Palette%20%28Japan%29.png"],
["Magical Shop", "https://raw.githubusercontent.com/libretro-thumbnails/Casio_-_Loopy/master/Named_Boxarts/Magical%20Shop%20%28Japan%29.png"],
["Nigaoe Artist", "https://raw.githubusercontent.com/libretro-thumbnails/Casio_-_Loopy/master/Named_Boxarts/Nigaoe%20Artist%20%28Japan%29.png"],
["Pasocom Collection", "https://raw.githubusercontent.com/libretro-thumbnails/Casio_-_Loopy/master/Named_Boxarts/Pasocom%20Collection%20%28Japan%29.png"],
["Wanwan Aijou Monogatari", "https://raw.githubusercontent.com/libretro-thumbnails/Casio_-_Loopy/master/Named_Boxarts/Wanwan%20Aijou%20Monogatari%20%28Japan%29.png"],
];
export const catalog = mkCatalog(rows, "Casio Loopy", "retro16", false);
