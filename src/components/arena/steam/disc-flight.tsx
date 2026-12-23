import { useEffect, useRef } from "react";
import { BpMedia } from "@/components/arena/big-picture/bp-cinema";
import { saveMediaKind } from "@/lib/home";
import type { ShelfGame } from "./steam-shelf";

/** Centro e largura, medidos a partir do canto do quarto. */
export type Spot = { x: number; y: number; size: number };

export type Flight = {
  game: ShelfGame;
  from: Spot;
  to: Spot;
  delay: number;
  /** O disco sai da caixinha grande, com calma. */
  grand: boolean;
};

const SIZE = 200;
const GRAND_MS = 1050;
const QUICK_MS = 620;

/** O disco sai da mesa e entra na tela do monitor. */
export function DiscFlight({ flight, onLand }: { flight: Flight; onLand: () => void }) {
  const ref = useRef<HTMLSpanElement>(null);
  const land = useRef(onLand);
  land.current = onLand;

  useEffect(() => {
    const disc = ref.current;
    if (!disc) return;
    const { from, to, delay, grand } = flight;
    const spins = saveMediaKind(flight.game.console) === "disco" ? 1 : 0;
    const at = (x: number, y: number, size: number, turn: number) =>
      `translate(${x - SIZE / 2}px, ${y - SIZE / 2}px) scale(${size / SIZE}) rotate(${turn * spins}deg)`;
    const midX = from.x + (to.x - from.x) * 0.55;
    const midY = Math.min(from.y, to.y) - (grand ? 130 : 60);
    const frames: Keyframe[] = grand
      ? [
          { transform: at(from.x, from.y, from.size, 0), easing: "cubic-bezier(.3,0,.3,1)" },
          // Sobe do encaixe na direção de quem está olhando.
          {
            offset: 0.36,
            transform: at(from.x + 14, from.y - 46, from.size * 1.38, 210),
            easing: "cubic-bezier(.5,0,.75,.6)",
          },
          {
            offset: 0.72,
            transform: at(midX, midY, from.size * 0.92, 780),
            easing: "cubic-bezier(.3,.5,.6,1)",
          },
          { transform: at(to.x, to.y, to.size, 1440) },
        ]
      : [
          { transform: at(from.x, from.y, from.size, 0), easing: "cubic-bezier(.3,0,.6,1)" },
          {
            offset: 0.5,
            transform: at(midX, midY, from.size * 1.5, 360),
            easing: "cubic-bezier(.4,0,.6,1)",
          },
          { transform: at(to.x, to.y, to.size, 900) },
        ];
    const duration = grand ? GRAND_MS : QUICK_MS;
    const moving = disc.animate(frames, { duration, delay, fill: "both" });
    // O relógio decide, não o fim da animação: com a janela escondida o
    // navegador segura a animação e o jogo nunca chegaria.
    const timer = window.setTimeout(() => land.current(), delay + duration);
    return () => {
      window.clearTimeout(timer);
      moving.cancel();
    };
  }, [flight]);

  return (
    <span ref={ref} className="vs-flight" aria-hidden="true">
      <BpMedia kind={saveMediaKind(flight.game.console)} cover={flight.game.cover} size={SIZE} />
    </span>
  );
}
