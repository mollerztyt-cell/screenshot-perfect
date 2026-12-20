import { switch2ExtraCovers } from "./switch2-extra-covers";
import { switch2Covers } from "./switch2-covers";
import { switchCovers } from "./switch-covers";
import { switchCatalog } from "./catalog-switch";

export const currentUser = {
  name: "gbzin",
  tag: "8466",
  initial: "G",
  online: 288,
};

export type Game = {
  id: string;
  title: string;
  cover: string;
  platform: string;
  badge: "Grátis" | "Stars Pack";
  showTitle?: boolean; weight?: "leve" | "medio" | "pesado"; sizeGb?: number; spec?: { cpu: string; gpu: string; ram: string };
};

// Catálogo visual do Nintendo Switch 2 (sem download nesta versão).
export const switch2Games: Game[] = [
  { id: "aot3", title: "Attack on Titan 3", cover: switch2Covers["attack-on-titan-3"], platform: "Nintendo Switch 2", badge: "Stars Pack" },
  { id: "dk-bananza", title: "Donkey Kong Bananza", cover: switch2Covers["donkey-kong-bananza"], platform: "Nintendo Switch 2", badge: "Stars Pack" },
  { id: "shrek-2-remastered", title: "Shrek 2 Remastered", cover: switch2Covers["shrek-2-remastered"], platform: "Nintendo Switch 2", badge: "Stars Pack" },
  { id: "ff-resonance", title: "FINAL FANTASY RESONANCE", cover: switch2Covers["final-fantasy-resonance"], platform: "Nintendo Switch 2", badge: "Stars Pack" },
  { id: "mario-kart-world", title: "Mario Kart World", cover: switch2Covers["mario-kart-world"], platform: "Nintendo Switch 2", badge: "Stars Pack" },
  { id: "mario-tennis-fever", title: "Mario Tennis Fever", cover: switch2Covers["mario-tennis-fever"], platform: "Nintendo Switch 2", badge: "Stars Pack" },
  { id: "pokemon-legends-z-a", title: "Pokémon Legends Z-A", cover: switch2Covers["pokemon-legends-z-a"], platform: "Nintendo Switch 2", badge: "Grátis" },
  { id: "pokemon-pokopia", title: "Pokémon Pokopia", cover: switch2Covers["pokemon-pokopia"], platform: "Nintendo Switch 2", badge: "Stars Pack" },
  { id: "star-fox", title: "Star Fox", cover: switch2Covers["star-fox"], platform: "Nintendo Switch 2", badge: "Stars Pack" },
  { id: "zelda-ocarina", title: "The Legend of Zelda: Ocarina of Time", cover: switch2Covers["zelda-ocarina-of-time"], platform: "Nintendo Switch 2", badge: "Stars Pack" },
  { id: "metroid-prime-4-beyond", title: "Metroid Prime 4: Beyond", cover: switch2ExtraCovers["metroid-prime-4-beyond"], platform: "Nintendo Switch 2", badge: "Stars Pack", weight: "pesado", sizeGb: 46.8, spec: {"cpu": "Intel Core i7-13700F (16 núcleos)", "gpu": "AMD Radeon RX 7700 XT (12 GB)", "ram": "32 GB DDR5"} },
  { id: "kirby-air-riders", title: "Kirby Air Riders", cover: switch2ExtraCovers["kirby-air-riders"], platform: "Nintendo Switch 2", badge: "Stars Pack", weight: "pesado", sizeGb: 23.6, spec: {"cpu": "Intel Core i5-13600K (14 núcleos)", "gpu": "NVIDIA GeForce RTX 4060 Ti (8 GB)", "ram": "32 GB DDR5"} },
  { id: "hyrule-warriors-age-of-imprisonment", title: "Hyrule Warriors: Age of Imprisonment", cover: switch2ExtraCovers["hyrule-warriors-age-of-imprisonment"], platform: "Nintendo Switch 2", badge: "Stars Pack", weight: "pesado", sizeGb: 10.4, spec: {"cpu": "AMD Ryzen 7 7800X3D (8 núcleos)", "gpu": "AMD Radeon RX 7800 XT (16 GB)", "ram": "16 GB DDR5"} },
  { id: "super-mario-party-jamboree-switch-2", title: "Super Mario Party Jamboree — Switch 2 Edition", cover: switch2ExtraCovers["super-mario-party-jamboree-switch-2"], platform: "Nintendo Switch 2", badge: "Stars Pack", weight: "pesado", sizeGb: 12.0, spec: {"cpu": "Intel Core i7-12700 (12 núcleos)", "gpu": "AMD Radeon RX 7800 XT (16 GB)", "ram": "32 GB DDR4"} },
  { id: "the-legend-of-zelda-breath-of-the-wild-switch-2", title: "The Legend of Zelda: Breath of the Wild — Switch 2 Edition", cover: switch2ExtraCovers["the-legend-of-zelda-breath-of-the-wild-switch-2"], platform: "Nintendo Switch 2", badge: "Stars Pack", weight: "pesado", sizeGb: 17.2, spec: {"cpu": "AMD Ryzen 9 7900 (12 núcleos)", "gpu": "NVIDIA GeForce RTX 4060 Ti (8 GB)", "ram": "32 GB DDR5"} },
  { id: "the-legend-of-zelda-tears-of-the-kingdom-switch-2", title: "The Legend of Zelda: Tears of the Kingdom — Switch 2 Edition", cover: switch2ExtraCovers["the-legend-of-zelda-tears-of-the-kingdom-switch-2"], platform: "Nintendo Switch 2", badge: "Stars Pack", weight: "pesado", sizeGb: 46.4, spec: {"cpu": "Intel Core i7-13700F (16 núcleos)", "gpu": "NVIDIA GeForce RTX 3080 (10 GB)", "ram": "32 GB DDR4"} },
  { id: "animal-crossing-new-horizons-switch-2", title: "Animal Crossing: New Horizons — Switch 2 Edition", cover: switch2ExtraCovers["animal-crossing-new-horizons-switch-2"], platform: "Nintendo Switch 2", badge: "Stars Pack", weight: "pesado", sizeGb: 34.8, spec: {"cpu": "AMD Ryzen 9 7900 (12 núcleos)", "gpu": "NVIDIA GeForce RTX 3080 (10 GB)", "ram": "32 GB DDR5"} },
  { id: "super-mario-bros-wonder-switch-2", title: "Super Mario Bros. Wonder — Switch 2 Edition", cover: switch2ExtraCovers["super-mario-bros-wonder-switch-2"], platform: "Nintendo Switch 2", badge: "Stars Pack", weight: "pesado", sizeGb: 35.6, spec: {"cpu": "AMD Ryzen 7 7700 (8 núcleos)", "gpu": "NVIDIA GeForce RTX 4060 Ti (8 GB)", "ram": "32 GB DDR5"} },
  { id: "fire-emblem-fortunes-weave", title: "Fire Emblem: Fortune's Weave", cover: switch2ExtraCovers["fire-emblem-fortunes-weave"], platform: "Nintendo Switch 2", badge: "Stars Pack", weight: "pesado", sizeGb: 15.2, spec: {"cpu": "Intel Core i5-13600K (14 núcleos)", "gpu": "NVIDIA GeForce RTX 4070 (12 GB)", "ram": "32 GB DDR5"} },
  { id: "splatoon-raiders", title: "Splatoon Raiders", cover: switch2ExtraCovers["splatoon-raiders"], platform: "Nintendo Switch 2", badge: "Stars Pack", weight: "pesado", sizeGb: 21.6, spec: {"cpu": "Intel Core i7-12700 (12 núcleos)", "gpu": "NVIDIA GeForce RTX 4060 Ti (8 GB)", "ram": "32 GB DDR5"} },
  { id: "cyberpunk-2077-ultimate-edition", title: "Cyberpunk 2077: Ultimate Edition", cover: switch2ExtraCovers["cyberpunk-2077-ultimate-edition"], platform: "Nintendo Switch 2", badge: "Stars Pack", weight: "pesado", sizeGb: 30.0, spec: {"cpu": "Intel Core i5-13600K (14 núcleos)", "gpu": "NVIDIA GeForce RTX 3080 (10 GB)", "ram": "32 GB DDR5"} },
  { id: "hogwarts-legacy", title: "Hogwarts Legacy", cover: switch2ExtraCovers["hogwarts-legacy"], platform: "Nintendo Switch 2", badge: "Stars Pack", weight: "pesado", sizeGb: 34.8, spec: {"cpu": "AMD Ryzen 7 7700 (8 núcleos)", "gpu": "NVIDIA GeForce RTX 3080 (10 GB)", "ram": "32 GB DDR4"} },
  { id: "elden-ring-tarnished-edition", title: "Elden Ring: Tarnished Edition", cover: switch2ExtraCovers["elden-ring-tarnished-edition"], platform: "Nintendo Switch 2", badge: "Stars Pack", weight: "pesado", sizeGb: 11.2, spec: {"cpu": "Intel Core i5-13600K (14 núcleos)", "gpu": "NVIDIA GeForce RTX 3080 (10 GB)", "ram": "16 GB DDR5"} },
  { id: "final-fantasy-vii-remake-intergrade", title: "Final Fantasy VII Remake Intergrade", cover: switch2ExtraCovers["final-fantasy-vii-remake-intergrade"], platform: "Nintendo Switch 2", badge: "Stars Pack", weight: "pesado", sizeGb: 28.4, spec: {"cpu": "AMD Ryzen 9 7900 (12 núcleos)", "gpu": "NVIDIA GeForce RTX 4060 Ti (8 GB)", "ram": "32 GB DDR5"} },
  { id: "bravely-default-flying-fairy-hd-remaster", title: "Bravely Default: Flying Fairy HD Remaster", cover: switch2ExtraCovers["bravely-default-flying-fairy-hd-remaster"], platform: "Nintendo Switch 2", badge: "Stars Pack", weight: "pesado", sizeGb: 43.2, spec: {"cpu": "Intel Core i7-12700 (12 núcleos)", "gpu": "NVIDIA GeForce RTX 3080 (10 GB)", "ram": "32 GB DDR5"} },
  { id: "street-fighter-6", title: "Street Fighter 6", cover: switch2ExtraCovers["street-fighter-6"], platform: "Nintendo Switch 2", badge: "Stars Pack", weight: "pesado", sizeGb: 18.4, spec: {"cpu": "AMD Ryzen 7 7800X3D (8 núcleos)", "gpu": "NVIDIA GeForce RTX 4060 Ti (8 GB)", "ram": "32 GB DDR5"} },
  { id: "yakuza-0-directors-cut", title: "Yakuza 0: Director's Cut", cover: switch2ExtraCovers["yakuza-0-directors-cut"], platform: "Nintendo Switch 2", badge: "Stars Pack", weight: "pesado", sizeGb: 30.8, spec: {"cpu": "Intel Core i7-13700F (16 núcleos)", "gpu": "NVIDIA GeForce RTX 4070 (12 GB)", "ram": "16 GB DDR5"} },
  { id: "hitman-world-of-assassination", title: "Hitman: World of Assassination", cover: switch2ExtraCovers["hitman-world-of-assassination"], platform: "Nintendo Switch 2", badge: "Stars Pack", weight: "pesado", sizeGb: 34.8, spec: {"cpu": "Intel Core i5-13600K (14 núcleos)", "gpu": "NVIDIA GeForce RTX 4060 Ti (8 GB)", "ram": "32 GB DDR5"} },
  { id: "split-fiction", title: "Split Fiction", cover: switch2ExtraCovers["split-fiction"], platform: "Nintendo Switch 2", badge: "Stars Pack", weight: "pesado", sizeGb: 14.4, spec: {"cpu": "Intel Core i5-13600K (14 núcleos)", "gpu": "AMD Radeon RX 6800 XT (16 GB)", "ram": "16 GB DDR5"} },
  { id: "hades-ii", title: "Hades II", cover: switch2ExtraCovers["hades-ii"], platform: "Nintendo Switch 2", badge: "Stars Pack", weight: "pesado", sizeGb: 9.6, spec: {"cpu": "AMD Ryzen 7 7800X3D (8 núcleos)", "gpu": "AMD Radeon RX 7700 XT (12 GB)", "ram": "16 GB DDR5"} },
  { id: "hollow-knight-silksong", title: "Hollow Knight: Silksong", cover: switch2ExtraCovers["hollow-knight-silksong"], platform: "Nintendo Switch 2", badge: "Stars Pack", weight: "pesado", sizeGb: 40.8, spec: {"cpu": "Intel Core i7-12700 (12 núcleos)", "gpu": "AMD Radeon RX 6800 XT (16 GB)", "ram": "16 GB DDR5"} },
  { id: "ea-sports-fc-26", title: "EA Sports FC 26", cover: switch2ExtraCovers["ea-sports-fc-26"], platform: "Nintendo Switch 2", badge: "Stars Pack", weight: "pesado", sizeGb: 28.4, spec: {"cpu": "AMD Ryzen 9 7900 (12 núcleos)", "gpu": "NVIDIA GeForce RTX 3080 (10 GB)", "ram": "32 GB DDR4"} },
  { id: "madden-nfl-26", title: "Madden NFL 26", cover: switch2ExtraCovers["madden-nfl-26"], platform: "Nintendo Switch 2", badge: "Stars Pack", weight: "pesado", sizeGb: 46.0, spec: {"cpu": "AMD Ryzen 7 7700 (8 núcleos)", "gpu": "NVIDIA GeForce RTX 3080 (10 GB)", "ram": "16 GB DDR5"} },
  { id: "nba-2k26", title: "NBA 2K26", cover: switch2ExtraCovers["nba-2k26"], platform: "Nintendo Switch 2", badge: "Stars Pack", weight: "pesado", sizeGb: 47.6, spec: {"cpu": "AMD Ryzen 9 7900 (12 núcleos)", "gpu": "AMD Radeon RX 7700 XT (12 GB)", "ram": "16 GB DDR5"} },
  { id: "assassins-creed-shadows", title: "Assassin's Creed Shadows", cover: switch2ExtraCovers["assassins-creed-shadows"], platform: "Nintendo Switch 2", badge: "Stars Pack", weight: "pesado", sizeGb: 44.0, spec: {"cpu": "Intel Core i7-12700 (12 núcleos)", "gpu": "AMD Radeon RX 7800 XT (16 GB)", "ram": "32 GB DDR5"} },
  { id: "star-wars-outlaws", title: "Star Wars Outlaws", cover: switch2ExtraCovers["star-wars-outlaws"], platform: "Nintendo Switch 2", badge: "Stars Pack", weight: "pesado", sizeGb: 30.0, spec: {"cpu": "Intel Core i5-13600K (14 núcleos)", "gpu": "NVIDIA GeForce RTX 4060 Ti (8 GB)", "ram": "16 GB DDR5"} },
  { id: "borderlands-4", title: "Borderlands 4", cover: switch2ExtraCovers["borderlands-4"], platform: "Nintendo Switch 2", badge: "Stars Pack", weight: "pesado", sizeGb: 17.6, spec: {"cpu": "Intel Core i5-13600K (14 núcleos)", "gpu": "AMD Radeon RX 6800 XT (16 GB)", "ram": "32 GB DDR4"} },
  { id: "resident-evil-requiem", title: "Resident Evil Requiem", cover: switch2ExtraCovers["resident-evil-requiem"], platform: "Nintendo Switch 2", badge: "Stars Pack", weight: "pesado", sizeGb: 14.4, spec: {"cpu": "AMD Ryzen 7 7700 (8 núcleos)", "gpu": "NVIDIA GeForce RTX 3080 (10 GB)", "ram": "16 GB DDR5"} },
  { id: "dragon-quest-vii-reimagined", title: "Dragon Quest VII Reimagined", cover: switch2ExtraCovers["dragon-quest-vii-reimagined"], platform: "Nintendo Switch 2", badge: "Stars Pack", weight: "pesado", sizeGb: 38.8, spec: {"cpu": "AMD Ryzen 7 7700 (8 núcleos)", "gpu": "AMD Radeon RX 7800 XT (16 GB)", "ram": "16 GB DDR5"} },
  { id: "octopath-traveler-0", title: "Octopath Traveler 0", cover: switch2ExtraCovers["octopath-traveler-0"], platform: "Nintendo Switch 2", badge: "Stars Pack", weight: "pesado", sizeGb: 22.4, spec: {"cpu": "Intel Core i7-13700F (16 núcleos)", "gpu": "NVIDIA GeForce RTX 3080 (10 GB)", "ram": "16 GB DDR5"} },
  { id: "persona-3-reload", title: "Persona 3 Reload", cover: switch2ExtraCovers["persona-3-reload"], platform: "Nintendo Switch 2", badge: "Stars Pack", weight: "pesado", sizeGb: 21.6, spec: {"cpu": "Intel Core i7-12700 (12 núcleos)", "gpu": "AMD Radeon RX 7800 XT (16 GB)", "ram": "32 GB DDR5"} },
  { id: "sonic-racing-crossworlds", title: "Sonic Racing: CrossWorlds", cover: switch2ExtraCovers["sonic-racing-crossworlds"], platform: "Nintendo Switch 2", badge: "Stars Pack", weight: "pesado", sizeGb: 21.2, spec: {"cpu": "AMD Ryzen 9 7900 (12 núcleos)", "gpu": "NVIDIA GeForce RTX 4060 Ti (8 GB)", "ram": "16 GB DDR5"} },
  { id: "tony-hawks-pro-skater-3-4", title: "Tony Hawk's Pro Skater 3 + 4", cover: switch2ExtraCovers["tony-hawks-pro-skater-3-4"], platform: "Nintendo Switch 2", badge: "Stars Pack", weight: "pesado", sizeGb: 19.6, spec: {"cpu": "Intel Core i7-12700 (12 núcleos)", "gpu": "NVIDIA GeForce RTX 4070 (12 GB)", "ram": "32 GB DDR5"} },
  { id: "fortnite", title: "Fortnite", cover: switch2ExtraCovers["fortnite"], platform: "Nintendo Switch 2", badge: "Stars Pack", weight: "pesado", sizeGb: 46.0, spec: {"cpu": "AMD Ryzen 9 7900 (12 núcleos)", "gpu": "AMD Radeon RX 6800 XT (16 GB)", "ram": "32 GB DDR4"} },
  { id: "minecraft", title: "Minecraft", cover: switch2ExtraCovers["minecraft"], platform: "Nintendo Switch 2", badge: "Stars Pack", weight: "pesado", sizeGb: 38.8, spec: {"cpu": "AMD Ryzen 7 7700 (8 núcleos)", "gpu": "NVIDIA GeForce RTX 4060 Ti (8 GB)", "ram": "32 GB DDR4"} },
  { id: "red-dead-redemption", title: "Red Dead Redemption", cover: switch2ExtraCovers["red-dead-redemption"], platform: "Nintendo Switch 2", badge: "Stars Pack", weight: "pesado", sizeGb: 23.2, spec: {"cpu": "Intel Core i5-13600K (14 núcleos)", "gpu": "AMD Radeon RX 7800 XT (16 GB)", "ram": "32 GB DDR4"} },
  { id: "the-witcher-3-wild-hunt", title: "The Witcher 3: Wild Hunt", cover: switch2ExtraCovers["the-witcher-3-wild-hunt"], platform: "Nintendo Switch 2", badge: "Stars Pack", weight: "pesado", sizeGb: 37.2, spec: {"cpu": "Intel Core i5-13600K (14 núcleos)", "gpu": "AMD Radeon RX 6800 XT (16 GB)", "ram": "32 GB DDR4"} },
  { id: "xenoblade-chronicles-x-definitive-edition-switch-2", title: "Xenoblade Chronicles X — Switch 2 Edition", cover: switch2ExtraCovers["xenoblade-chronicles-x-definitive-edition-switch-2"], platform: "Nintendo Switch 2", badge: "Stars Pack", weight: "pesado", sizeGb: 44.8, spec: {"cpu": "Intel Core i7-13700F (16 núcleos)", "gpu": "AMD Radeon RX 6800 XT (16 GB)", "ram": "32 GB DDR5"} },
  { id: "kirby-and-the-forgotten-land-switch-2", title: "Kirby and the Forgotten Land — Switch 2 Edition", cover: switch2ExtraCovers["kirby-and-the-forgotten-land-switch-2"], platform: "Nintendo Switch 2", badge: "Stars Pack", weight: "pesado", sizeGb: 14.0, spec: {"cpu": "Intel Core i7-13700F (16 núcleos)", "gpu": "AMD Radeon RX 6800 XT (16 GB)", "ram": "32 GB DDR5"} },
  { id: "drag-x-drive", title: "Drag x Drive", cover: switch2ExtraCovers["drag-x-drive"], platform: "Nintendo Switch 2", badge: "Stars Pack", weight: "pesado", sizeGb: 29.2, spec: {"cpu": "AMD Ryzen 7 7800X3D (8 núcleos)", "gpu": "NVIDIA GeForce RTX 4070 (12 GB)", "ram": "32 GB DDR5"} },
  { id: "welcome-tour-nintendo-switch-2", title: "Nintendo Switch 2 Welcome Tour", cover: switch2ExtraCovers["welcome-tour-nintendo-switch-2"], platform: "Nintendo Switch 2", badge: "Stars Pack", weight: "pesado", sizeGb: 25.2, spec: {"cpu": "AMD Ryzen 7 7700 (8 núcleos)", "gpu": "AMD Radeon RX 6800 XT (16 GB)", "ram": "16 GB DDR5"} },
  { id: "fast-fusion", title: "Fast Fusion", cover: switch2ExtraCovers["fast-fusion"], platform: "Nintendo Switch 2", badge: "Stars Pack", weight: "pesado", sizeGb: 26.4, spec: {"cpu": "AMD Ryzen 7 7800X3D (8 núcleos)", "gpu": "AMD Radeon RX 6800 XT (16 GB)", "ram": "16 GB DDR5"} },
  { id: "daemon-x-machina-titanic-scion", title: "Daemon X Machina: Titanic Scion", cover: switch2ExtraCovers["daemon-x-machina-titanic-scion"], platform: "Nintendo Switch 2", badge: "Stars Pack", weight: "pesado", sizeGb: 40.4, spec: {"cpu": "Intel Core i5-13600K (14 núcleos)", "gpu": "AMD Radeon RX 6800 XT (16 GB)", "ram": "32 GB DDR4"} },
  { id: "dynasty-warriors-origins", title: "Dynasty Warriors: Origins", cover: switch2ExtraCovers["dynasty-warriors-origins"], platform: "Nintendo Switch 2", badge: "Stars Pack", weight: "pesado", sizeGb: 30.4, spec: {"cpu": "Intel Core i7-13700F (16 núcleos)", "gpu": "NVIDIA GeForce RTX 3080 (10 GB)", "ram": "32 GB DDR4"} },
  { id: "monster-hunter-stories-3-twisted-reflection", title: "Monster Hunter Stories 3: Twisted Reflection", cover: switch2ExtraCovers["monster-hunter-stories-3-twisted-reflection"], platform: "Nintendo Switch 2", badge: "Stars Pack", weight: "pesado", sizeGb: 39.2, spec: {"cpu": "Intel Core i5-13600K (14 núcleos)", "gpu": "NVIDIA GeForce RTX 4070 (12 GB)", "ram": "32 GB DDR4"} },
  { id: "rune-factory-guardians-of-azuma", title: "Rune Factory: Guardians of Azuma", cover: switch2ExtraCovers["rune-factory-guardians-of-azuma"], platform: "Nintendo Switch 2", badge: "Stars Pack", weight: "pesado", sizeGb: 29.6, spec: {"cpu": "AMD Ryzen 9 7900 (12 núcleos)", "gpu": "NVIDIA GeForce RTX 4060 Ti (8 GB)", "ram": "16 GB DDR5"} },
];

// Catálogo visual do Nintendo Switch (primeira leva, sem download nesta versão).
const switchCurated: Game[] = [
  { id: "super-smash-bros-ultimate", title: "Super Smash Bros Ultimate", cover: switchCovers["super-smash-bros-ultimate"], platform: "Nintendo Switch", badge: "Stars Pack" },
  { id: "super-mario-party-jamboree", title: "Super Mario Party Jamboree", cover: switchCovers["super-mario-party-jamboree"], platform: "Nintendo Switch", badge: "Stars Pack" },
  { id: "super-mario-galaxy", title: "Super Mario Galaxy", cover: switchCovers["super-mario-galaxy"], platform: "Nintendo Switch", badge: "Stars Pack" },
  { id: "super-mario-galaxy-2", title: "Super Mario Galaxy 2", cover: switchCovers["super-mario-galaxy-2"], platform: "Nintendo Switch", badge: "Stars Pack" },
  { id: "mario-rabbids-sparks-of-hope", title: "Mario + Rabbids Sparks of Hope", cover: switchCovers["mario-rabbids-sparks-of-hope"], platform: "Nintendo Switch", badge: "Stars Pack" },
  { id: "super-mario-bros-wonder", title: "Super Mario Bros Wonder", cover: switchCovers["super-mario-bros-wonder"], platform: "Nintendo Switch", badge: "Stars Pack" },
  { id: "new-super-mario-bros-u-deluxe", title: "New Super Mario Bros U Deluxe", cover: switchCovers["new-super-mario-bros-u-deluxe"], platform: "Nintendo Switch", badge: "Stars Pack" },
  { id: "super-mario-odyssey", title: "Super Mario Odyssey", cover: switchCovers["super-mario-odyssey"], platform: "Nintendo Switch", badge: "Stars Pack" },
  { id: "mario-golf-super-rush", title: "Mario Golf Super Rush", cover: switchCovers["mario-golf-super-rush"], platform: "Nintendo Switch", badge: "Stars Pack" },
  { id: "mario-party-superstars", title: "Mario Party Superstars", cover: switchCovers["mario-party-superstars"], platform: "Nintendo Switch", badge: "Stars Pack" },
  { id: "super-mario-maker-2", title: "Super Mario Maker 2", cover: switchCovers["super-mario-maker-2"], platform: "Nintendo Switch", badge: "Stars Pack" },
  { id: "super-mario-party", title: "Super Mario Party", cover: switchCovers["super-mario-party"], platform: "Nintendo Switch", badge: "Stars Pack" },
  { id: "mario-tennis-aces", title: "Mario Tennis Aces", cover: switchCovers["mario-tennis-aces"], platform: "Nintendo Switch", badge: "Stars Pack" },
  { id: "mario-vs-donkey-kong", title: "Mario vs. Donkey Kong", cover: switchCovers["mario-vs-donkey-kong"], platform: "Nintendo Switch", badge: "Stars Pack" },
  { id: "mario-rabbids-kingdom-battle", title: "Mario + Rabbids Kingdom Battle", cover: switchCovers["mario-rabbids-kingdom-battle"], platform: "Nintendo Switch", badge: "Stars Pack" },
  { id: "super-mario-3d-all-stars", title: "Super Mario 3D All-Stars", cover: switchCovers["super-mario-3d-all-stars"], platform: "Nintendo Switch", badge: "Stars Pack" },
  { id: "super-mario-3d-world-bowser-s-fury", title: "Super Mario 3D World + Bowser's Fury", cover: switchCovers["super-mario-3d-world-bowser-s-fury"], platform: "Nintendo Switch", badge: "Stars Pack" },
  { id: "paper-mario-the-thousand-year-door", title: "Paper Mario: The Thousand-Year Door", cover: switchCovers["paper-mario-the-thousand-year-door"], platform: "Nintendo Switch", badge: "Stars Pack" },
  { id: "paper-mario-the-origami-king", title: "Paper Mario: The Origami King", cover: switchCovers["paper-mario-the-origami-king"], platform: "Nintendo Switch", badge: "Stars Pack" },
  { id: "super-mario-rpg", title: "Super Mario RPG", cover: switchCovers["super-mario-rpg"], platform: "Nintendo Switch", badge: "Stars Pack" },
  { id: "mario-and-luigi-brothership", title: "Mario & Luigi: Brothership", cover: switchCovers["mario-and-luigi-brothership"], platform: "Nintendo Switch", badge: "Stars Pack" },
  { id: "hyrule-warriors-definitive-edition", title: "Hyrule Warriors: Definitive Edition", cover: switchCovers["hyrule-warriors-definitive-edition"], platform: "Nintendo Switch", badge: "Stars Pack" },
  { id: "hyrule-warriors-age-of-calamity", title: "Hyrule Warriors: Age of Calamity", cover: switchCovers["hyrule-warriors-age-of-calamity"], platform: "Nintendo Switch", badge: "Stars Pack" },
  { id: "the-legend-of-zelda-echoes-of-wisdom", title: "The Legend of Zelda: Echoes of Wisdom", cover: switchCovers["the-legend-of-zelda-echoes-of-wisdom"], platform: "Nintendo Switch", badge: "Stars Pack" },
];

export const switchGames: Game[] = [...switchCurated, ...switchCatalog];

// Bibliotecas já montadas, por nome do console na grade.
export const consoleLibraries: Record<string, { title: string; games: Game[]; notice?: boolean }> = {
  "SWITCH 2": { title: "Nintendo Switch 2", games: switch2Games, notice: true },
  SWITCH: { title: "Nintendo Switch", games: switchGames },
};

export const newArrivals: Game[] = [
  {
    id: "ff-resonance",
    title: "FINAL FANTASY RESONANCE",
    cover: "/images/covers/real-final-fantasy-resonance.png",
    platform: "Nintendo Switch 2",
    badge: "Stars Pack",
  },
  {
    id: "aot3",
    title: "Attack on Titan 3",
    cover: "/images/covers/real-attack-on-titan-3.png",
    platform: "Nintendo Switch 2",
    badge: "Grátis",
  },
  {
    id: "asteroids",
    title: "No Asteroids",
    cover: "/images/covers/real-no-asteroids.png",
    platform: "PlayStation 5",
    badge: "Grátis",
  },
  {
    id: "lawn",
    title: "One More Lawn",
    cover: "/images/covers/real-one-more-lawn.png",
    platform: "PlayStation 5",
    badge: "Grátis",
  },
  {
    id: "heir",
    title: "Heir of the Dog",
    cover: "/images/covers/real-heir-of-the-dog.png",
    platform: "PlayStation 5",
    badge: "Grátis",
  },
  {
    id: "trees",
    title: "Trees Hate You",
    cover: "/images/covers/real-trees-hate-you.png",
    platform: "PlayStation 5",
    badge: "Grátis",
  },
  {
    id: "journey",
    title: "The Journey Home",
    cover: "/images/covers/real-journey-home.png",
    platform: "PlayStation 5",
    badge: "Grátis",
  },
  {
    id: "playrooms",
    title: "Playrooms",
    cover: "/images/covers/real-playrooms.png",
    platform: "PlayStation 5",
    badge: "Grátis",
  },
];

export const continuePlaying = {
  title: "The Texas Chain Saw Massacre",
  cover: "/images/covers/real-texas-chainsaw.png",
  platform: "PlayStation 5",
  lastPlayed: "há 8 dias",
};

export const recentlyPlayed = [
  {
    id: "toy",
    title: "Toy Story 3 Complete Edition",
    cover: "/images/covers/real-toy-story-3.png",
    meta: "há 8 dias · 11 min",
  },
];

export const heroSlides = [
  {
    title: "EA SPORTS FC 27",
    subtitle: "Já disponível no Stars Pack",
    image: "/images/hero-football.png",
  },
  {
    title: "Crimson Resonance",
    subtitle: "Nova aventura no Switch 2",
    image: "/images/covers/crimson-resonance.png",
  },
  {
    title: "The Journey Home",
    subtitle: "Grátis pra todos os jogadores",
    image: "/images/covers/journey-home.png",
  },
];

export type ConsoleLogo = {
  name: string;
  color: string;
  style?: "italic" | "wide" | "serif" | "tight" | "outline";
};

export const consoles: ConsoleLogo[] = [
  { name: "SWITCH 2", color: "#e60012", style: "wide" },
  { name: "SWITCH", color: "#e60012", style: "wide" },
  { name: "PS5", color: "#ffffff", style: "wide" },
  { name: "XBOX SERIES", color: "#3dbb3d", style: "tight" },
  { name: "PS4", color: "#ffffff", style: "wide" },
  { name: "XBOX ONE", color: "#3dbb3d", style: "tight" },
  { name: "PS3", color: "#ffffff", style: "wide" },
  { name: "XBOX 360", color: "#7cc142", style: "tight" },
  { name: "PS2", color: "#2f6fe0", style: "wide" },
  { name: "PlayStation", color: "#ffffff" },
  { name: "PSP", color: "#d4d4d4", style: "wide" },
  { name: "Wii U", color: "#a1a1aa", style: "tight" },
  { name: "SUPER NINTENDO", color: "#e4002b", style: "italic" },
  { name: "NES", color: "#e4002b", style: "outline" },
  { name: "GAMECUBE", color: "#c7c7d1", style: "wide" },
  { name: "NINTENDO 64", color: "#2c8ad4", style: "tight" },
  { name: "Dreamcast", color: "#ff5a1f" },
  { name: "SEGA SATURN", color: "#7aa3ff", style: "wide" },
  { name: "3DS", color: "#e60012", style: "tight" },
  { name: "NINTENDO DS", color: "#ffffff", style: "wide" },
  { name: "GAME BOY ADVANCE", color: "#3b5bff", style: "italic" },
  { name: "GAME BOY", color: "#3b82f6", style: "italic" },
  { name: "GAME BOY COLOR", color: "#ff3ea5", style: "italic" },
  { name: "MEGA DRIVE", color: "#ffffff", style: "outline" },
  { name: "Master System", color: "#e30613", style: "serif" },
  { name: "GAME GEAR", color: "#ffffff", style: "italic" },
  { name: "MEGA-CD", color: "#ffffff", style: "wide" },
  { name: "32X", color: "#ffffff", style: "wide" },
  { name: "SG-1000", color: "#e30613", style: "wide" },
  { name: "MAME", color: "#2f6fe0", style: "italic" },
  { name: "FINALBURN NEO", color: "#e30613", style: "italic" },
  { name: "CPS I", color: "#f5c518", style: "wide" },
  { name: "CPS II", color: "#f5c518", style: "wide" },
  { name: "CPS III", color: "#f5c518", style: "wide" },
  { name: "NEO GEO", color: "#f5c518", style: "italic" },
  { name: "NEO·GEO CD", color: "#ffffff", style: "serif" },
  { name: "NEOGEO POCKET", color: "#ffffff" },
  { name: "POCKET COLOR", color: "#e30613" },
  { name: "ATOMISWAVE", color: "#ffffff", style: "italic" },
  { name: "LIGHT GUN", color: "#f97316", style: "italic" },
  { name: "ATARI 2600", color: "#e30613", style: "tight" },
  { name: "ATARI 5200", color: "#1e90ff", style: "tight" },
  { name: "ATARI 7800", color: "#e30613", style: "tight" },
  { name: "JAGUAR", color: "#e30613", style: "italic" },
  { name: "DISK SYSTEM", color: "#f5c518", style: "wide" },
  { name: "VIRTUAL BOY", color: "#c8102e", style: "tight" },
  { name: "GAME & WATCH", color: "#ffffff", style: "outline" },
  { name: "PC Engine", color: "#e30613", style: "italic" },
  { name: "PC Engine CD", color: "#e30613", style: "italic" },
  { name: "SUPERGRAFX", color: "#2f6fe0", style: "wide" },
  { name: "NAOMI 2", color: "#ffffff", style: "wide" },
  { name: "WonderSwan Color", color: "#e30613", style: "italic" },
  { name: "3DO", color: "#ffffff", style: "serif" },
  { name: "COLECOVISION", color: "#ff6fa8", style: "tight" },
  { name: "ODYSSEY²", color: "#ffb000", style: "italic" },
  { name: "VECTREX", color: "#3b82f6", style: "outline" },
  { name: "SUFAMI TURBO", color: "#2f3bff", style: "italic" },
  { name: "PHILIPS CD-i", color: "#ffffff", style: "outline" },
  { name: "AMIGA", color: "#ffffff", style: "italic" },
  { name: "XBOX", color: "#7cc142", style: "wide" },
  { name: "Wii", color: "#a1a1aa", style: "tight" },
  { name: "LYNX", color: "#f5c518", style: "wide" },
  { name: "WonderSwan", color: "#ffffff", style: "italic" },
  { name: "INTELLIVISION", color: "#ffffff", style: "tight" },
  { name: "Pokémon mini", color: "#ffffff" },
  { name: "SEGA PICO", color: "#3b5bff", style: "tight" },
  { name: "64DD", color: "#ffffff", style: "tight" },
  { name: "Satellaview", color: "#d4d4d4", style: "outline" },
  { name: "JAGUAR CD", color: "#e30613", style: "italic" },
  { name: "CDTV", color: "#e30613", style: "tight" },
  { name: "CHANNEL F", color: "#f5c518", style: "tight" },
  { name: "astrocade", color: "#f5c518" },
  { name: "ARCADIA-2001", color: "#ffffff", style: "tight" },
  { name: "Super Cassette Vision", color: "#ff3b1f", style: "italic" },
  { name: "CASIO LOOPY", color: "#7ab8ff", style: "italic" },
  { name: "CASIO PV-1000", color: "#f5c518", style: "tight" },
  { name: "SUPER A'CAN", color: "#e30613", style: "italic" },
  { name: "CREATIVISION", color: "#d4a64a", style: "wide" },
  { name: "V.SMILE", color: "#3b82f6", style: "italic" },
  { name: "GP32", color: "#7ab8ff", style: "italic" },
  { name: "game.com", color: "#d4d4d4", style: "tight" },
  { name: "SUPERVISION", color: "#ffffff", style: "tight" },
  { name: "GAME MASTER", color: "#ff3b1f", style: "wide" },
  { name: "ADVENTURE VISION", color: "#ff3b1f", style: "italic" },
];

export const stores = [
  { id: "steam", name: "Steam", initial: "S", bg: "bg-[#1b6fb8]" },
  { id: "epic", name: "Epic Games", initial: "E", bg: "bg-[#222226]" },
  { id: "xbox", name: "Xbox", initial: "X", bg: "bg-[#1f9d3a]" },
  { id: "ea", name: "EA App", initial: "EA", bg: "bg-[#e0303f]" },
  { id: "battle", name: "Battle.net", initial: "B", bg: "bg-[#1a8ae6]" },
  { id: "ubisoft", name: "Ubisoft Connect", initial: "U", bg: "bg-[#1f4fe0]" },
];

type Room = {
  id: string;
  host: string;
  tag: string;
  game: string;
  cover: string;
  players: number;
  max: number;
  private: boolean;
};

export const rooms: Room[] = [];

export const tiers = [
  { roman: "", name: "Jogador", reward: "R$ 12,50 + 5%", sales: 0, note: null },
  { roman: "I", name: "Estreante", reward: "R$ 25 + 10%", sales: 0, note: "na aprovação" },
  { roman: "II", name: "Criador", reward: "R$ 27 + 11%", sales: 50, note: "50 vendas" },
  { roman: "III", name: "Destaque", reward: "R$ 30 + 12%", sales: 200, note: "200 vendas" },
  { roman: "IV", name: "Embaixador", reward: "R$ 34 + 13%", sales: 500, note: "500 vendas" },
  { roman: "V", name: "Lenda", reward: "R$ 38 + 14%", sales: 1000, note: "1.000 vendas" },
  { roman: "VI", name: "GOAT", reward: "R$ 45 + 20%", sales: 2500, note: "2.500 vendas" },
];

export const tierRates = [12.5, 25, 27, 30, 34, 38, 45];
