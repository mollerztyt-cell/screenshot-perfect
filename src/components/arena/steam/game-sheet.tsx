import { useCallback, useEffect, useRef } from "react";
import { ChevronLeft, ChevronRight, Heart, Play, Trash2, X } from "lucide-react";
import Image from "@/components/arena/image";
import { GameArt, hideBroken } from "@/components/arena/multiplayer/living-room";
import { daysAgo, hoursLabel, type SteamGame } from "./steam-games";

const OPEN_MS = 560;
const CLOSE_MS = 320;
/** Quantos dias a faixa de baixo mostra. */
const DAYS = 56;

/** O jogo aberto: a capa cresce de onde estava, e a arte toma a tela. */
export function GameSheet({
  game,
  from,
  closing,
  favorite,
  onPlay,
  onFavorite,
  onRemove,
  onStep,
  onClose,
  onClosed,
}: {
  game: SteamGame;
  /** A capa de onde ela saiu, medida na hora. */
  from: () => DOMRect | null;
  closing: boolean;
  favorite: boolean;
  onPlay: () => void;
  onFavorite: () => void;
  /** Recebe a capa grande, pra ela se partir ali mesmo. */
  onRemove: (cover: HTMLElement | null) => void;
  onStep: ((by: 1 | -1) => void) | null;
  onClose: () => void;
  onClosed: () => void;
}) {
  const cover = useRef<HTMLSpanElement>(null);
  const main = useRef<HTMLButtonElement>(null);
  const done = useRef(onClosed);
  done.current = onClosed;
  const origin = useRef(from);
  origin.current = from;

  const start = useCallback((): Keyframe | null => {
    const box = origin.current();
    const rest = cover.current?.getBoundingClientRect();
    if (!box || !rest || box.width === 0 || rest.width === 0) return null;
    const dx = box.left + box.width / 2 - (rest.left + rest.width / 2);
    const dy = box.top + box.height / 2 - (rest.top + rest.height / 2);
    return { transform: `translate(${dx}px, ${dy}px) scale(${box.width / rest.width})` };
  }, []);

  useEffect(() => {
    main.current?.focus({ preventScroll: true });
    const at = start();
    if (!at) return;
    const moving = cover.current?.animate([at, { transform: "none" }], {
      duration: OPEN_MS,
      easing: "cubic-bezier(.2,.9,.2,1)",
    });
    return () => moving?.cancel();
  }, [start]);

  useEffect(() => {
    if (!closing) return;
    const at = start();
    const moving =
      at &&
      cover.current?.animate([{ transform: "none" }, at], {
        duration: CLOSE_MS,
        easing: "cubic-bezier(.4,0,.2,1)",
        fill: "forwards",
      });
    // O relógio fecha, não a animação: com a janela escondida ela para.
    const timer = window.setTimeout(() => done.current(), CLOSE_MS);
    return () => {
      window.clearTimeout(timer);
      moving?.cancel();
    };
  }, [closing, start]);

  const days = new Set(game.sessions);
  const complete = game.total > 0 && game.got === game.total;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={game.title}
      className="sg-sheet"
      data-closing={closing ? "" : undefined}
      data-pad-layer=""
      onKeyDown={(event) => {
        // Enter ainda segurado de quando abriu não pode iniciar o jogo.
        if (event.repeat && (event.key === "Enter" || event.key === " ")) event.preventDefault();
      }}
    >
      <div key={game.id} className="sg-sheet-art" aria-hidden="true">
        <GameArt art={game.art} />
      </div>
      <button
        type="button"
        className="sg-round sg-sheet-close"
        aria-label="Fechar"
        onClick={onClose}
      >
        <X className="size-5" aria-hidden="true" />
      </button>

      <div className="sg-sheet-body">
        <span ref={cover} className="sg-sheet-cover" aria-hidden="true">
          <span>{game.title}</span>
          <Image
            key={game.id}
            cover
            containWide
            priority
            src={game.cover}
            fallbacks={game.coverFallbacks}
            alt=""
            draggable={false}
            onError={hideBroken}
          />
        </span>
        <div className="sg-sheet-text">
          <h2>{game.title}</h2>
          <p>{game.line}</p>
          <dl>
            <div>
              <dt>Tempo de jogo</dt>
              <dd>{hoursLabel(game.hours)}</dd>
            </div>
            <div>
              <dt>Última vez</dt>
              <dd>{daysAgo(game.sessions[0])}</dd>
            </div>
            {game.total > 1 && (
              <div>
                <dt>Conquistas</dt>
                <dd>{complete ? `todas as ${game.total}` : `${game.got} de ${game.total}`}</dd>
              </div>
            )}
          </dl>
          <div className="sg-days">
            <span aria-hidden="true">
              {Array.from({ length: DAYS }, (_, index) => (
                <i key={index} data-on={days.has(DAYS - 1 - index) ? "" : undefined} />
              ))}
            </span>
            <small>
              {game.sessions.some((day) => day < DAYS)
                ? "Dias em que você jogou nas últimas 8 semanas"
                : game.hours > 0
                  ? "Faz mais de 8 semanas que você não joga"
                  : "Você ainda não abriu este"}
              {game.friends.length > 0 &&
                `. ${new Intl.ListFormat("pt-BR").format(game.friends)} ${
                  game.friends.length > 1 ? "também têm" : "também tem"
                }.`}
            </small>
          </div>
          <div className="sg-actions">
            <button
              ref={main}
              type="button"
              data-pad-first=""
              className="sg-button sg-button-main"
              onClick={onPlay}
            >
              <Play className="size-5 fill-current" aria-hidden="true" />
              Jogar
            </button>
            <button
              type="button"
              className="sg-button sg-love"
              aria-pressed={favorite}
              onClick={onFavorite}
            >
              <Heart className="size-[18px]" aria-hidden="true" />
              {favorite ? "Favorito" : "Favoritar"}
            </button>
            <button type="button" className="sg-button" onClick={() => onRemove(cover.current)}>
              <Trash2 className="size-[18px]" aria-hidden="true" />
              Remover
            </button>
          </div>
        </div>
      </div>

      {onStep && (
        <div className="sg-steps">
          <button
            type="button"
            className="sg-round"
            aria-label="Anterior"
            onClick={() => onStep(-1)}
          >
            <ChevronLeft className="size-6" aria-hidden="true" />
          </button>
          <button type="button" className="sg-round" aria-label="Próximo" onClick={() => onStep(1)}>
            <ChevronRight className="size-6" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
