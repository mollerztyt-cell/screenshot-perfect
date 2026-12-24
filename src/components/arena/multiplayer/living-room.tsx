import { useState, type CSSProperties, type ReactNode, type SyntheticEvent } from "react";
import { wideArtFor } from "@/lib/big-picture";
import "./living-room.css";

/** Cor de cada lugar do sofá, a mesma em todas as telas do Multiplayer. */
export const SEAT_COLORS = ["#1fa2ff", "#a78bfa", "#34d399", "#fbbf24"] as const;

export function seatColor(player: number): string {
  return SEAT_COLORS[player - 1] ?? SEAT_COLORS[0];
}

/**
 * Arte deitada dos jogos de exemplo. Com servidor, ela vem junto da
 * sala; sem ela, usa a capa.
 */
const RAWG = "https://media.rawg.io/media/resize/1280/-/";
const ROOM_ART: Record<string, string> = {
  "super smash bros ultimate": `${RAWG}games/9f3/9f3c513b301d8d7250a64dd7e73c62df.jpg`,
  "super mario party jamboree": `${RAWG}games/66f/66fcdc18586ac8c0aa17b2c83fee558d.jpg`,
  "naruto x boruto ultimate ninja storm connections":
    "https://cdn.cloudflare.steamstatic.com/steam/apps/1020790/library_hero.jpg",
  "resident evil 4": `${RAWG}games/fee/fee0100afd87b52bfbd33e26689fa26c.jpg`,
  "the warriors": `${RAWG}games/4db/4dbd2ee4f8be8ef3bb25583d6d02a7a3.jpg`,
};

export type RoomArt = {
  /** Arte deitada; sem ela, a capa aparece por cima do próprio borrão. */
  wide?: string;
  cover: string;
  /** Planos B entre a arte deitada e a capa (miniatura da loja, p.ex.). */
  fallbacks?: string[];
};

export function roomArt(game: {
  id?: string;
  title: string;
  cover: string;
  wideArt?: string;
}): RoomArt {
  const key = game.title
    .normalize("NFD")
    .replace(/[^a-zA-Z0-9 ]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
  const wide = ROOM_ART[key] ?? wideArtFor(game);
  return { ...(wide ? { wide } : {}), cover: game.cover };
}

/** Imagem que não carregou some, sem o ícone de quebrada. */
export function hideBroken(event: SyntheticEvent<HTMLImageElement>) {
  event.currentTarget.style.visibility = "hidden";
}

/** A arte do jogo preenchendo o quadro onde estiver. */
export function GameArt({ art }: { art: RoomArt }) {
  // Cascata: arte deitada, planos B, e por fim a capa (borrão + nítida).
  // Guarda a assinatura da arte junto: arte nova recomeça do primeiro.
  const singles = [...new Set([art.wide, ...(art.fallbacks ?? [])])].filter(
    (src): src is string => Boolean(src) && src !== art.cover,
  );
  const signature = [...singles, art.cover].join("\n");
  const [failed, setFailed] = useState({ signature, count: 0 });
  const step = failed.signature === signature ? failed.count : 0;
  const single = singles[step];
  if (single) {
    return (
      <img
        src={single}
        alt=""
        className="mp-art"
        draggable={false}
        onError={() => setFailed({ signature, count: step + 1 })}
      />
    );
  }
  return (
    <>
      <img
        src={art.cover}
        alt=""
        className="mp-art mp-art-blur"
        draggable={false}
        onError={hideBroken}
      />
      <img src={art.cover} alt="" className="mp-art-cover" draggable={false} onError={hideBroken} />
    </>
  );
}

/**
 * A sala aberta: o jogo na TV e os amigos no sofá. Só isso; a luz de
 * fundo é a própria arte, bem apagada.
 */
export function LivingRoom({
  art,
  channel,
  top,
  tv,
  seats,
  below,
}: {
  art: RoomArt;
  /** Muda junto com o jogo, pra imagem nova entrar suave. */
  channel: string;
  top: ReactNode;
  tv: ReactNode;
  seats: ReactNode;
  below: ReactNode;
}) {
  return (
    <div className="mp-room">
      <img
        key={`luz-${channel}`}
        src={(art.wide ?? art.cover).replace("/media/resize/1280/", "/media/resize/420/")}
        alt=""
        className="mp-glow"
        draggable={false}
        onError={hideBroken}
      />
      {top}
      <section className="mp-tv" aria-label="Jogo da sala">
        <div key={channel} className="mp-picture" aria-hidden="true">
          <GameArt art={art} />
        </div>
        <div className="mp-osd">{tv}</div>
      </section>
      <div className="mp-couch">
        <div className="mp-seats">{seats}</div>
        <div className="mp-controls">{below}</div>
      </div>
    </div>
  );
}

export type SeatState = "here" | "taken" | "calling" | "free";

/** Um lugar no sofá. Com `onSelect` vira botão (convidar). */
export function Seat({
  player,
  state,
  head,
  name,
  note,
  extra,
  speaking = false,
  onSelect,
  label,
}: {
  player: number;
  state: SeatState;
  head: ReactNode;
  name: ReactNode;
  note?: ReactNode;
  /** Selos presos na cabeça: Comfort, microfone. */
  extra?: ReactNode;
  speaking?: boolean;
  onSelect?: () => void;
  label?: string;
}) {
  const content = (
    <>
      <span className="mp-head">
        <span className="mp-face">{head}</span>
        {extra}
        <span className="mp-player">P{player}</span>
      </span>
      <span className="mp-label">
        <span className="mp-name">{name}</span>
        {note && <span className="mp-note">{note}</span>}
      </span>
    </>
  );
  const shared = {
    className: "mp-seat",
    "data-state": state,
    "data-speaking": speaking || undefined,
    style: { "--seat": seatColor(player) } as CSSProperties,
  };
  return onSelect ? (
    <button type="button" onClick={onSelect} aria-label={label} {...shared}>
      {content}
    </button>
  ) : (
    <div {...shared}>{content}</div>
  );
}
