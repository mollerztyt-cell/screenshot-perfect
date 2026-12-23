import { useState, type CSSProperties } from "react";
import { ArrowRight } from "lucide-react";
import Image from "@/components/arena/image";
import { hideBroken } from "@/components/arena/moments/moments";
import type { PlatformInfo } from "@/components/arena/connections/platform-screen";
import { STORE_SHOWS, type Connections } from "@/components/arena/connections/store-games";
import "./connections.css";

/** Ordem da parede: as duas de conta primeiro, depois as do PC. */
const ORDER = ["steam", "epic", "xbox", "ea", "battle", "ubisoft"];
const PEEK = 5;

const ACTION: Record<PlatformInfo["state"], string> = {
  connect: "Conectar",
  install: "Instalar o app",
  empty: "Procurar meus jogos",
};

/**
 * A parede das lojas: seis painéis, cada um com a arte de um jogo dela.
 * O painel em foco abre e mostra o que vem junto; os outros encolhem.
 */
export function StoreWall({
  platforms,
  connections,
  hasComfort,
  onOpen,
}: {
  platforms: Record<string, PlatformInfo>;
  connections: Connections;
  hasComfort: boolean;
  onOpen: (id: string) => void;
}) {
  const [open, setOpen] = useState(ORDER[0]);
  return (
    <ul className="cx-wall" aria-label="Lojas de PC">
      {ORDER.map((id) => {
        const platform = platforms[id];
        const show = STORE_SHOWS[id];
        if (!platform || !show) return null;
        const connected = hasComfort && connections[id] !== undefined;
        const active = open === id;
        const count = `${show.games.length} jogos`;
        return (
          <li
            key={id}
            className="cx-panel"
            data-open={active ? "" : undefined}

            style={{ "--cx": platform.glow, "--cx-focus": show.focus } as CSSProperties}
          >
            <button
              type="button"
              data-pad-first={active ? "" : undefined}
              aria-label={`${platform.name}: ${connected ? `conectada, ${count}` : ACTION[platform.state]}`}
              onPointerEnter={(event) => event.pointerType !== "touch" && setOpen(id)}
              onFocus={(event) => event.currentTarget.matches(":focus-visible") && setOpen(id)}
              onClick={(event) => {
                // No toque não existe "passar por cima": o primeiro abre.
                const touch = (event.nativeEvent as PointerEvent).pointerType === "touch";
                if (touch && !active) setOpen(id);
                else onOpen(id);
              }}
            >
              <img
                src={show.art}
                alt=""
                draggable={false}
                decoding="async"
                onError={hideBroken}
                className="cx-panel-art"
              />
              <span className="cx-panel-info">
                <Image
                  src={`/images/stores/${id}.png`}
                  alt=""
                  priority
                  draggable={false}
                  className="cx-panel-icon"
                />
                <span className="cx-panel-name">{platform.name.replace(" Connect", "")}</span>
                {connected && <span className="cx-panel-status">{count}</span>}
                <span className="cx-panel-more">
                  <span>
                    <span className="cx-peek">
                      {show.games.slice(0, PEEK).map((item) => (
                        <Image
                          key={item.id}
                          cover
                          src={item.cover}
                          alt=""
                          draggable={false}
                          onError={hideBroken}
                        />
                      ))}
                    </span>
                    <span className="cx-panel-action">
                      {!hasComfort
                        ? "Liberar com o Comfort"
                        : connected
                          ? "Ver jogos"
                          : ACTION[platform.state]}
                      <ArrowRight aria-hidden="true" className="size-4" />
                    </span>
                  </span>
                </span>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/** Topo do aviso do Comfort: a loja em que a pessoa clicou, com o jogo dela. */
export function StoreUpsellHeader({ platform }: { platform: PlatformInfo }) {
  const show = STORE_SHOWS[platform.id];
  return (
    <div
      className="cx-upsell"
      style={{ "--cx": platform.glow, "--cx-focus": show?.focus } as CSSProperties}
    >
      {show && <img src={show.art} alt="" draggable={false} onError={hideBroken} />}
      <Image src={`/images/stores/${platform.id}.png`} alt={platform.name} priority />
    </div>
  );
}
