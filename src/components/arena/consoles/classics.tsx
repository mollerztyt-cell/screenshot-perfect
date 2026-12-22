import type { Game } from "@/lib/data";

/**
 * Os clássicos de cada console, na ordem em que aparecem no palco e na
 * vitrine. Pra trocar, use o título igual ao do catálogo. Título que não
 * existir é pulado, e o resto é completado com o começo do catálogo.
 */
const CLASSICS: Record<string, string[]> = {
  "PlayStation 2": [
    "God of War II",
    "Grand Theft Auto: San Andreas",
    "Resident Evil 4",
    "Shadow of the Colossus",
    "Need for Speed: Most Wanted",
    "Dragon Ball Z: Budokai Tenkaichi 3",
    "Bully",
    "Black",
    "Guitar Hero III: Legends of Rock",
    "Metal Gear Solid 3: Snake Eater",
  ],
  PlayStation: [
    "Crash Bandicoot 3: Warped",
    "Resident Evil 2",
    "Metal Gear Solid",
    "Gran Turismo 2",
    "Tekken 3",
    "Final Fantasy VII",
    "Tony Hawk's Pro Skater 2",
    "Castlevania: Symphony of the Night",
    "Silent Hill",
    "Driver",
  ],
  "PlayStation 3": [
    "The Last of Us",
    "God of War III",
    "Grand Theft Auto V",
    "Uncharted 2: Among Thieves",
    "Red Dead Redemption",
    "Metal Gear Solid 4: Guns of the Patriots",
    "LittleBigPlanet",
  ],
  "PlayStation 4": [
    "God of War",
    "Bloodborne",
    "The Last of Us Part II",
    "Red Dead Redemption 2",
    "Marvel's Spider-Man",
    "Uncharted 4: A Thief's End",
    "Horizon Zero Dawn",
  ],
  "PlayStation 5": [
    "God of War: Ragnarök",
    "Demon's Souls",
    "Marvel's Spider-Man 2",
    "Astro Bot",
    "Ratchet & Clank: Rift Apart",
    "Elden Ring",
    "Returnal",
  ],
  PSP: [
    "God of War: Chains of Olympus",
    "God of War: Ghost of Sparta",
    "Grand Theft Auto: Vice City Stories",
    "Tekken 6 (PSP)",
    "Metal Gear Solid: Peace Walker",
    "Daxter",
    "Crisis Core: Final Fantasy VII",
  ],
  Xbox: [
    "Halo 2",
    "Halo: Combat Evolved",
    "Fable",
    "Ninja Gaiden",
    "Star Wars: Knights of the Old Republic",
    "Grand Theft Auto: San Andreas",
    "Burnout 3: Takedown",
  ],
  "Xbox 360": [
    "Gears of War",
    "Halo 3",
    "Grand Theft Auto V",
    "Red Dead Redemption",
    "Left 4 Dead 2",
    "Mass Effect 2",
    "Forza Horizon",
  ],
  "Xbox One": [
    "Forza Horizon 4",
    "Halo 5: Guardians",
    "Gears 5",
    "Red Dead Redemption 2",
    "Sea of Thieves",
    "Ori and the Blind Forest: Definitive Edition",
    "Cuphead",
  ],
  "Xbox Series": [
    "Halo Infinite",
    "Forza Horizon 5",
    "Starfield",
    "Elden Ring",
    "Hi-Fi RUSH",
    "Senua's Saga: Hellblade II",
  ],
  "Super Nintendo": [
    "Super Mario World",
    "The Legend of Zelda: A Link to the Past",
    "Donkey Kong Country 2: Diddy's Kong Quest",
    "Top Gear",
    "Street Fighter II Turbo: Hyper Fighting",
    "Super Metroid",
    "Chrono Trigger",
    "International Superstar Soccer Deluxe",
    "Super Mario Kart",
  ],
  NES: [
    "Super Mario Bros. 3",
    "The Legend of Zelda",
    "Contra",
    "Mega Man 2",
    "Metroid",
    "Castlevania",
    "Duck Hunt",
  ],
  "Nintendo 64": [
    "The Legend of Zelda: Ocarina of Time",
    "Super Mario 64",
    "GoldenEye 007",
    "Mario Kart 64",
    "Super Smash Bros.",
    "Banjo-Kazooie",
    "Star Fox 64",
    "Donkey Kong 64",
  ],
  GameCube: [
    "Resident Evil 4",
    "Super Smash Bros. Melee",
    "The Legend of Zelda: The Wind Waker",
    "Metroid Prime",
    "Mario Kart: Double Dash",
    "Luigi's Mansion",
    "Super Mario Sunshine",
  ],
  Wii: [
    "Super Mario Galaxy",
    "Wii Sports",
    "Mario Kart Wii",
    "The Legend of Zelda: Twilight Princess",
    "Super Smash Bros. Brawl",
    "New Super Mario Bros. Wii",
    "Donkey Kong Country Returns",
  ],
  "Wii U": [
    "Super Mario 3D World",
    "Mario Kart 8",
    "The Legend of Zelda: Breath of the Wild",
    "Super Smash Bros. Wii U",
    "Splatoon",
    "Bayonetta 2",
  ],
  "Nintendo DS": [
    "New Super Mario Bros.",
    "Mario Kart DS",
    "Pokémon HeartGold, SoulSilver",
    "Pokémon Platinum",
    "The Legend of Zelda: Phantom Hourglass",
    "Grand Theft Auto: Chinatown Wars",
  ],
  "Nintendo 3DS": [
    "The Legend of Zelda: A Link Between Worlds",
    "Super Mario 3D Land",
    "Mario Kart 7",
    "Pokémon X, Y",
    "Animal Crossing: New Leaf",
    "Luigi's Mansion: Dark Moon",
    "Fire Emblem Awakening",
  ],
  "Game Boy Advance": [
    "Pokemon: Emerald Version (GBA)",
    "Pokémon FireRed Version",
    "The Legend of Zelda: The Minish Cap",
    "Metroid Fusion",
    "Castlevania: Aria of Sorrow",
    "Mario Kart: Super Circuit",
    "Mega Man Zero",
  ],
  "Game Boy": [
    "Super Mario Land",
    "Pokémon Red Version",
    "Pokémon Yellow Version: Special Pikachu Edition",
    "The Legend of Zelda: Link's Awakening",
    "Kirby's Dream Land",
    "Donkey Kong",
  ],
  "Game Boy Color": [
    "Pokémon Crystal Version",
    "Pokémon Gold Version",
    "The Legend of Zelda: Oracle of Seasons",
    "The Legend of Zelda: Oracle of Ages",
    "Super Mario Bros. Deluxe",
    "Wario Land 3",
  ],
  "Mega Drive": [
    "Sonic The Hedgehog 2",
    "Streets of Rage 2",
    "Mortal Kombat II",
    "Golden Axe",
    "Sonic 3",
    "Altered Beast",
    "Street Fighter II' Special Champion Edition",
    "Castle of Illusion Starring Mickey Mouse",
  ],
  "Sega Saturn": [
    "Virtua Fighter 2",
    "Sega Rally Championship",
    "NiGHTS into Dreams...",
    "Panzer Dragoon",
    "Daytona USA",
  ],
  Dreamcast: [
    "Sonic Adventure",
    "Shenmue",
    "Crazy Taxi",
    "Soulcalibur",
    "Jet Set Radio",
    "Resident Evil - Code - Veronica",
    "Marvel vs. Capcom 2",
  ],
};

/** "Resident Evil 4 (2005)" vira nome e ano separados, como na caixa. */
export function splitTitle(title: string): { name: string; year: string | null } {
  const match = title.match(/^(.*\S)\s*\(((?:19|20)\d\d)\)$/);
  return match ? { name: match[1] ?? title, year: match[2] ?? null } : { name: title, year: null };
}

/** Título sem acento, pontuação, "the" nem ano entre parênteses. */
function titleKey(title: string): string {
  return title
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s*\((19|20)\d\d\)\s*$/, "")
    .replace(/['’]/g, "")
    .replace(/&|\band\b/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/^the /, "");
}

/** "God of War II" e "God of War: Ghost of Sparta" são da mesma série. */
export function seriesKey(title: string): string {
  const head = title.split(/[:(]| - /)[0] ?? title;
  return titleKey(head).replace(/\s+(\d+|[ivx]+)(\s.*)?$/, "");
}

export function classicsOf(title: string, games: Game[], limit: number): Game[] {
  const byKey = new Map<string, Game>();
  for (const game of games) {
    const key = titleKey(game.title);
    if (!byKey.has(key)) byKey.set(key, game);
  }
  const picked = (CLASSICS[title] ?? [])
    .map((name) => byKey.get(titleKey(name)))
    .filter((game): game is Game => Boolean(game))
    .slice(0, limit);
  // Completa sem repetir série: senão vira uma fileira só de Mario.
  const series = new Set(picked.map((game) => seriesKey(game.title)));
  for (const game of games) {
    if (picked.length >= limit) break;
    const key = seriesKey(game.title);
    if (picked.includes(game) || series.has(key)) continue;
    series.add(key);
    picked.push(game);
  }
  return picked;
}

export function sameSeries(games: Game[], game: Game, limit = 6): Game[] {
  const key = seriesKey(game.title);
  if (key.length < 4) return [];
  return games
    .filter((other) => {
      if (other.id === game.id) return false;
      const otherKey = seriesKey(other.title);
      return otherKey === key || otherKey.startsWith(`${key} `);
    })
    .slice(0, limit);
}
