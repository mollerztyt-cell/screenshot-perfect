// Catálogo game.com importado de libretro-thumbnails (22 jogos).
import { mkCatalog } from "./catalog-shared";
const rows: [string, string][] = [
["Mortal Kombat Trilogy", "https://raw.githubusercontent.com/libretro-thumbnails/Tiger_-_Game.com/master/Named_Boxarts/Mortal%20Kombat%20Trilogy%20%28USA%29.png"],
["Frogger", "https://raw.githubusercontent.com/libretro-thumbnails/Tiger_-_Game.com/master/Named_Boxarts/Frogger%20%28USA%29.png"],
["Centipede", "https://raw.githubusercontent.com/libretro-thumbnails/Tiger_-_Game.com/master/Named_Boxarts/Centipede%20%28USA%29.png"],
["Batman _ Robin", "https://raw.githubusercontent.com/libretro-thumbnails/Tiger_-_Game.com/master/Named_Boxarts/Batman%20_%20Robin%20%28USA%29.png"],
["Duke Nukem 3D", "https://raw.githubusercontent.com/libretro-thumbnails/Tiger_-_Game.com/master/Named_Boxarts/Duke%20Nukem%203D%20%28USA%29.png"],
["Fighters Megamix", "https://raw.githubusercontent.com/libretro-thumbnails/Tiger_-_Game.com/master/Named_Boxarts/Fighters%20Megamix%20%28USA%29.png"],
["Henry", "https://raw.githubusercontent.com/libretro-thumbnails/Tiger_-_Game.com/master/Named_Boxarts/Henry%20%28USA%29.png"],
["Indy 500", "https://raw.githubusercontent.com/libretro-thumbnails/Tiger_-_Game.com/master/Named_Boxarts/Indy%20500%20%28USA%29.png"],
["Internet", "https://raw.githubusercontent.com/libretro-thumbnails/Tiger_-_Game.com/master/Named_Boxarts/Internet%20%28USA%29.png"],
["Jeopardy!", "https://raw.githubusercontent.com/libretro-thumbnails/Tiger_-_Game.com/master/Named_Boxarts/Jeopardy%21%20%28USA%29.png"],
["Jurassic Park - The Lost World", "https://raw.githubusercontent.com/libretro-thumbnails/Tiger_-_Game.com/master/Named_Boxarts/Jurassic%20Park%20-%20The%20Lost%20World%20%28USA%29.png"],
["Lights Out", "https://raw.githubusercontent.com/libretro-thumbnails/Tiger_-_Game.com/master/Named_Boxarts/Lights%20Out%20%28USA%29.png"],
["Monopoly", "https://raw.githubusercontent.com/libretro-thumbnails/Tiger_-_Game.com/master/Named_Boxarts/Monopoly%20%28USA%29.png"],
["Quiz Wiz - Cyber Trivia", "https://raw.githubusercontent.com/libretro-thumbnails/Tiger_-_Game.com/master/Named_Boxarts/Quiz%20Wiz%20-%20Cyber%20Trivia%20%28USA%29.png"],
["Resident Evil 2", "https://raw.githubusercontent.com/libretro-thumbnails/Tiger_-_Game.com/master/Named_Boxarts/Resident%20Evil%202%20%28USA%29.png"],
["Scrabble", "https://raw.githubusercontent.com/libretro-thumbnails/Tiger_-_Game.com/master/Named_Boxarts/Scrabble%20%28USA%29.png"],
["Sonic Jam", "https://raw.githubusercontent.com/libretro-thumbnails/Tiger_-_Game.com/master/Named_Boxarts/Sonic%20Jam%20%28USA%29.png"],
["Tiger Casino", "https://raw.githubusercontent.com/libretro-thumbnails/Tiger_-_Game.com/master/Named_Boxarts/Tiger%20Casino%20%28USA%29.png"],
["Tiger Web Link", "https://raw.githubusercontent.com/libretro-thumbnails/Tiger_-_Game.com/master/Named_Boxarts/Tiger%20Web%20Link%20%28USA%29.png"],
["Wheel of Fortune", "https://raw.githubusercontent.com/libretro-thumbnails/Tiger_-_Game.com/master/Named_Boxarts/Wheel%20of%20Fortune%20%28USA%29.png"],
["Wheel of Fortune 2", "https://raw.githubusercontent.com/libretro-thumbnails/Tiger_-_Game.com/master/Named_Boxarts/Wheel%20of%20Fortune%202%20%28USA%29.png"],
["Williams Arcade Classics", "https://raw.githubusercontent.com/libretro-thumbnails/Tiger_-_Game.com/master/Named_Boxarts/Williams%20Arcade%20Classics%20%28USA%29.png"],
];
export const catalog = mkCatalog(rows, "game.com", "retro8", false);
