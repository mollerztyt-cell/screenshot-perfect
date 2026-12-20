// Catálogo Atari 7800 importado de RAWG (19 jogos).
import { mkCatalog } from "./catalog-shared";
const rows: [string, string][] = [
["Ninja Golf", "https://media.rawg.io/media/resize/640/-/screenshots/d2d/d2d987845cb3b1f6dfcc49760c3b7246.jpg"],
["Pete Rose Baseball", "https://media.rawg.io/media/resize/640/-/screenshots/c69/c6936019b8ebea076c2f9cce902ad281.jpg"],
["Double Dragon", "https://media.rawg.io/media/resize/640/-/games/950/95072fc0c187fbb2c8c5855767d8c90b.jpg"],
["Rampage", "https://media.rawg.io/media/resize/640/-/screenshots/b12/b12ed274eed80e4aced37badf228d1cf.jpg"],
["Ikari Warriors (1986)", "https://media.rawg.io/media/resize/640/-/games/e9d/e9d2b6f855998ee10cb60ff859b61f06.jpg"],
["Klax", "https://media.rawg.io/media/resize/640/-/screenshots/5b6/5b6ec7dd56258b329c1a4704e1ded54a.jpg"],
["Tower Toppler (Nebulus)", "https://media.rawg.io/media/resize/640/-/screenshots/4be/4be4b7a9ccf9169081b6a07f79ef25cd.jpg"],
["Ace of Aces", "https://media.rawg.io/media/resize/640/-/screenshots/e0d/e0d999de997aa8e53354000f90129780.jpg"],
["Alien Brigade", "https://media.rawg.io/media/resize/640/-/screenshots/caa/caa0d5eacbf96f2a018f06be3642aded.jpg"],
["Xenophobe", "https://media.rawg.io/media/resize/640/-/screenshots/13e/13e9cf97921ab7f17eb8f070f9fd5d9d.jpg"],
["Mean 18", "https://media.rawg.io/media/resize/640/-/screenshots/f2d/f2dd8ce400fc580f98fa2bb980d7b262.jpg"],
["Nebulus", "https://media.rawg.io/media/resize/640/-/screenshots/21c/21c364cfa935e40082288b146983501b.jpg"],
["Basketbrawl", "https://media.rawg.io/media/resize/640/-/screenshots/322/322e9f1cd6494941b4e743e8fd35de57.jpg"],
["Midnight Mutants", "https://media.rawg.io/media/resize/640/-/screenshots/86c/86cff81265acd48c54b29f0a06ed8b98.jpg"],
["Demoniak", "https://media.rawg.io/media/resize/640/-/screenshots/593/59341348ab1766f731020d1482c2c7ed.jpg"],
["Scrapyard Dog", "https://media.rawg.io/media/resize/640/-/games/456/456bf61ee4b630ebef5bf02e7561e879.jpg"],
["Super Skateboardin' (1988)", "https://media.rawg.io/media/resize/640/-/screenshots/b64/b64a20ddbf94b4b6674265e180ef1148.jpg"],
["Fatal Run (1990)", "https://media.rawg.io/media/resize/640/-/screenshots/972/9729b28ae21ed42edf5d2e6f4febf425.jpg"],
["Motor Psycho", "https://media.rawg.io/media/resize/640/-/screenshots/611/611709f65c5decb49a16de1c82c427dc.jpg"],
];
export const catalog = mkCatalog(rows, "Atari 7800", "retro8", true);
