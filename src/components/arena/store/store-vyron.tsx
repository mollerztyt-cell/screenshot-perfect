import { useEffect, useState, type CSSProperties } from "react";
import {
  CONSOLE_PHOTOS,
  photoRatio,
  photoUrl,
  type ConsolePhoto,
} from "@/components/arena/consoles/console-hardware";
import type { PlanId } from "@/components/arena/access/plans";
import { playBpSound } from "@/lib/big-picture-sounds";
import { useProfileIdentity } from "@/lib/profile";
import "./store-vyron.css";

/**
 * Cena do Vyron na Loja: a pessoa escolhe o primeiro console dela e ele
 * aparece no palco. Quem já contou no perfil abre no dela; sem isso, a
 * cena passeia sozinha pelos anos.
 */
const CONSOLES = {
  legacy: [
    { id: "NES", name: "NES", year: 1983, tint: "#d23b36" },
    { id: "MEGA DRIVE", name: "Mega Drive", year: 1988, tint: "#c2242c" },
    { id: "SUPER NINTENDO", name: "Super Nintendo", year: 1990, tint: "#7a5cd6" },
    { id: "PlayStation", name: "PlayStation", year: 1994, tint: "#8b93a8" },
    { id: "NINTENDO 64", name: "Nintendo 64", year: 1996, tint: "#2f9e4f" },
    { id: "PS2", name: "PlayStation 2", year: 2000, tint: "#2f5bff" },
    { id: "XBOX 360", name: "Xbox 360", year: 2005, tint: "#5fb12f" },
    { id: "PS3", name: "PlayStation 3", year: 2006, tint: "#5b6b8f" },
  ],
  infinity: [
    { id: "3DS", name: "Nintendo 3DS", year: 2011, tint: "#1ea7b8" },
    { id: "Wii U", name: "Wii U", year: 2012, tint: "#2b9fd9" },
    { id: "PS4", name: "PlayStation 4", year: 2013, tint: "#1f6fe0" },
    { id: "XBOX ONE", name: "Xbox One", year: 2013, tint: "#3f9142" },
    { id: "SWITCH", name: "Nintendo Switch", year: 2017, tint: "#d8262c" },
    { id: "PS5", name: "PlayStation 5", year: 2020, tint: "#3f6df0" },
  ],
} as const;
/** Onde a cena começa em cada plano. */
const OPENS_ON = { legacy: "PS2", infinity: "SWITCH" } as const;

const TURN_MS = 3400;
/** Em pé (PS2, Wii) a foto entra estreita: não precisa da grande. */
const bigUrl = (photo: ConsolePhoto) => photoUrl(photo, photoRatio(photo) < 1.1 ? 500 : 960);

/** Use com key={plan}: cada plano tem a sua fila de consoles. */
export function VyronScene({ plan }: { plan: PlanId }) {
  const { console: first } = useProfileIdentity();
  const list = CONSOLES[plan];
  const [mine] = useState(() => list.findIndex((item) => item.id === first));
  const [at, setAt] = useState(() =>
    mine >= 0 ? mine : list.findIndex((item) => item.id === OPENS_ON[plan]),
  );
  const [picked, setPicked] = useState(mine >= 0);
  const [broken, setBroken] = useState<readonly string[]>([]);
  const now = list[at] ?? list[0];
  const photo = CONSOLE_PHOTOS[now.id];

  useEffect(() => {
    if (picked) return;
    const next = (at + 1) % list.length;
    const nextPhoto = CONSOLE_PHOTOS[list[next]?.id ?? ""];
    if (nextPhoto) new window.Image().src = bigUrl(nextPhoto);
    const timer = window.setTimeout(() => setAt(next), TURN_MS);
    return () => window.clearTimeout(timer);
  }, [at, picked, list]);

  const pick = (index: number) => {
    playBpSound("section");
    setPicked(true);
    setAt(index);
  };

  return (
    <div className="ls-scene sv" style={{ "--sv-tint": now.tint } as CSSProperties}>
      <span key={now.year} aria-hidden="true" className="sv-year">
        {now.year}
      </span>
      <button
        type="button"
        className="sv-stage"
        aria-label={`${now.name}. Ver o próximo console`}
        onClick={() => pick((at + 1) % list.length)}
      >
        {photo && !broken.includes(now.id) ? (
          <ConsoleCutout
            key={now.id}
            photo={photo}
            src={bigUrl(photo)}
            className="sv-photo"
            onError={() => setBroken((ids) => [...ids, now.id])}
          />
        ) : (
          <b key={now.id} className="sv-name">
            {now.name}
          </b>
        )}
      </button>
      <fieldset className="sv-pick">
        <legend>
          {picked
            ? `${now.name}, ${now.year}`
            : plan === "legacy"
              ? "Qual foi o seu primeiro?"
              : "Estes vêm só no Infinity"}
        </legend>
        {list.map((item, index) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={picked && index === at}
            data-on={index === at || undefined}
            onClick={() => pick(index)}
          >
            {item.name}
          </button>
        ))}
      </fieldset>
    </div>
  );
}

/** Foto recortada na borda do aparelho: ele encosta mesmo no chão. */
export function ConsoleCutout({
  photo,
  src,
  className,
  lazy = false,
  onError,
}: {
  photo: ConsolePhoto;
  src: string;
  className: string;
  lazy?: boolean;
  onError: () => void;
}) {
  const [l, t, r, b] = photo.trim;
  const zoomX = 100 / (100 - l - r);
  const zoomY = 100 / (100 - t - b);
  return (
    <span
      className={className}
      style={{ "--sv-ratio": photoRatio(photo).toFixed(3) } as CSSProperties}
    >
      <img
        src={src}
        loading={lazy ? "lazy" : undefined}
        alt=""
        draggable={false}
        onError={onError}
        style={{
          left: `${-l * zoomX}%`,
          top: `${-t * zoomY}%`,
          width: `${100 * zoomX}%`,
          height: `${100 * zoomY}%`,
          filter: photo.white ? "url(#sv-no-white)" : undefined,
        }}
      />
      {photo.white && (
        <svg aria-hidden="true" width="0" height="0">
          {/* A foto do NES tem fundo branco: o branco vira transparente. */}
          <filter
            id="sv-no-white"
            x="0"
            y="0"
            width="1"
            height="1"
            colorInterpolationFilters="sRGB"
          >
            <feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  -5 -5 -5 14.85 0" />
          </filter>
        </svg>
      )}
    </span>
  );
}
