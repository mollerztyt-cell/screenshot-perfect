// Catálogo Pokémon mini importado de libretro-thumbnails (24 jogos).
import { mkCatalog } from "./catalog-shared";
const rows: [string, string][] = [
["Pokemon Anime Card Daisakusen", "https://raw.githubusercontent.com/libretro-thumbnails/Nintendo_-_Pokemon_Mini/master/Named_Boxarts/Pokemon%20Anime%20Card%20Daisakusen%20%28Japan%29.png"],
["Pokemon Party Mini", "https://raw.githubusercontent.com/libretro-thumbnails/Nintendo_-_Pokemon_Mini/master/Named_Boxarts/Pokemon%20Party%20Mini%20%28USA%29.png"],
["Pokemon Party Mini - Baseline Judge", "https://raw.githubusercontent.com/libretro-thumbnails/Nintendo_-_Pokemon_Mini/master/Named_Boxarts/Pokemon%20Party%20Mini%20-%20Baseline%20Judge%20%28USA%29%20%28GameCube%29.png"],
["Pokemon Party Mini - Chansey's Dribble", "https://raw.githubusercontent.com/libretro-thumbnails/Nintendo_-_Pokemon_Mini/master/Named_Boxarts/Pokemon%20Party%20Mini%20-%20Chansey%27s%20Dribble%20%28Europe%29%20%28GameCube%29.png"],
["Pokemon Party Mini - Pikachu's Rocket Start", "https://raw.githubusercontent.com/libretro-thumbnails/Nintendo_-_Pokemon_Mini/master/Named_Boxarts/Pokemon%20Party%20Mini%20-%20Pikachu%27s%20Rocket%20Start%20%28Europe%29%20%28GameCube%29.png"],
["Pokemon Party Mini - Ricochet Dribble", "https://raw.githubusercontent.com/libretro-thumbnails/Nintendo_-_Pokemon_Mini/master/Named_Boxarts/Pokemon%20Party%20Mini%20-%20Ricochet%20Dribble%20%28USA%29%20%28GameCube%29.png"],
["Pokemon Party Mini - Rocket Start", "https://raw.githubusercontent.com/libretro-thumbnails/Nintendo_-_Pokemon_Mini/master/Named_Boxarts/Pokemon%20Party%20Mini%20-%20Rocket%20Start%20%28USA%29%20%28GameCube%29.png"],
["Pokemon Party Mini - Slowking's Judge", "https://raw.githubusercontent.com/libretro-thumbnails/Nintendo_-_Pokemon_Mini/master/Named_Boxarts/Pokemon%20Party%20Mini%20-%20Slowking%27s%20Judge%20%28Europe%29%20%28GameCube%29.png"],
["Pokemon Pinball Mini", "https://raw.githubusercontent.com/libretro-thumbnails/Nintendo_-_Pokemon_Mini/master/Named_Boxarts/Pokemon%20Pinball%20Mini%20%28USA%29%20%28GameCube%20Preview%29.png"],
["Pokemon Puzzle Collection", "https://raw.githubusercontent.com/libretro-thumbnails/Nintendo_-_Pokemon_Mini/master/Named_Boxarts/Pokemon%20Puzzle%20Collection%20%28USA%29%20%28GameCube%20Preview%29.png"],
["Pokemon Puzzle Collection Vol. 2", "https://raw.githubusercontent.com/libretro-thumbnails/Nintendo_-_Pokemon_Mini/master/Named_Boxarts/Pokemon%20Puzzle%20Collection%20Vol.%202%20%28Japan%29.png"],
["Pokemon Race Mini", "https://raw.githubusercontent.com/libretro-thumbnails/Nintendo_-_Pokemon_Mini/master/Named_Boxarts/Pokemon%20Race%20Mini%20%28Japan%29%20%28Preview%29.png"],
["Pokemon Shock Tetris", "https://raw.githubusercontent.com/libretro-thumbnails/Nintendo_-_Pokemon_Mini/master/Named_Boxarts/Pokemon%20Shock%20Tetris%20%28Japan%29.png"],
["Pokemon Sodateyasan Mini", "https://raw.githubusercontent.com/libretro-thumbnails/Nintendo_-_Pokemon_Mini/master/Named_Boxarts/Pokemon%20Sodateyasan%20Mini%20%28Japan%29.png"],
["Pokemon Tetris", "https://raw.githubusercontent.com/libretro-thumbnails/Nintendo_-_Pokemon_Mini/master/Named_Boxarts/Pokemon%20Tetris%20%28Europe%29%20%28En%2CJa%2CFr%29.png"],
["Pokemon Zany Cards", "https://raw.githubusercontent.com/libretro-thumbnails/Nintendo_-_Pokemon_Mini/master/Named_Boxarts/Pokemon%20Zany%20Cards%20%28USA%2C%20Europe%29.png"],
["Lunch Time", "https://raw.githubusercontent.com/libretro-thumbnails/Nintendo_-_Pokemon_Mini/master/Named_Boxarts/Lunch%20Time%20%28USA%29%20%28GameCube%29.png"],
["Pichu Bros. Mini", "https://raw.githubusercontent.com/libretro-thumbnails/Nintendo_-_Pokemon_Mini/master/Named_Boxarts/Pichu%20Bros.%20Mini%20%28Japan%29.png"],
["Pichu Bros. Mini - Hoppip's Jump Match", "https://raw.githubusercontent.com/libretro-thumbnails/Nintendo_-_Pokemon_Mini/master/Named_Boxarts/Pichu%20Bros.%20Mini%20-%20Hoppip%27s%20Jump%20Match%20%28Japan%29%20%28Preview%29.png"],
["Pichu Bros. Mini - Netsukikyuu", "https://raw.githubusercontent.com/libretro-thumbnails/Nintendo_-_Pokemon_Mini/master/Named_Boxarts/Pichu%20Bros.%20Mini%20-%20Netsukikyuu%20%28Japan%29%20%28Preview%29.png"],
["Pichu Bros. Mini - Skateboard", "https://raw.githubusercontent.com/libretro-thumbnails/Nintendo_-_Pokemon_Mini/master/Named_Boxarts/Pichu%20Bros.%20Mini%20-%20Skateboard%20%28Japan%29%20%28Preview%29.png"],
["Snorlax's Lunch Time", "https://raw.githubusercontent.com/libretro-thumbnails/Nintendo_-_Pokemon_Mini/master/Named_Boxarts/Snorlax%27s%20Lunch%20Time%20%28Europe%29%20%28GameCube%29.png"],
["Togepi no Daibouken", "https://raw.githubusercontent.com/libretro-thumbnails/Nintendo_-_Pokemon_Mini/master/Named_Boxarts/Togepi%20no%20Daibouken%20%28Japan%29%20%28Preview%29.png"],
["Touhou - Bad Apple", "https://raw.githubusercontent.com/libretro-thumbnails/Nintendo_-_Pokemon_Mini/master/Named_Boxarts/Touhou%20-%20Bad%20Apple.png"],
];
export const catalog = mkCatalog(rows, "Pokémon mini", "retro8", false);
