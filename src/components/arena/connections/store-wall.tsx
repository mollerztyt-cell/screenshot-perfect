import { useState, type CSSProperties } from "react";
import { storeIcon } from "@/lib/store-icons";
import { ArrowRight } from "lucide-react";
import Image from "@/components/arena/image";
import { hideBroken } from "@/components/arena/moments/moments";
import type { PlatformInfo } from "@/components/arena/connections/platform-screen";
import {
  STORE_SHOWS,
  gameCount,
  type Connections,
  type RealStore,
} from "@/components/arena/connections/store-games";
import "./connections.css";

/** Ordem da parede: as duas de conta primeiro, depois as do PC. */
const ORDER = ["steam", "epic", "xbox", "ea", "battle", "ubisoft"];
const PEEK = 5;

const ACTION: Record<PlatformInfo["state"], string> = {
  connect: "Conectar",
  install: "Instalar o app",
  empty: "Procurar meus jogos",
};

/** O que a loja traz. Capa só aparece depois, quando é jogo da pessoa. */
const PROMISE: Record<PlatformInfo["state"], string> = {
  connect: "Todos os jogos da sua conta aqui, instalados ou não.",
  install: "Os jogos que você instalar por ele aparecem aqui.",
  empty: "Os jogos que você tem instalados neste PC aparecem aqui.",
};

/**
 * A parede das lojas: seis painéis, cada um com a arte de um jogo dela.
 * O painel em foco abre e mostra os jogos da pessoa; os outros encolhem.
 */
export function StoreWall({
  platforms,
  connections,
  hasComfort,
  onOpen,
  real,
}: {
  platforms: Record<string, PlatformInfo>;
  connections: Connections;
  hasComfort: boolean;
  onOpen: (id: string) => void;
  /** Desktop: lojas reais detectadas + conectadas. */
  real?: { stores: Record<string, RealStore> | null; connected: string[] } | undefined;
}) {
  const [open, setOpen] = useState(ORDER[0]);
  return (
    <ul className="cx-wall" aria-label="Lojas de PC">
      {ORDER.map((id) => {
        const platform = platforms[id];
        const show = STORE_SHOWS[id];
        if (!platform || !show) return null;
        const realStore = real?.stores?.[id];
        const installed = real
          ? real.connected.includes(id)
            ? (realStore?.games.map((game) => game.id) ?? [])
            : undefined
          : hasComfort
            ? connections[id]
            : undefined;
        const connected = installed !== undefined;
        const active = open === id;
        const count = real
          ? connected
            ? `${realStore?.games.length ?? 0} jogos neste PC`
            : realStore?.installed
              ? "Instalado neste PC"
              : real.stores
                ? "Não instalado"
                : undefined
          : installed && gameCount(id, installed, platform.state === "connect");
        // Instalados primeiro: são os que abrem com um clique.
        const mine = real
          ? (realStore?.games ?? [])
          : [
              ...show.games.filter((item) => installed?.includes(item.id)),
              ...show.games.filter(
                (item) => platform.state === "connect" && !installed?.includes(item.id),
              ),
            ];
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
              aria-label={`${platform.name}: ${connected ? `conectada, ${count}` : (count ?? ACTION[platform.state])}`}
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
                  src={storeIcon(id)}
                  alt=""
                  priority
                  draggable={false}
                  className="cx-panel-icon"
                />
                <span className="cx-panel-name">{platform.name.replace(" Connect", "")}</span>
                {connected && <span className="cx-panel-status">{count}</span>}
                <span className="cx-panel-more">
                  <span>
                    {connected ? (
                      <span className="cx-peek">
                        {mine.slice(0, PEEK).map((item) => (
                          <Image
                            key={item.id}
                            cover
                            src={item.cover}
                            alt=""
                            draggable={false}
                            onError={hideBroken}
                            className={installed?.includes(item.id) ? undefined : "cx-peek-off"}
                          />
                        ))}
                      </span>
                    ) : (
                      <span className="cx-panel-promise">{PROMISE[platform.state]}</span>
                    )}
                    <span className="cx-panel-action">
                      {!hasComfort
                        ? "Liberar com o Comfort"
                        : connected
                          ? "Ver jogos"
                          : real
                            ? realStore?.installed
                              ? "Conectar"
                              : "Instalar o app"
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
      <Image src={storeIcon(platform.id)} alt={platform.name} priority />
    </div>
  );
}
