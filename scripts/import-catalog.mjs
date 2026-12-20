// Importa o catálogo de um console da RAWG e gera src/lib/catalog-<slug>.ts
// Uso: RAWG_API_KEY=... node scripts/import-catalog.mjs switch
// A chave nunca vai pro repositório: ela só existe no ambiente de quem importa.
import { writeFileSync } from "node:fs";

const PLATFORMS = {
  switch: { rawgId: 7, title: "Nintendo Switch" },
  ps5: { rawgId: 187, title: "PlayStation 5" },
  "xbox-series": { rawgId: 186, title: "Xbox Series" },
  ps4: { rawgId: 18, title: "PlayStation 4" },
  "xbox-one": { rawgId: 1, title: "Xbox One" },
  ps3: { rawgId: 16, title: "PlayStation 3" },
  "xbox-360": { rawgId: 14, title: "Xbox 360" },
  ps2: { rawgId: 15, title: "PlayStation 2" },
  ps1: { rawgId: 27, title: "PlayStation" },
  psp: { rawgId: 17, title: "PSP" },
  "wii-u": { rawgId: 10, title: "Nintendo Wii U" },
  wii: { rawgId: 11, title: "Nintendo Wii" },
  "3ds": { rawgId: 8, title: "Nintendo 3DS" },
  ds: { rawgId: 9, title: "Nintendo DS" },
  gamecube: { rawgId: 105, title: "Nintendo GameCube" },
  n64: { rawgId: 83, title: "Nintendo 64" },
  snes: { rawgId: 79, title: "Super Nintendo" },
  nes: { rawgId: 49, title: "Nintendinho" },
  gba: { rawgId: 24, title: "Game Boy Advance" },
  gbc: { rawgId: 43, title: "Game Boy Color" },
  gb: { rawgId: 26, title: "Game Boy" },
  "mega-drive": { rawgId: 167, title: "Mega Drive" },
  dreamcast: { rawgId: 106, title: "Dreamcast" },
  saturn: { rawgId: 107, title: "Sega Saturn" },
};

const slug = process.argv[2];
const platform = PLATFORMS[slug];
const key = process.env.RAWG_API_KEY;
if (!platform || !key) {
  console.error("Uso: RAWG_API_KEY=... node scripts/import-catalog.mjs <" + Object.keys(PLATFORMS).join("|") + ">");
  process.exit(1);
}

const games = [];
let url = `https://api.rawg.io/api/games?key=${key}&platforms=${platform.rawgId}&ordering=-added&page_size=40`;
while (url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`RAWG ${res.status}`);
  const data = await res.json();
  for (const g of data.results) {
    if (!g.background_image || !g.released) continue;
    games.push({ id: g.slug, title: g.name, cover: g.background_image, platform: platform.title, badge: "Stars Pack" });
  }
  url = data.next;
  console.log(games.length, "jogos…");
}

const out = `// Catálogo ${platform.title} importado da RAWG em ${new Date().toISOString().slice(0, 10)} (${games.length} jogos, só visual).\n` +
  `import type { Game } from "./data";\n\nexport const ${slug.replace(/-([a-z0-9])/g, (_, c) => c.toUpperCase())}Catalog: Game[] = ${JSON.stringify(games, null, 1)};\n`;
writeFileSync(new URL(`../src/lib/catalog-${slug}.ts`, import.meta.url), out);
console.log("OK:", games.length, "jogos -> src/lib/catalog-" + slug + ".ts");
