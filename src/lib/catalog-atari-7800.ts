// Catálogo Atari 7800 importado de RAWG (19 jogos).
import { mkCatalog } from "./catalog-shared";
const rows: [string, string, boolean?, number?][] = [
["Ninja Golf", "https://raw.githubusercontent.com/libretro-thumbnails/Atari_-_7800/master/Named_Boxarts/Ninja%20Golf%20%28USA%29.png", false],
["Pete Rose Baseball", "https://raw.githubusercontent.com/libretro-thumbnails/Atari_-_7800/master/Named_Boxarts/Pete%20Rose%20Baseball%20%28USA%29.png", false],
["Double Dragon", "https://images.igdb.com/igdb/image/upload/t_1080p/co7ktb.jpg", false],
["Rampage", "https://images.launchbox-app.com/1617184f-0fe3-49ae-817b-d629d72e3fc4.jpg", false],
["Ikari Warriors (1986)", "https://images.launchbox-app.com/155deb44-7565-4085-8b1c-a91541895d20.jpg", false],
["Klax", "https://images.launchbox-app.com/7a1d3eff-5ebe-4f86-8e05-b5a2c740f60a.png", false],
["Tower Toppler (Nebulus)", "https://cdn.thegamesdb.net/images/thumb/boxart/front/4907-1.jpg", false],
["Ace of Aces", "https://raw.githubusercontent.com/libretro-thumbnails/Atari_-_7800/master/Named_Boxarts/Ace%20of%20Aces%20%28USA%29.png", false],
["Alien Brigade", "https://images.launchbox-app.com/52081bda-3ee8-4a46-8e72-7921127c879e.jpg", false],
["Xenophobe", "https://images.launchbox-app.com/4bb5456c-ad0e-4cb8-9ede-bac1dba5951e.png", false],
["Mean 18", "https://media.rawg.io/media/resize/640/-/screenshots/f2d/f2dd8ce400fc580f98fa2bb980d7b262.jpg", true],
["Nebulus", "https://images.launchbox-app.com/81bb7915-3935-4316-8ce0-528bd307ead6.jpg", false],
["Basketbrawl", "https://images.igdb.com/igdb/image/upload/t_cover_big_2x/co323c.jpg", false],
["Midnight Mutants", "https://images.launchbox-app.com/b900d458-a124-4185-8632-a3b518c5d426.jpg", false],
["Demoniak", "https://images.igdb.com/igdb/image/upload/t_cover_big_2x/kgehi5aukvkzeq1i0hap.jpg", false],
["Scrapyard Dog", "https://images.igdb.com/igdb/image/upload/t_720p/ar23r8.png", false],
["Super Skateboardin' (1988)", "https://images.launchbox-app.com/3eb4c0c6-9af5-4c42-b1d2-f24690329a4c.png", false],
["Fatal Run (1990)", "https://retrocollection.s3.fr-par.scw.cloud/media-pool/019eb5cb-acb0-716e-a6d6-8c1939157b7e/0aab6829-f6e9-4a9f-a130-ba251c407a21.png", false],
["Motor Psycho", "https://raw.githubusercontent.com/libretro-thumbnails/Atari_-_7800/master/Named_Boxarts/Motor%20Psycho%20%28USA%29.png", false],
];
export const catalog = mkCatalog(rows, "Atari 7800", "retro8", true);
