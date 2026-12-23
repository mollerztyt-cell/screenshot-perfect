import { useEffect, useState } from "react";
import Image from "@/components/arena/image";

/** Contagem real dos catálogos (84 consoles), sem divisão inventada. */
export const CATALOG_GAMES = 29483;
export const CATALOG_CONSOLES = 84;

/** Capas reais dos catálogos (PS5 de um lado, clássicos do outro). */
export const STARS_COVERS = [
  "https://images.milledcdn.com/2024-09-11/DLFpK8Pg62UOPhFq/f7f9YbMSF49V.jpeg",
  "https://d1lss44hh2trtw.cloudfront.net/assets/editorial/2020/07/haloart.jpg",
  "https://images.igdb.com/igdb/image/upload/t_cover_big/coa1gq.jpg",
  "https://store-images.s-microsoft.com/image/apps.29856.14202278764680089.8e4c786a-0a1c-4737-a244-0bdfa34aab7b.64883cac-25a8-4715-a0dc-0dd42b0e5435?w=400&h=600",
  "https://gmedia.playstation.com/is/image/SIEPDC/campaign-horizon-zero-dawn-remastered-packshot-ps5-tw-22may25?$1200px--t$",
  "https://images.igdb.com/igdb/image/upload/t_1080p/co39vv.webp",
  "https://images.launchbox-app.com/aa95ffa3-06ae-4f4f-a125-9789eaa40115.png",
  "https://images.igdb.com/igdb/image/upload/t_1080p_2x/co8z06.webp",
  "https://images.launchbox-app.com/3eb1006a-690c-4a13-bae4-5f4345ecb2cd.png",
  "https://static0.gamerantimages.com/wordpress/wp-content/uploads/2026/08/the-witcher-3-wild-hunt-songs-of-the-past-tag-page-cover-art.jpg?q=49&fit=contain&w=480&dpr=2",
  "https://img.game8.co/3845161/450d990dae5b50245edf0890670e2912.png/original",
  "https://images.igdb.com/igdb/image/upload/t_cover_big/coab09.jpg",
  "https://media.retro.gold/Nintendo_-_Nintendo_Switch/Named_Boxarts/persona_5_royal.png",
  "https://gamegator.net/_next/image?url=https%3A%2F%2Fimages.gamegator.net%2Fco303u&w=640&q=75",
  "https://iwant.games/wp-content/uploads/metal-gear-solid-master-collection-2023-thumb-400x600.png",
  "https://images.igdb.com/igdb/image/upload/t_cover_big_2x/cob2d2.webp",
  "https://imgcdn1.nexarda.com/uploads/handler.gz?compress=v1&width=492&height=660&fit=cover&padding=0&bg=&url=https%3A%2F%2Fimgcdn1.nexarda.com%2Fuploads%2F-%2F2022%2F1667159477-91de4958237c623600518d8ecc56a83d95ffaffd8dcb778ea672e8a7fb6022ff.png&default=nexarda.game.cover",
  "https://imgproxy.eneba.games/mN4a_Ecv7BwgouK_u_AoFUG-B0HjsTrWSvqHWDs8ELc/rs:fit:300/ar:1/czM6Ly9wcm9kdWN0/cy5lbmViYS5nYW1l/cy9wcm9kdWN0cy83/ZmhwR3paZy1hT0Et/VkRXTWVQUG4tNFhN/SThFTWp3Y2VnMXlI/eHZ4Y2RjLmpwZw",
  "https://m.media-amazon.com/images/M/MV5BN2JjZTVkMmYtMGVmOC00YWMzLTgzMWYtNjcwNWVmNGM2MDQ5XkEyXkFqcGc@._V1_FMjpg_UX1000_.jpg",
  "https://img.lootbar.com/file/6a686caeecf6d686c319d1445iF0tl1y03",
  "https://images.gram.pl/game/uqaj20251212114030225soqr.jpg",
  "https://www.animeclick.it/immagini/videogame/Street_Fighter_6/cover/Street_Fighter_6-cover.jpg",
  "https://images.igdb.com/igdb/image/upload/t_cover_big/co9pul.jpg",
  "https://images.igdb.com/igdb/image/upload/t_cover_big/cobxm7.jpg",
  "https://images.igdb.com/igdb/image/upload/t_cover_big/co82qo.jpg",
  "https://images.igdb.com/igdb/image/upload/t_cover_big_2x/co8356.jpg",
  "https://www.pricerunner.se/categoryoffer/a1abfa3a3742363559767758e4be7edc.webp",
  "https://gam3s.gg/cdn-cgi/image/width=1920,quality=75,format=auto,fit=scale-down,metadata=none,onerror=redirect/https://assets.games.gg/elden_ring_shadow_of_the_erdtree_cover_213f324e5e.png",
  "https://cdn.mobygames.com/covers/17628678-mortal-kombat-1-xbox-series-front-cover.png",
  "https://m.media-amazon.com/images/M/MV5BY2YyOWE2ZWQtNDA1MS00NDQ2LWFmYWEtMDE4YWNjYTU4NzE5XkEyXkFqcGc@._V1_FMjpg_UX1000_.jpg",
  "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/2701660/library_600x900_2x.jpg?t=1758701968",
  "https://images.launchbox-app.com/r2_f90e4ac5-5f64-4835-a314-2d373afce734.jpg",
  "https://m.media-amazon.com/images/I/81MmGRPpH3L.jpg",
  "https://next-media.elkjop.com/image/dv_web_D1800010021385519/596563/new-tales-from-the-borderlands-pc-windows.jpg?w=640&q=75",
  "https://m.media-amazon.com/images/M/MV5BZWYyNDRkNzAtOTI0Ny00NDQwLWE5M2YtMWFiZDdmMDc4MmQ0XkEyXkFqcGc@._V1_FMjpg_UX1000_.jpg",
  "https://games.gg/cdn-cgi/image/width=1920,quality=75,format=auto,fit=scale-down,metadata=none,onerror=redirect/https://assets.games.gg/star_wars_zero_company_cover_e79522d412.webp",
];
export const EXPAND_COVERS = [
  "https://raw.githubusercontent.com/libretro-thumbnails/Sony_-_PlayStation_2/master/Named_Boxarts/Gran%20Turismo%204%20%28USA%2C%20Canada%29%20%28v1.01%29.png",
  "https://raw.githubusercontent.com/libretro-thumbnails/Nintendo_-_GameCube/master/Named_Boxarts/Super%20Mario%20Sunshine%20%28USA%29.png",
  "https://raw.githubusercontent.com/libretro-thumbnails/Nintendo_-_Wii/master/Named_Boxarts/Mario%20Kart%20Wii%20%28USA%29.png",
  "https://images.igdb.com/igdb/image/upload/t_cover_big/co7ve2.jpg",
  "https://cdn2.steamgriddb.com/grid/0d98926befdf0c51782d5abe931165ac.png",
  "https://cdn2.steamgriddb.com/file/sgdb-cdn/thumb/32e7f4e2c91abaf9f6a02b58f46f8156.jpg",
  "https://raw.githubusercontent.com/libretro-thumbnails/Sony_-_PlayStation_2/master/Named_Boxarts/Astro%20Boy%20-%20The%20Video%20Game%20%28USA%29%20%28En%2CFr%2CDe%2CEs%2CIt%29.png",
  "https://images.igdb.com/igdb/image/upload/t_cover_big/co83vd.png",
  "https://images.igdb.com/igdb/image/upload/t_cover_big/cobnx1.png",
  "https://images.igdb.com/igdb/image/upload/t_cover_big_2x/co29lg.jpg",
  "https://images.igdb.com/igdb/image/upload/t_1080p/ar694c.jpg",
  "https://raw.githubusercontent.com/libretro-thumbnails/Microsoft_-_Xbox/master/Named_Boxarts/Half-Life%202%20%28USA%2C%20Europe%29%20%28En%2CFr%2CDe%2CEs%2CIt%29.png",
  "https://images.igdb.com/igdb/image/upload/t_cover_big/co272w.jpg",
  "https://raw.githubusercontent.com/libretro-thumbnails/Nintendo_-_GameCube/master/Named_Boxarts/Legend%20of%20Zelda%2C%20The%20-%20Ocarina%20of%20Time%20_%20Master%20Quest%20%28USA%29.png",
  "https://raw.githubusercontent.com/libretro-thumbnails/Nintendo_-_Wii/master/Named_Boxarts/Pokemon%20Battle%20Revolution%20%28USA%29.png",
  "https://images.igdb.com/igdb/image/upload/t_cover_big/co1v62.png",
  "https://raw.githubusercontent.com/libretro-thumbnails/Sony_-_PlayStation_Portable/master/Named_Boxarts/WipEout%20Pure%20%28USA%29%20%28En%2CFr%2CEs%29%20%28v1.04%29.png",
  "https://raw.githubusercontent.com/libretro-thumbnails/Microsoft_-_Xbox/master/Named_Boxarts/Batman%20Begins%20%28USA%29.png",
  "https://raw.githubusercontent.com/libretro-thumbnails/Sony_-_PlayStation_2/master/Named_Boxarts/Jak%203%20%28USA%29%20%28En%2CFr%2CDe%2CEs%2CIt%2CPt%2CRu%29.png",
  "https://raw.githubusercontent.com/libretro-thumbnails/Nintendo_-_GameCube/master/Named_Boxarts/Donkey%20Kong%20Jungle%20Beat%20%28USA%29.png",
  "https://images.igdb.com/igdb/image/upload/t_cover_big/co7k6g.png",
  "https://images.launchbox-app.com/0f689662-969f-4dfd-8836-8163955b217d.png",
  "https://images.igdb.com/igdb/image/upload/t_cover_big/co1vq2.webp",
  "https://raw.githubusercontent.com/libretro-thumbnails/Microsoft_-_Xbox/master/Named_Boxarts/Wreckless%20-%20The%20Yakuza%20Missions%20%28USA%29.png",
  "https://raw.githubusercontent.com/libretro-thumbnails/Sony_-_PlayStation_2/master/Named_Boxarts/Spyro%20-%20Enter%20the%20Dragonfly%20%28USA%29.png",
  "https://raw.githubusercontent.com/libretro-thumbnails/Nintendo_-_GameCube/master/Named_Boxarts/F-Zero%20GX%20%28USA%29.png",
  "https://images.igdb.com/igdb/image/upload/t_cover_big/cob9xr.jpg",
  "https://images.igdb.com/igdb/image/upload/t_cover_big_2x/co1u0f.jpg",
  "https://images.igdb.com/igdb/image/upload/t_cover_big/co2ych.jpg",
  "https://raw.githubusercontent.com/libretro-thumbnails/Microsoft_-_Xbox/master/Named_Boxarts/Yu-Gi-Oh%21%20The%20Dawn%20of%20Destiny%20%28USA%29.png",
  "https://raw.githubusercontent.com/libretro-thumbnails/Sony_-_PlayStation_2/master/Named_Boxarts/Dirge%20of%20Cerberus%20-%20Final%20Fantasy%20VII%20%28USA%29.png",
  "https://raw.githubusercontent.com/libretro-thumbnails/Nintendo_-_GameCube/master/Named_Boxarts/Custom%20Robo%20-%20Battle%20Revolution%20%28Japan%29.png",
  "https://raw.githubusercontent.com/libretro-thumbnails/Nintendo_-_Wii/master/Named_Boxarts/Yoshi%27s%20Story%20%28USA%29%20%28N64%29%20%28Virtual%20Console%29.png",
  "https://raw.githubusercontent.com/libretro-thumbnails/Sony_-_PlayStation/master/Named_Boxarts/Tekken%203%20%28USA%29.png",
  "https://raw.githubusercontent.com/libretro-thumbnails/Sony_-_PlayStation_Portable/master/Named_Boxarts/Grand%20Theft%20Auto%20-%20Liberty%20City%20Stories%20%28USA%29%20%28En%2CFr%2CDe%2CEs%2CIt%29%20%28v1.05%29.png",
  "https://raw.githubusercontent.com/libretro-thumbnails/Microsoft_-_Xbox/master/Named_Boxarts/Doom%203%20%28USA%2C%20Asia%29.png",
];

/** Cada coluna tem suas próprias capas: nenhum jogo se repete na parede.
 *  A lista só duplica pra fechar o loop (12 capas antes de repetir,
 *  bem mais do que cabe na tela de uma vez). */
function CoverColumn({ covers }: { covers: string[] }) {
  const list = covers;
  return (
    <div className="ls-exp-col" aria-hidden="true">
      <div className="ls-exp-track">
        {[...list, ...list].map((src, i) => (
          <span key={i} className="ls-exp-cover" data-big={i % 4 === 0 ? "" : undefined}>
            <Image src={src} alt="" cover draggable={false} />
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
