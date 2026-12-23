import { useEffect, useState } from "react";
import Image from "@/components/arena/image";

/** Contagem real dos catálogos (84 consoles), sem divisão inventada. */
export const CATALOG_GAMES = 29483;
export const CATALOG_CONSOLES = 84;

/** cropTop corta a faixa do console do topo da capa (mesmo truque dos
 *  catálogos), sem trocar a arte. Parede só de jogos famosos: capas reais dos catálogos, uma por
 *  franquia de cada lado (nada de cinco God of War/Horizon/Mario). */
export const STARS_COVERS = [
  { name: "Grand Theft Auto VI", src: "https://s3.gamescribe.ru/low/068a6ce7-62d8-5bbf-8a72-20868c4fee4d.webp" },
  { name: "God of War: Ragnarök", src: "https://images.milledcdn.com/2024-09-11/DLFpK8Pg62UOPhFq/f7f9YbMSF49V.jpeg" },
  { name: "The Last of Us Part I", src: "https://images.igdb.com/igdb/image/upload/t_cover_big/coa1gq.jpg" },
  { name: "Elden Ring", src: "https://games.gg/cdn-cgi/image/width=540,quality=75,format=auto,fit=scale-down,metadata=none,onerror=redirect/https://assets.games.gg/elden_ring_shadow_of_the_erdtree_cover_213f324e5e.png" },
  { name: "Marvel's Spider-Man 2", src: "https://imgcdn1.nexarda.com/uploads/handler.gz?compress=v1&width=492&height=660&fit=cover&padding=0&bg=&url=https%3A%2F%2Fimgcdn1.nexarda.com%2Fuploads%2F-%2F2023%2F1697389855-61ca2dd629d7581e71fd37b83f21124c01f123e9b5d7523e6bbf1a8c5b5219c1.png&default=nexarda.game.cover" },
  { name: "The Legend of Zelda: Tears of the Kingdom", src: "https://gamingbolt.com/wp-content/uploads/2022/09/the-legend-of-zelda-tears-of-the-kingdom-box-image.jpg", cropTop: 0.1 },
  { name: "Mario Kart 8 Deluxe", src: "https://images.igdb.com/igdb/image/upload/t_cover_big_2x/co213p.jpg" },
  { name: "Minecraft", src: "https://juegosdigitalesmexico.mx/files/images/productos/1721848365-minecraft-nintendo-switch-0.webp", cropTop: 0.1 },
  { name: "EA Sports FC 26", src: "https://media.senscritique.com/media/000022986873/300/ea_sports_fc_26.jpg" },
  { name: "Call of Duty: Modern Warfare III", src: "https://image.api.playstation.com/vulcan/ap/rnd/202308/1722/8b4df0f3e192f13a52467db07ce7e4efb1238da647ed89de.jpg", cropTop: 0.08 },
  { name: "Resident Evil 4", src: "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/254700/library_600x900.jpg?t=1768960618" },
  { name: "The Witcher 3: Wild Hunt", src: "https://images.igdb.com/igdb/image/upload/t_1080p/co1wyy.jpg" },
  { name: "Cyberpunk 2077", src: "https://m.media-amazon.com/images/M/MV5BZWYyNDRkNzAtOTI0Ny00NDQwLWE5M2YtMWFiZDdmMDc4MmQ0XkEyXkFqcGc@._V1_FMjpg_UX1000_.jpg" },
  { name: "Red Dead Redemption 2", src: "https://cdn.mall.adeptmind.ai/https%253A%252F%252Fmedia.gamestop.com%252Fi%252Fgamestop%252F10162941-11098169_large.webp" },
  { name: "Hogwarts Legacy", src: "https://magyaritasok.hu/cover/hogwarts-legacy/poster.jpg?v=25cf10de" },
  { name: "Halo Infinite", src: "https://d1lss44hh2trtw.cloudfront.net/assets/editorial/2020/07/haloart.jpg" },
  { name: "Forza Horizon 5", src: "https://gamegator.net/_next/image?url=https%3A%2F%2Fimages.gamegator.net%2Fco45k6&w=640&q=75", cropTop: 0.03 },
  { name: "Gran Turismo 7", src: "https://image.api.playstation.com/vulcan/ap/rnd/202109/1321/3mjMyRiJaq8lw1EFWiTCUJRV.png" },
  { name: "Horizon Forbidden West", src: "https://res.cloudinary.com/dx68u9q6u/image/fetch/f_auto,q_auto:eco,c_fill,w_440,h_660/https://cdn.sharpify.com.br/sharpify-public/b9a5972e-cf3d-4125-aa74-6b2274fde0bc.png" },
  { name: "Ghost of Tsushima", src: "https://images.igdb.com/igdb/image/upload/t_cover_big/co2crj.jpg" },
  { name: "Final Fantasy VII Rebirth", src: "https://img.game8.co/3845161/450d990dae5b50245edf0890670e2912.png/original" },
  { name: "Persona 5 Royal", src: "https://media.retro.gold/Nintendo_-_Nintendo_Switch/Named_Boxarts/persona_5_royal.png", cropTop: 0.085 },
  { name: "Street Fighter 6", src: "https://www.global-esports.news/wp-content/uploads/2023/05/Street-Fighter-6-1-jpg-7.webp" },
  { name: "Mortal Kombat 1", src: "https://cdn.mobygames.com/covers/17628678-mortal-kombat-1-xbox-series-front-cover.png" },
  { name: "Tekken 8", src: "https://images.igdb.com/igdb/image/upload/t_cover_big/co7lbb.png" },
  { name: "Diablo IV", src: "https://imgs.youpick.best/ranking-images/what-is-the-best-diablo-game/diablo-iv-2023-iLJQbZ.jpg", cropTop: 0.06 },
  { name: "Starfield", src: "https://images.igdb.com/igdb/image/upload/t_1080p/co39vv.webp" },
  { name: "Alan Wake 2", src: "https://images.igdb.com/igdb/image/upload/t_cover_big/co6jar.jpg" },
  { name: "Silent Hill 2", src: "https://imgcdn1.nexarda.com/uploads/handler.gz?compress=v1&width=492&height=660&fit=cover&padding=0&bg=&url=https%3A%2F%2Fimgcdn1.nexarda.com%2Fuploads%2F-%2F2022%2F1667159477-91de4958237c623600518d8ecc56a83d95ffaffd8dcb778ea672e8a7fb6022ff.png&default=nexarda.game.cover" },
  { name: "Black Myth: Wukong", src: "https://images.igdb.com/igdb/image/upload/t_cover_big/co8h3y.jpg" },
  { name: "Astro Bot", src: "https://cdn2.steamgriddb.com/grid/867d1abc6b70c6e55070b1bdab4cf2dd.png" },
  { name: "Helldivers 2", src: "https://cdn2.steamgriddb.com/grid/88804947ad9f43ab446f7ed938060ef8.jpg" },
  { name: "Animal Crossing: New Horizons", src: "https://assets.nintendo.com/image/upload/c_fill,g_center,w_600,h_900,f_jpg/q_auto/store/software/switch/70010000027619/9989957eae3a6b545194c42fec2071675c34aadacd65e6b33fdfe7b3b6a86c3a" },
  { name: "Splatoon 3", src: "https://romslab.com/wp-content/uploads/2022/08/Splatoon-3-Switch-NSP-Free-Download-Romslab-1.png", cropTop: 0.085 },
  { name: "Luigi's Mansion 3", src: "https://images.igdb.com/igdb/image/upload/t_1080p/co22a9.jpg" },
  { name: "Donkey Kong Bananza", src: "https://retroislandny.com/cdn/shop/files/Donkey-Kong-Bananza---Nintendo-Switch-2.jpg?v=1752174167", cropTop: 0.095 },
];
export const EXPAND_COVERS = [
  { name: "Grand Theft Auto: San Andreas", src: "https://raw.githubusercontent.com/libretro-thumbnails/Microsoft_-_Xbox/master/Named_Boxarts/Grand%20Theft%20Auto%20-%20San%20Andreas%20%28USA%29%20%28En%2CEs%29.png", cropTop: 0.09 },
  { name: "God of War II", src: "https://raw.githubusercontent.com/libretro-thumbnails/Sony_-_PlayStation_2/master/Named_Boxarts/God%20of%20War%20II%20%28USA%29.png", cropTop: 0.09 },
  { name: "The Legend of Zelda: Ocarina of Time (1998)", src: "https://images.igdb.com/igdb/image/upload/t_cover_big_2x/cocv5r.webp" },
  { name: "Super Mario 64", src: "https://images.igdb.com/igdb/image/upload/t_cover_big_2x/co721v.jpg" },
  { name: "Sonic the Hedgehog", src: "https://raw.githubusercontent.com/libretro-thumbnails/Sega_-_Mega_Drive_-_Genesis/master/Named_Boxarts/Sonic%20The%20Hedgehog%20%28USA%2C%20Europe%29%20%28Sonic%20Classic%20Collection%29.png", cropTop: 0.085 },
  { name: "Pokémon Emerald", src: "https://raw.githubusercontent.com/libretro-thumbnails/Nintendo_-_Game_Boy_Advance/master/Named_Boxarts/Pokemon%20-%20Emerald%20Version%20%28USA%2C%20Europe%29.png" },
  { name: "Final Fantasy VII (1997)", src: "https://raw.githubusercontent.com/libretro-thumbnails/Sony_-_PlayStation/master/Named_Boxarts/Final%20Fantasy%20VII%20%28USA%29%20%28Disc%201%29.png" },
  { name: "Metal Gear Solid", src: "https://raw.githubusercontent.com/libretro-thumbnails/Sony_-_PlayStation/master/Named_Boxarts/Metal%20Gear%20Solid%20%28USA%29%20%28Disc%201%29.png" },
  { name: "Shadow of the Colossus", src: "https://images.igdb.com/igdb/image/upload/t_cover_big/co272w.jpg" },
  { name: "Gran Turismo 4", src: "https://raw.githubusercontent.com/libretro-thumbnails/Sony_-_PlayStation_2/master/Named_Boxarts/Gran%20Turismo%204%20%28USA%2C%20Canada%29%20%28v1.01%29.png", cropTop: 0.085 },
  { name: "Super Smash Bros. Melee", src: "https://raw.githubusercontent.com/libretro-thumbnails/Nintendo_-_GameCube/master/Named_Boxarts/Super%20Smash%20Bros.%20Melee%20%28USA%29%20%28En%2CJa%29%20%28Rev%201%29.png", cropTop: 0.1 },
  { name: "Halo 2", src: "https://raw.githubusercontent.com/libretro-thumbnails/Microsoft_-_Xbox/master/Named_Boxarts/Halo%202%20%28USA%29%20%28Multiplayer%20Alpha%29.png", cropTop: 0.11 },
  { name: "Half-Life 2", src: "https://raw.githubusercontent.com/libretro-thumbnails/Microsoft_-_Xbox/master/Named_Boxarts/Half-Life%202%20%28USA%2C%20Europe%29%20%28En%2CFr%2CDe%2CEs%2CIt%29.png", cropTop: 0.065 },
  { name: "Doom", src: "https://images.launchbox-app.com/r2_dd12c8af-8848-48e7-bee1-b99549a3788c.png" },
  { name: "Chrono Trigger", src: "https://images.igdb.com/igdb/image/upload/t_cover_big/co3plw.png" },
  { name: "Super Metroid", src: "https://images.igdb.com/igdb/image/upload/t_1080p_2x/co5osy.webp" },
  { name: "Castlevania: Symphony of the Night", src: "https://images.igdb.com/igdb/image/upload/t_cover_big_2x/coa6if.jpg" },
  { name: "Devil May Cry", src: "https://ilarge.lisimg.com/image/787161/740full-devil-may-cry-artwork.jpg" },
  { name: "Kingdom Hearts", src: "https://images.igdb.com/igdb/image/upload/t_1080p/co1tpy.jpg" },
  { name: "Persona 4", src: "https://raw.githubusercontent.com/libretro-thumbnails/Sony_-_PlayStation_2/master/Named_Boxarts/Shin%20Megami%20Tensei%20-%20Persona%204%20%28USA%29.png", cropTop: 0.09 },
  { name: "Bully", src: "https://image.api.playstation.com/vulcan/ap/rnd/202408/0702/9281dda80c565177b9db7c17ed47514eeccae1ba88b44b95.jpg" },
  { name: "Guitar Hero III: Legends of Rock", src: "https://glaciergames.at/cdn/shop/files/60721_guitar_hero_iii_legends_of_rock_512x772.png?v=1726678828", cropTop: 0.075 },
  { name: "Tony Hawk's Pro Skater 2", src: "https://images.igdb.com/igdb/image/upload/t_cover_big_2x/co6t5s.webp" },
  { name: "Need for Speed: Most Wanted", src: "https://images.igdb.com/igdb/image/upload/t_cover_big_2x/co20a5.webp" },
  { name: "Crash Bandicoot", src: "https://images.igdb.com/igdb/image/upload/t_cover_big/co1v62.png" },
  { name: "Spyro the Dragon", src: "https://images.igdb.com/igdb/image/upload/t_cover_big/cob92j.jpg" },
  { name: "Donkey Kong Country", src: "https://images.fyndvi.com/v1/7e0481275fa95e68b6c24b68120c17c8ca79289ccf9c5ab6800ffc3c791844a9.png", cropTop: 0.1 },
  { name: "Street Fighter II: The World Warrior (1991)", src: "https://images.launchbox-app.com/67e0052e-eea7-4819-83ad-7d83997584d0.png" },
  { name: "Mortal Kombat II", src: "https://raw.githubusercontent.com/libretro-thumbnails/Sega_-_Saturn/master/Named_Boxarts/Mortal%20Kombat%20II%20%28USA%29.png" },
  { name: "Mega Man X (1993)", src: "https://images.igdb.com/igdb/image/upload/t_cover_big_2x/co3z0b.jpg" },
  { name: "EarthBound", src: "https://freebie.games/wp-content/uploads/2023/07/EarthBound.png", cropTop: 0.14 },
  { name: "Kirby Super Star", src: "https://images.launchbox-app.com/r2_4135a833-1afc-403a-82a6-a4f3e73898a5.png" },
  { name: "F-Zero GX", src: "https://raw.githubusercontent.com/libretro-thumbnails/Nintendo_-_GameCube/master/Named_Boxarts/F-Zero%20GX%20%28USA%29.png", cropTop: 0.09 },
  { name: "The Warriors", src: "https://raw.githubusercontent.com/libretro-thumbnails/Sony_-_PlayStation_Portable/master/Named_Boxarts/Warriors%2C%20The%20%28Europe%29.png", cropTop: 0.045 },
  { name: "Dragon Ball Z: Budokai Tenkaichi 3", src: "https://raw.githubusercontent.com/libretro-thumbnails/Nintendo_-_Wii/master/Named_Boxarts/Dragon%20Ball%20Z_%20Budokai%20Tenkaichi%203%20%28USA%29.png", cropTop: 0.09 },
  { name: "Dragon Quest VIII: Journey of the Cursed King", src: "https://images.igdb.com/igdb/image/upload/t_cover_big_2x/co2xc0.jpg" },
];

/** Cada coluna tem suas próprias capas: nenhum jogo se repete na parede.
 *  A lista só duplica pra fechar o loop (12 capas antes de repetir,
 *  bem mais do que cabe na tela de uma vez). */
function CoverColumn({ covers }: { covers: { name: string; src: string; cropTop?: number }[] }) {
  const list = covers;
  return (
    <div className="ls-exp-col" aria-hidden="true">
      <div className="ls-exp-track">
        {[...list, ...list].map((cover, i) => (
          <span key={i} className="ls-exp-cover" data-big={i % 4 === 0 ? "" : undefined}>
            <Image
              src={cover.src}
              alt=""
              cover
              draggable={false}
              style={
                cover.cropTop
                  ? {
                      transform: `scale(${1 / (1 - cover.cropTop)}) translateY(${-cover.cropTop * 50}%)`,
                    }
                  : undefined
              }
            />
          </span>
        ))}
      </div>
    </div>
  );
}

/** Fundo: parede de capas andando devagar, destaques maiores. */
export function ExpansionsScene() {
  return (
    <div className="ls-scene ls-exp-scene" aria-hidden="true">
      <div className="ls-exp-half ls-exp-stars">
        {[0, 1, 2].map((col) => (
          <CoverColumn key={col} covers={STARS_COVERS.filter((_, i) => i % 3 === col)} />
        ))}
      </div>
      <div className="ls-exp-half ls-exp-expand">
        {[0, 1, 2].map((col) => (
          <CoverColumn key={col} covers={EXPAND_COVERS.filter((_, i) => i % 3 === col)} />
        ))}
      </div>
    </div>
  );
}

/** Número sobe até o total real ao abrir a tela. */
export function CatalogCount() {
  const [value, setValue] = useState(0);
  useEffect(() => {
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / 1400);
      setValue(Math.round(CATALOG_GAMES * (1 - (1 - t) ** 3)));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);
  return (
    <p className="ls-exp-count" role="status">
      <strong>{value.toLocaleString("pt-BR")}</strong> jogos · {CATALOG_CONSOLES} consoles
    </p>
  );
}

/** Os dois pacotes: passar o mouse/foco cresce um e escurece o outro. */
export function ExpansionPacks() {
  return (
    <div className="ls-exp-packs">
      <article tabIndex={0} className="ls-exp-pack" data-pack="stars">
        <h3>Stars Pack</h3>
        <p>Os jogos de PC que acabaram de sair e os que todo mundo está jogando.</p>
      </article>
      <article tabIndex={0} className="ls-exp-pack" data-pack="expand">
        <h3>Expand</h3>
        <p>Os clássicos de PS2, Wii, PS1, Xbox, PSP, GameCube e mais, todos de uma vez.</p>
      </article>
    </div>
  );
}
