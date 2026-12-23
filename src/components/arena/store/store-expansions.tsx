import { useEffect, useState } from "react";
import Image from "@/components/arena/image";

/** Contagem real dos catálogos (84 consoles), sem divisão inventada. */
export const CATALOG_GAMES = 29483;
export const CATALOG_CONSOLES = 84;

/** Capas reais dos catálogos (PS5 de um lado, clássicos do outro). */
const STARS_COVERS = [
  "https://images.igdb.com/igdb/image/upload/t_cover_big_2x/co7jl8.jpg",
  "https://images.igdb.com/igdb/image/upload/t_cover_big/cobigb.jpg",
  "https://image.api.playstation.com/vulcan/ap/rnd/202109/1321/3mjMyRiJaq8lw1EFWiTCUJRV.png",
  "https://www.gamingdragons.com/images/game_img/uncharted.jpg",
  "https://images.igdb.com/igdb/image/upload/t_cover_big/co5ziw.jpg",
  "https://images.igdb.com/igdb/image/upload/t_cover_big/coa1gq.jpg",
  "https://images.igdb.com/igdb/image/upload/t_cover_big_2x/co2gol.jpg",
  "https://images.milledcdn.com/2024-09-11/DLFpK8Pg62UOPhFq/f7f9YbMSF49V.jpeg",
];
const EXPAND_COVERS = [
  "https://raw.githubusercontent.com/libretro-thumbnails/Sony_-_PlayStation_2/master/Named_Boxarts/God%20of%20War%20II%20%28USA%29.png",
  "https://raw.githubusercontent.com/libretro-thumbnails/Sony_-_PlayStation_2/master/Named_Boxarts/Gran%20Turismo%204%20%28USA%2C%20Canada%29%20%28v1.01%29.png",
  "https://raw.githubusercontent.com/libretro-thumbnails/Nintendo_-_GameCube/master/Named_Boxarts/Super%20Mario%20Sunshine%20%28USA%29.png",
  "https://images.igdb.com/igdb/image/upload/t_cover_big_2x/co4es6.webp",
  "https://raw.githubusercontent.com/libretro-thumbnails/Nintendo_-_GameCube/master/Named_Boxarts/Mario%20Party%204%20%28USA%29.png",
  "https://images.igdb.com/igdb/image/upload/t_cover_big/co2rry.png",
  "https://raw.githubusercontent.com/libretro-thumbnails/Sony_-_PlayStation_2/master/Named_Boxarts/Spider-Man%203%20%28USA%29%20%28v1.02%29.png",
  "https://images.igdb.com/igdb/image/upload/t_cover_big/co83vd.png",
];

function CoverColumn({ covers, offset }: { covers: string[]; offset: number }) {
  const list = [...covers.slice(offset), ...covers.slice(0, offset)];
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
        {[0, 3, 5].map((offset) => (
          <CoverColumn key={offset} covers={STARS_COVERS} offset={offset} />
        ))}
      </div>
      <div className="ls-exp-half ls-exp-expand">
        {[1, 4, 6].map((offset) => (
          <CoverColumn key={offset} covers={EXPAND_COVERS} offset={offset} />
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
