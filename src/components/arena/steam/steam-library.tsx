import { useState, type Ref } from "react";
import { storeIcon } from "@/lib/store-icons";
import { ArrowLeft, Play } from "lucide-react";
import Image from "@/components/arena/image";
import { launchGame } from "@/components/arena/moments/moments";
import { GameArt, hideBroken } from "@/components/arena/multiplayer/living-room";
import { useProfileIdentity } from "@/lib/profile";
import { cn } from "@/lib/utils";
import type { ShelfGame } from "./steam-shelf";

/**
 * A biblioteca da Steam da pessoa, com os jogos do Vyron na frente. É a
 * mesma peça de longe (na tela do monitor) e de perto (na tela inteira).
 */
export function SteamLibrary({
  added,
  owned,
  featured,
  landed,
  hasSlot,
  inside,
  slotRef,
  playRef,
  onFeature,
  onRemove,
  onLeave,
}: {
  added: readonly ShelfGame[];
  owned: readonly ShelfGame[];
  featured: ShelfGame | undefined;
  /** O último que chegou, pra ele entrar com um brilho. */
  landed: string | null;
  /** Ainda tem jogo do Vyron pra colocar: o lugar vago aparece. */
  hasSlot: boolean;
  inside: boolean;
  slotRef: Ref<HTMLSpanElement>;
  playRef: Ref<HTMLButtonElement>;
  onFeature: (id: string) => void;
  onRemove: (id: string) => void;
  onLeave: () => void;
}) {
  const me = useProfileIdentity();
  // A arte de antes fica por baixo enquanto a nova se abre por cima.
  const [shown, setShown] = useState({ now: featured, before: featured });
  if (shown.now?.id !== featured?.id) setShown({ now: featured, before: shown.now });

  return (
    <section
      className="vs-library"
      aria-label="Sua biblioteca da Steam"
      data-lit={featured?.fromVyron ? "" : undefined}
      inert={!inside}
    >
      {shown.before && shown.before.id !== featured?.id && (
        <span className="vs-art" aria-hidden="true">
          <GameArt key={shown.before.id} art={shown.before.art} />
        </span>
      )}
      {featured && (
        <span
          key={featured.id}
          className={cn("vs-art", featured.id === landed ? "vs-art-open" : "vs-art-fade")}
          aria-hidden="true"
        >
          <GameArt art={featured.art} />
        </span>
      )}
      <span className="vs-shade" aria-hidden="true" />

      <div className="vs-bar">
        <button type="button" className="vs-back" onClick={onLeave}>
          <ArrowLeft className="size-5" aria-hidden="true" />
          Voltar
        </button>
        <span className="vs-brand">
          <Image src={storeIcon("steam")} alt="" onError={hideBroken} />
          Sua biblioteca da Steam
        </span>
      </div>

      <div className="vs-front">
        {featured && (
          <div key={featured.id} className="vs-info">
            <h2>{featured.title}</h2>
            <p>
              {featured.fromVyron
                ? `${featured.console}, abre pelo Vyron`
                : "Já estava na sua Steam"}
            </p>
            <div className="vs-actions">
              <button
                ref={playRef}
                type="button"
                data-pad-first={inside ? "" : undefined}
                className="vs-button"
                onClick={() =>
                  launchGame({
                    id: featured.id,
                    title: featured.title,
                    console: featured.console,
                    cover: featured.cover,
                  })
                }
              >
                <Play className="size-[18px] fill-current" aria-hidden="true" />
                Jogar
              </button>
              {featured.fromVyron && (
                <button
                  type="button"
                  className="vs-button vs-button-soft"
                  onClick={() => onRemove(featured.id)}
                >
                  Tirar da Steam
                </button>
              )}
            </div>
          </div>
        )}
        {featured?.fromVyron && (
          <div className="vs-friend">
            <small>Seus amigos veem assim</small>
            <span className="vs-friend-face">
              {me.avatar ? <img src={me.avatar} alt="" onError={hideBroken} /> : me.initial}
            </span>
            <span className="min-w-0">
              <b>{me.name}</b>
              <span>Jogando {featured.title}</span>
            </span>
          </div>
        )}
      </div>

      <ul className="vs-shelf">
        {hasSlot && (
          <li>
            <span ref={slotRef} className="vs-slot">
              Seu próximo jogo entra aqui
            </span>
          </li>
        )}
        {[...added, ...owned].map((game) => (
          <li key={game.id} className={cn(game.id === landed && "vs-landed")}>
            <button
              type="button"
              aria-pressed={game.id === featured?.id}
              aria-label={`${game.title}${game.fromVyron ? ", do Vyron" : ""}`}
              onClick={() => onFeature(game.id)}
              className="vs-cover"
            >
              <span>{game.title}</span>
              <Image cover src={game.cover} alt="" draggable={false} onError={hideBroken} />
              {game.fromVyron && (
                <img src="/images/vyron-logo.svg" alt="" className="vs-mark" draggable={false} />
              )}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
