// Biblioteca do Nintendo Switch (curadoria + catálogo RAWG), carregada sob
// demanda via consoleLibraries (chunk separado, fora do caminho quente).
import { switchCovers } from "./switch-covers";
import { switchCatalog } from "./catalog-switch";
import type { Game } from "./data";

// Catálogo visual do Nintendo Switch (primeira leva, sem download nesta versão).
const switchCurated: Game[] = [
  { id: "super-smash-bros-ultimate", title: "Super Smash Bros Ultimate", cover: switchCovers["super-smash-bros-ultimate"]!, platform: "Nintendo Switch", badge: "Stars Pack" },
  { id: "super-mario-party-jamboree", title: "Super Mario Party Jamboree", cover: switchCovers["super-mario-party-jamboree"]!, platform: "Nintendo Switch", badge: "Stars Pack" },
  { id: "super-mario-galaxy", title: "Super Mario Galaxy", cover: switchCovers["super-mario-galaxy"]!, platform: "Nintendo Switch", badge: "Stars Pack" },
  { id: "super-mario-galaxy-2", title: "Super Mario Galaxy 2", cover: switchCovers["super-mario-galaxy-2"]!, platform: "Nintendo Switch", badge: "Stars Pack" },
  { id: "mario-rabbids-sparks-of-hope", title: "Mario + Rabbids Sparks of Hope", cover: switchCovers["mario-rabbids-sparks-of-hope"]!, platform: "Nintendo Switch", badge: "Stars Pack" },
  { id: "super-mario-bros-wonder", title: "Super Mario Bros Wonder", cover: switchCovers["super-mario-bros-wonder"]!, platform: "Nintendo Switch", badge: "Stars Pack" },
  { id: "new-super-mario-bros-u-deluxe", title: "New Super Mario Bros U Deluxe", cover: switchCovers["new-super-mario-bros-u-deluxe"]!, platform: "Nintendo Switch", badge: "Stars Pack" },
  { id: "super-mario-odyssey", title: "Super Mario Odyssey", cover: switchCovers["super-mario-odyssey"]!, platform: "Nintendo Switch", badge: "Stars Pack" },
  { id: "mario-golf-super-rush", title: "Mario Golf Super Rush", cover: switchCovers["mario-golf-super-rush"]!, platform: "Nintendo Switch", badge: "Stars Pack" },
  { id: "mario-party-superstars", title: "Mario Party Superstars", cover: switchCovers["mario-party-superstars"]!, platform: "Nintendo Switch", badge: "Stars Pack" },
  { id: "super-mario-maker-2", title: "Super Mario Maker 2", cover: switchCovers["super-mario-maker-2"]!, platform: "Nintendo Switch", badge: "Stars Pack" },
  { id: "super-mario-party", title: "Super Mario Party", cover: switchCovers["super-mario-party"]!, platform: "Nintendo Switch", badge: "Stars Pack" },
  { id: "mario-tennis-aces", title: "Mario Tennis Aces", cover: switchCovers["mario-tennis-aces"]!, platform: "Nintendo Switch", badge: "Stars Pack" },
  { id: "mario-vs-donkey-kong", title: "Mario vs. Donkey Kong", cover: switchCovers["mario-vs-donkey-kong"]!, platform: "Nintendo Switch", badge: "Stars Pack" },
  { id: "mario-rabbids-kingdom-battle", title: "Mario + Rabbids Kingdom Battle", cover: switchCovers["mario-rabbids-kingdom-battle"]!, platform: "Nintendo Switch", badge: "Stars Pack" },
  { id: "super-mario-3d-all-stars", title: "Super Mario 3D All-Stars", cover: switchCovers["super-mario-3d-all-stars"]!, platform: "Nintendo Switch", badge: "Stars Pack" },
  { id: "super-mario-3d-world-bowser-s-fury", title: "Super Mario 3D World + Bowser's Fury", cover: switchCovers["super-mario-3d-world-bowser-s-fury"]!, platform: "Nintendo Switch", badge: "Stars Pack" },
  { id: "paper-mario-the-thousand-year-door", title: "Paper Mario: The Thousand-Year Door", cover: switchCovers["paper-mario-the-thousand-year-door"]!, platform: "Nintendo Switch", badge: "Stars Pack" },
  { id: "paper-mario-the-origami-king", title: "Paper Mario: The Origami King", cover: switchCovers["paper-mario-the-origami-king"]!, platform: "Nintendo Switch", badge: "Stars Pack" },
  { id: "super-mario-rpg", title: "Super Mario RPG", cover: switchCovers["super-mario-rpg"]!, platform: "Nintendo Switch", badge: "Stars Pack" },
  { id: "mario-and-luigi-brothership", title: "Mario & Luigi: Brothership", cover: switchCovers["mario-and-luigi-brothership"]!, platform: "Nintendo Switch", badge: "Stars Pack" },
  { id: "hyrule-warriors-definitive-edition", title: "Hyrule Warriors: Definitive Edition", cover: switchCovers["hyrule-warriors-definitive-edition"]!, platform: "Nintendo Switch", badge: "Stars Pack" },
  { id: "hyrule-warriors-age-of-calamity", title: "Hyrule Warriors: Age of Calamity", cover: switchCovers["hyrule-warriors-age-of-calamity"]!, platform: "Nintendo Switch", badge: "Stars Pack" },
  { id: "the-legend-of-zelda-echoes-of-wisdom", title: "The Legend of Zelda: Echoes of Wisdom", cover: switchCovers["the-legend-of-zelda-echoes-of-wisdom"]!, platform: "Nintendo Switch", badge: "Stars Pack" },
];

export const switchGames: Game[] = [...switchCurated, ...switchCatalog];
