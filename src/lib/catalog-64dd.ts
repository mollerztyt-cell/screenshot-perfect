// Catálogo Nintendo 64DD importado de libretro-thumbnails (13 jogos).
import { mkCatalog } from "./catalog-shared";
const rows: [string, string][] = [
["F-Zero X - Expansion Kit", "https://raw.githubusercontent.com/libretro-thumbnails/Nintendo_-_Nintendo_64DD/master/Named_Boxarts/F-Zero%20X%20-%20Expansion%20Kit%20%28USA%29.png"],
["Mario Artist - Communication Kit", "https://raw.githubusercontent.com/libretro-thumbnails/Nintendo_-_Nintendo_64DD/master/Named_Boxarts/Mario%20Artist%20-%20Communication%20Kit%20%28Japan%29.png"],
["Mario Artist - Paint Studio", "https://raw.githubusercontent.com/libretro-thumbnails/Nintendo_-_Nintendo_64DD/master/Named_Boxarts/Mario%20Artist%20-%20Paint%20Studio%20%28Japan%29.png"],
["Mario Artist - Polygon Studio", "https://raw.githubusercontent.com/libretro-thumbnails/Nintendo_-_Nintendo_64DD/master/Named_Boxarts/Mario%20Artist%20-%20Polygon%20Studio%20%28Japan%29.png"],
["Mario Artist - Talent Studio", "https://raw.githubusercontent.com/libretro-thumbnails/Nintendo_-_Nintendo_64DD/master/Named_Boxarts/Mario%20Artist%20-%20Talent%20Studio%20%28Japan%29.png"],
["Doshin the Giant", "https://raw.githubusercontent.com/libretro-thumbnails/Nintendo_-_Nintendo_64DD/master/Named_Boxarts/Doshin%20the%20Giant%20%28Japan%29.png"],
["Doshin the Giant Tinkling Toddler Liberation Front! Assemble", "https://raw.githubusercontent.com/libretro-thumbnails/Nintendo_-_Nintendo_64DD/master/Named_Boxarts/Doshin%20the%20Giant%20Tinkling%20Toddler%20Liberation%20Front%21%20Assemble%20%28Japan%29.png"],
["Japan Pro Golf Tour 64", "https://raw.githubusercontent.com/libretro-thumbnails/Nintendo_-_Nintendo_64DD/master/Named_Boxarts/Japan%20Pro%20Golf%20Tour%2064%20%28Japan%29.png"],
["Kyojin no Doshin - Kaihou Sensen Chibikko Chikko Daishuugou", "https://raw.githubusercontent.com/libretro-thumbnails/Nintendo_-_Nintendo_64DD/master/Named_Boxarts/Kyojin%20no%20Doshin%20-%20Kaihou%20Sensen%20Chibikko%20Chikko%20Daishuugou%20%28Japan%29.png"],
["Kyojin no Doshin 1", "https://raw.githubusercontent.com/libretro-thumbnails/Nintendo_-_Nintendo_64DD/master/Named_Boxarts/Kyojin%20no%20Doshin%201%20%28Japan%29.png"],
["Nihon Pro Golf Tour 64", "https://raw.githubusercontent.com/libretro-thumbnails/Nintendo_-_Nintendo_64DD/master/Named_Boxarts/Nihon%20Pro%20Golf%20Tour%2064%20%28Japan%29.png"],
["Randnet Disk", "https://raw.githubusercontent.com/libretro-thumbnails/Nintendo_-_Nintendo_64DD/master/Named_Boxarts/Randnet%20Disk%20%28Japan%29.png"],
["SimCity 64", "https://raw.githubusercontent.com/libretro-thumbnails/Nintendo_-_Nintendo_64DD/master/Named_Boxarts/SimCity%2064%20%28Japan%29.png"],
];
export const catalog = mkCatalog(rows, "Nintendo 64DD", "gen5", false);
