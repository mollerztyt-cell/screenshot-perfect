import { useLayoutEffect, useRef, type CSSProperties, type PointerEvent } from "react";
import { Check, Heart, Play, Trash2, Undo2 } from "lucide-react";
import Image from "@/components/arena/image";
import { hideBroken } from "@/components/arena/multiplayer/living-room";
import type { SteamGame } from "./steam-games";

type Place = { x: number; y: number; width: number };

/**
 * As capas voam do lugar antigo pro novo quando a lista muda: filtrar,
 * ordenar, buscar, remover. Mede a posição no layout (offset), que não
 * se mexe com a animação anterior ainda no meio.
 */
function useFlight(list: React.RefObject<HTMLElement | null>, signature: string) {
  const last = useRef(new Map<string, Place>());
  useLayoutEffect(() => {
    const root = list.current;
    if (!root) return;
    const now = new Map<string, Place>();
    const view = root.closest<HTMLElement>(".sg-scroll");
    const from = (view?.scrollTop ?? 0) - 500;
    const to = (view?.scrollTop ?? 0) + (view?.clientHeight ?? 1000) + 500;
    // Biblioteca grande: só voa o que dá pra ver.
    const near = (y: number) => y + root.offsetTop > from && y + root.offsetTop < to;
    let arrived = 0;
    for (const item of root.querySelectorAll<HTMLElement>("[data-flight]")) {
      const id = item.dataset["flight"] ?? "";
      const place = { x: item.offsetLeft, y: item.offsetTop, width: item.offsetWidth };
      now.set(id, place);
      const before = last.current.get(id);
      if (!near(place.y) && !near(before?.y ?? place.y)) continue;
      if (before) {
        const dx = before.x - place.x;
        const dy = before.y - place.y;
        const scale = before.width / Math.max(1, place.width);
        if (Math.abs(dx) + Math.abs(dy) < 1 && Math.abs(scale - 1) < 0.01) continue;
        item.animate(
          [{ transform: `translate(${dx}px, ${dy}px) scale(${scale})` }, { transform: "none" }],
          { duration: 460, easing: "cubic-bezier(.2,.9,.2,1)" },
        );
      } else if (!("joining" in item.dataset)) {
        item.animate(
          [
            { opacity: 0, transform: "translateY(26px) scale(.9)" },
            { opacity: 1, transform: "none" },
          ],
          {
            duration: 380,
            delay: Math.min(arrived, 14) * 22,
            easing: "cubic-bezier(.2,.9,.2,1)",
            fill: "backwards",
          },
        );
        arrived += 1;
      }
    }
    last.current = now;
  }, [list, signature]);
}

/** Inclina a capa na direção do mouse, com um brilho que corre junto. */
const tilt = (event: PointerEvent<HTMLElement>) => {
  if (event.pointerType !== "mouse") return;
  const node = event.currentTarget;
  const box = node.getBoundingClientRect();
  const x = (event.clientX - box.left) / box.width;
  const y = (event.clientY - box.top) / box.height;
  node.style.setProperty("--sg-rx", `${((0.5 - y) * 15).toFixed(2)}deg`);
  node.style.setProperty("--sg-ry", `${((x - 0.5) * 19).toFixed(2)}deg`);
  node.style.setProperty("--sg-gx", `${(x * 100).toFixed(1)}%`);
  node.style.setProperty("--sg-gy", `${(y * 100).toFixed(1)}%`);
};
const settle = (event: PointerEvent<HTMLElement>) => {
  event.currentTarget.style.setProperty("--sg-rx", "0deg");
  event.currentTarget.style.setProperty("--sg-ry", "0deg");
};

export function GameGrid({
  games,
  size,
  favorites,
  joining,
  selected,
  marked,
  removed = false,
  note,
  coverRef,
  onOpen,
  onPlay,
  onFavorite,
  onRemove,
  onMark,
  onFeature,
}: {
  games: readonly SteamGame[];
  /** Largura mínima da capa, em px. */
  size: number;
  favorites: readonly string[];
  /** Voltando: a capa ainda está se montando com os pedaços. */
  joining: readonly string[];
  /** Modo organizar: quais estão marcados. Fora dele, null. */
  selected: readonly string[] | null;
  /** O que o sorteio está apontando. */
  marked: string | null;
  /** A lista dos removidos: apagados, e o clique devolve. */
  removed?: boolean;
  /** A linha embaixo do nome. */
  note: (game: SteamGame) => string;
  coverRef: (id: string, node: HTMLElement | null) => void;
  onOpen: (game: SteamGame) => void;
  onPlay: (game: SteamGame) => void;
  onFavorite: (game: SteamGame) => void;
  onRemove: (game: SteamGame) => void;
  onMark: (game: SteamGame) => void;
  onFeature: (game: SteamGame) => void;
}) {
  const list = useRef<HTMLUListElement>(null);
  const soon = useRef(0);
  useFlight(list, `${size}|${games.map((game) => game.id).join()}`);

  return (
    <ul
      ref={list}
      className="sg-grid"
      data-organizing={selected ? "" : undefined}
      data-removed={removed ? "" : undefined}
      style={{ "--sg-size": `${size}px` } as CSSProperties}
    >
      {games.map((game, index) => {
        const favorite = favorites.includes(game.id);
        const checked = selected?.includes(game.id) ?? false;
        return (
          <li
            key={game.id}
            data-flight={game.id}
            data-joining={joining.includes(game.id) ? "" : undefined}
            data-checked={checked ? "" : undefined}
            data-marked={marked === game.id ? "" : undefined}
            style={{ "--sg-own": game.tint } as CSSProperties}
          >
            <div
              className="sg-tilt"
              onPointerMove={tilt}
              onPointerEnter={() => {
                window.clearTimeout(soon.current);
                // Só troca a tela de cor onde o mouse parar.
                soon.current = window.setTimeout(() => onFeature(game), 160);
              }}
              onPointerLeave={(event) => {
                window.clearTimeout(soon.current);
                settle(event);
              }}
            >
              <button
                ref={(node) => coverRef(game.id, node)}
                type="button"
                className="sg-cover"
                data-pad-first={index === 0 ? "" : undefined}
                aria-pressed={selected ? checked : undefined}
                aria-label={removed ? `Devolver ${game.title}` : game.title}
                onFocus={() => onFeature(game)}
                onClick={() => (selected ? onMark(game) : onOpen(game))}
              >
                <span>{game.title}</span>
                <Image
                  cover
                  containWide
                  src={game.cover}
                  fallbacks={game.coverFallbacks}
                  alt=""
                  draggable={false}
                  onError={hideBroken}
                />
              </button>
              {removed ? (
                <span className="sg-return" aria-hidden="true">
                  <Undo2 className="size-[18px]" />
                  Devolver
                </span>
              ) : selected ? (
                <span className="sg-check" aria-hidden="true">
                  {checked && <Check className="size-5" strokeWidth={3} />}
                </span>
              ) : (
                <div className="sg-tools">
                  <button
                    type="button"
                    className="sg-tool-play"
                    aria-label={`Jogar ${game.title}`}
                    onClick={() => onPlay(game)}
                  >
                    <Play className="size-[18px] fill-current" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Favorito: ${game.title}`}
                    aria-pressed={favorite}
                    onClick={() => onFavorite(game)}
                  >
                    <Heart className="size-[18px]" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Remover ${game.title}`}
                    onClick={() => onRemove(game)}
                  >
                    <Trash2 className="size-[18px]" aria-hidden="true" />
                  </button>
                </div>
              )}
              {favorite && !selected && !removed && (
                <Heart className="sg-loved size-[18px] fill-current" aria-hidden="true" />
              )}
            </div>
            <p className="sg-name">
              <b>{game.title}</b>
              <small>{note(game)}</small>
            </p>
          </li>
        );
      })}
    </ul>
  );
}
