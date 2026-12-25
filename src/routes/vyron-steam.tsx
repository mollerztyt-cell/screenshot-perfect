import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { Check, Lock, Play } from "lucide-react";
import Image from "@/components/arena/image";
import { GameArt, hideBroken } from "@/components/arena/multiplayer/living-room";
import { DiscFlight, type Flight, type Spot } from "@/components/arena/steam/disc-flight";
import { GameCase } from "@/components/arena/steam/game-case";
import { SteamLibrary } from "@/components/arena/steam/steam-library";
import { VSL_SRC, VslLight, VslScreen, type VslHandle } from "@/components/arena/steam/vsl-screen";
import { OWNED, useSteamShelf, type ShelfGame } from "@/components/arena/steam/steam-shelf";
import { unlockBigPictureAudio } from "@/lib/big-picture-audio";
import { playBpSound } from "@/lib/big-picture-sounds";
import { pageHead } from "@/lib/metadata";
import { usePrice } from "@/components/arena/access/access";
import { useVyronSteamOwned } from "@/lib/vyron-steam";
import { useAdminContent, videoUrl } from "@/lib/admin-content";
import { SteamApp } from "@/components/arena/steam/steam-app";
import "@/components/arena/steam/steam.css";

export const Route = createFileRoute("/vyron-steam")({
  component: VyronSteamPage,
  head: () =>
    pageHead("Vyron Steam", "Os jogos que você tem no Vyron, dentro da sua biblioteca da Steam."),
});

/**
 * O quarto (room), a caixinha abrindo (opening), o disco no ar (flying),
 * o jogo acendendo na tela (landed), a câmera entrando (entering) e a
 * biblioteca em tela cheia (inside). No vídeo (theater) as luzes apagam e
 * a câmera chega perto do monitor, sem sair do quarto.
 */
type Stage = "room" | "theater" | "opening" | "flying" | "landed" | "entering" | "inside";
/** O que está passando no monitor. */
type Screen = "vsl" | "library";

const OPEN_MS = 640;
/** Já assistiu: na próxima visita o monitor abre direto na biblioteca. */
const SEEN_KEY = "vyron.steam.vsl.seen";
const LANDED_MS = 620;
const ENTER_MS = 1150;
/** Céu azul de noite: a luz do quarto muda toda quando o jogo entra. */
const OWNED_FRONT = OWNED.find((game) => game.title === "Stardew Valley") ?? OWNED[0];
/** Discos no ar ao mesmo tempo; o que passar disso entra junto do último. */
const MAX_FLIGHTS = 10;

/** Quem comprou entra direto na área própria; quem não comprou vê a apresentação. */
function VyronSteamPage() {
  const { ready, owned } = useVyronSteamOwned();
  if (!ready) return <div className="h-dvh bg-[#07090a]" aria-hidden="true" />;
  return owned ? <SteamApp /> : <VyronSteamSales />;
}

function VyronSteamSales() {
  const adminContent = useAdminContent();
  const price = usePrice("vyron-steam");
  const vslSrc = videoUrl(adminContent, "vsl-vyron-steam") || VSL_SRC;
  const { ready, mine, added, add, remove } = useSteamShelf();
  const [stage, setStage] = useState<Stage>("room");
  const [pickedId, setPickedId] = useState<string | null>(null);
  const [featuredId, setFeaturedId] = useState<string | null>(null);
  const [landed, setLanded] = useState<string | null>(null);
  const [flights, setFlights] = useState<Flight[]>([]);
  /** A caixinha grande está aberta, até a biblioteca cobrir a mesa. */
  const [opened, setOpened] = useState(false);
  const [screen, setScreen] = useState<Screen>("vsl");
  /** Acabou de ver o vídeo: o convite pra testar aparece em cima do botão. */
  const [invited, setInvited] = useState(false);
  /** Só libera "Colocar na Steam" depois de ver a VSL até o fim (ou quase). */
  const [watched, setWatched] = useState(false);
  const liberado = watched || !vslSrc;
  const watchedRef = useRef(false);
  const [controls, setControls] = useState(true);

  const room = useRef<HTMLDivElement>(null);
  const tray = useRef<HTMLSpanElement>(null);
  const slot = useRef<HTMLSpanElement>(null);
  const play = useRef<HTMLButtonElement>(null);
  const call = useRef<HTMLButtonElement>(null);
  const vsl = useRef<VslHandle>(null);
  const video = useRef<HTMLVideoElement>(null);
  const thumbs = useRef(new Map<string, HTMLElement>());
  const timers = useRef<number[]>([]);
  /** Quem ainda falta entrar nesta viagem. */
  const pending = useRef<string[]>([]);

  const isAdded = (id: string) => added.some((game) => game.id === id);
  const missing = mine.filter((game) => !isAdded(game.id));
  const picked = mine.find((game) => game.id === pickedId) ?? missing[0] ?? mine[0];
  const pickedAdded = picked !== undefined && isAdded(picked.id);
  const featured =
    [...added, ...OWNED].find((game) => game.id === featuredId) ?? added[0] ?? OWNED_FRONT;
  const inside = stage === "inside";
  const theater = stage === "theater";
  const busy = stage !== "room" && !theater && !inside;

  const after = (ms: number, run: () => void) => {
    timers.current.push(window.setTimeout(run, ms));
  };
  const stopTimers = () => {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
  };
  useEffect(() => stopTimers, []);
  useEffect(() => {
    try {
      if (window.localStorage.getItem(SEEN_KEY)) {
        watchedRef.current = true;
        setWatched(true);
        setScreen("library");
      }
    } catch {
      // Sem armazenamento: o vídeo aparece de novo, sem problema.
    }
  }, []);

  const spotOf = (el: Element | null | undefined): Spot | null => {
    const frame = room.current?.getBoundingClientRect();
    const box = el?.getBoundingClientRect();
    if (!frame || !box || box.width === 0) return null;
    const x = Math.min(frame.width, Math.max(0, box.left - frame.left + box.width / 2));
    return { x, y: box.top - frame.top + box.height / 2, size: box.width };
  };

  const enter = () => {
    setScreen("library");
    setInvited(false);
    setStage("entering");
    after(ENTER_MS, () => {
      setOpened(false);
      setStage("inside");
    });
  };

  /** Pula a cena: tudo que faltava entra e a biblioteca já aparece. */
  const finish = () => {
    stopTimers();
    setFlights([]);
    pending.current.forEach(add);
    const last = pending.current.at(-1);
    if (last) {
      setLanded(last);
      setFeaturedId(last);
    }
    pending.current = [];
    enter();
  };

  const fly = (games: readonly ShelfGame[], grand: boolean) => {
    slot.current?.closest("ul")?.scrollTo({ left: 0 });
    const to = spotOf(slot.current);
    const list = games.slice(0, MAX_FLIGHTS).flatMap((game, index): Flight[] => {
      const from = spotOf(grand ? tray.current : thumbs.current.get(game.id));
      return from && to ? [{ game, from, to, delay: index * 170, grand }] : [];
    });
    // Sem de onde sair ou onde pousar: entra direto, sem voo.
    if (list.length === 0) {
      finish();
      return;
    }
    playBpSound("section");
    setStage("flying");
    setFlights(list);
  };

  const send = (games: readonly ShelfGame[]) => {
    const first = games[0];
    if (stage !== "room" || !first || !watchedRef.current) return;
    stopTimers();
    setScreen("library");
    setInvited(false);
    pending.current = games.map((game) => game.id);
    // Fixa quem está na mesa: senão ela trocaria a cada jogo que entra.
    setPickedId(first.id);
    if (games.length > 1) {
      fly(games, false);
      return;
    }
    setOpened(true);
    setStage("opening");
    playBpSound("select");
    after(OPEN_MS, () => fly(games, true));
  };

  const land = (flight: Flight) => {
    const { id } = flight.game;
    const last = flights.length === 1;
    // Os que passaram do limite entram antes, pra o último visto ficar na frente.
    if (last) pending.current.filter((other) => other !== id).forEach(add);
    add(id);
    pending.current = last ? [] : pending.current.filter((other) => other !== id);
    setLanded(id);
    setFeaturedId(id);
    setFlights((list) => list.filter((item) => item !== flight));
    if (!last) {
      playBpSound("move");
      return;
    }
    playBpSound("launch");
    setStage("landed");
    after(LANDED_MS, enter);
  };

  const watch = () => {
    if (stage !== "room") return;
    unlockBigPictureAudio();
    setScreen("vsl");
    setStage("theater");
    vsl.current?.start();
  };

  /** Viu até o fim (ou quase): libera o botão e guarda pra próxima visita. */
  const markWatched = useCallback(() => {
    if (watchedRef.current) return;
    watchedRef.current = true;
    setWatched(true);
    try {
      window.localStorage.setItem(SEEN_KEY, "1");
    } catch {
      // Sem armazenamento: vale só nesta visita.
    }
  }, []);

  /** Fim do vídeo: a luz acende e é a vez da pessoa. */
  const lightsOn = useCallback(() => {
    markWatched();
    setScreen("library");
    setInvited(true);
    setStage("room");
    window.setTimeout(() => call.current?.focus({ preventScroll: true }), 60);
  }, [markWatched]);

  /** "Voltar" no meio não libera: o monitor continua no vídeo. */
  const leaveVideo = useCallback(() => {
    playBpSound("back");
    setStage("room");
    if (watchedRef.current) {
      setScreen("library");
      window.setTimeout(() => call.current?.focus({ preventScroll: true }), 60);
    } else {
      setScreen("vsl");
      setInvited(false);
    }
  }, []);

  const leave = useCallback(() => {
    playBpSound("back");
    setStage("room");
    // Depois do React soltar o quarto: enquanto está inerte não aceita foco.
    window.setTimeout(() => call.current?.focus({ preventScroll: true }), 60);
  }, []);

  useEffect(() => {
    if (inside) play.current?.focus({ preventScroll: true });
  }, [inside]);

  // Esc volta pro quarto; no meio da cena, pula pro fim dela.
  const skip = useRef(finish);
  skip.current = finish;
  useEffect(() => {
    if (stage === "room" || stage === "entering") return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      event.preventDefault();
      if (stage === "inside") leave();
      else if (stage === "theater") leaveVideo();
      else if (stage !== "landed") skip.current();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [stage, leave, leaveVideo]);

  const pick = (id: string) => {
    if (busy || id === picked?.id) return;
    playBpSound("move");
    setPickedId(id);
  };

  const takeOut = (id: string) => {
    remove(id);
    setPickedId(id);
    if (featuredId === id) setFeaturedId(null);
    // O botão que estava em foco saiu da tela junto com o jogo.
    window.setTimeout(() => play.current?.focus({ preventScroll: true }), 0);
  };

  return (
    <div
      ref={room}
      className="vs-room"
      data-stage={stage}
      data-screen={screen}
      data-idle={theater && !controls ? "" : undefined}
      data-pad-layer={stage !== "room" ? "" : undefined}
      onPointerMove={(event) => {
        if (stage !== "room") return;
        const box = event.currentTarget.getBoundingClientRect();
        const x = ((event.clientX - box.left) / box.width) * 2 - 1;
        const y = ((event.clientY - box.top) / box.height) * 2 - 1;
        event.currentTarget.style.setProperty("--vs-x", x.toFixed(3));
        event.currentTarget.style.setProperty("--vs-y", y.toFixed(3));
      }}
    >
      <span className="vs-wall" aria-hidden="true">
        {picked && <GameArt key={picked.id} art={picked.art} />}
      </span>
      {/* A luz do monitor na parede: as cores do vídeo, ou a arte do jogo. */}
      {screen === "vsl" ? (
        <span key="luz-vsl" className="vs-glow" data-lit="" aria-hidden="true">
          {vslSrc ? <VslLight videoRef={video} /> : picked && <GameArt art={picked.art} />}
        </span>
      ) : (
        featured && (
          <span
            key={`luz-${featured.id}`}
            className="vs-glow"
            data-lit={featured.fromVyron ? "" : undefined}
            aria-hidden="true"
          >
            <GameArt art={featured.art} />
          </span>
        )
      )}
      <span className="vs-desk" aria-hidden="true">
        {screen === "vsl" ? (
          vslSrc ? (
            <VslLight videoRef={video} />
          ) : (
            picked && <GameArt art={picked.art} />
          )
        ) : (
          featured && <GameArt key={featured.id} art={featured.art} />
        )}
      </span>
      <span className="vs-stand" aria-hidden="true" />

      <div className="vs-monitor">
        <SteamLibrary
          added={added}
          owned={OWNED}
          featured={featured}
          landed={landed}
          hasSlot={missing.length > 0}
          inside={inside}
          slotRef={slot}
          playRef={play}
          onFeature={setFeaturedId}
          onRemove={takeOut}
          onLeave={leave}
        />
        <VslScreen
          ref={vsl}
          src={vslSrc}
          videoRef={video}
          art={picked?.art ?? OWNED_FRONT?.art}
          watching={theater}
          shown={screen === "vsl" && (stage === "room" || theater)}
          onPlay={watch}
          onLeave={leaveVideo}
          onEnd={lightsOn}
          onNearEnd={markWatched}
          onAwake={setControls}
        />
        {stage === "room" && screen === "library" && (
          <button type="button" className="vs-peek" onClick={enter} aria-label="Ver a biblioteca" />
        )}
      </div>

      <div className="vs-set" inert={stage !== "room"}>
        <header className="vs-copy">
          <h1 className="text-[42px] leading-none font-extrabold tracking-[-0.03em]">
            Vyron Steam
          </h1>
          <p className="mt-2.5 text-sm font-medium text-muted-foreground">
            Um clique, e o jogo do seu Vyron aparece na sua Steam.
          </p>
        </header>

        {screen === "library" && (
          <button type="button" className="vs-replay" onClick={watch}>
            <Play className="size-4 fill-current" aria-hidden="true" />
            Ver o vídeo
          </button>
        )}

        {ready && !picked && (
          <div className="vs-none">
            <p>Instale um jogo no Vyron e ele aparece aqui na mesa, pronto pra ir pra Steam.</p>
            <Link to="/consoles" className="vs-button">
              Escolher um jogo
            </Link>
          </div>
        )}

        {picked && (
          <>
            <div className="vs-stage">
              <GameCase
                key={picked.id}
                game={picked}
                open={opened}
                empty={opened && stage !== "opening"}
                trayRef={tray}
              />
            </div>
            <div className="vs-pitch" data-invited={invited && !pickedAdded ? "" : undefined}>
              {invited && !pickedAdded && <small>Agora é a sua vez</small>}
              <h2>{picked.title}</h2>
              <p>
                {pickedAdded && <Check className="size-4" strokeWidth={3} aria-hidden="true" />}
                {pickedAdded ? "Já está na sua Steam" : picked.console}
              </p>
              <button
                ref={call}
                type="button"
                data-pad-first={stage === "room" ? "" : undefined}
                className="vs-button vs-button-main"
                disabled={!liberado && !pickedAdded}
                aria-describedby={!liberado && !pickedAdded ? "vs-locked-note" : undefined}
                onClick={() => {
                  if (!pickedAdded) {
                    send([picked]);
                    return;
                  }
                  setFeaturedId(picked.id);
                  enter();
                }}
              >
                {pickedAdded ? "Ver na Steam" : "Colocar na Steam"}
              </button>
              {!liberado && !pickedAdded && (
                <span id="vs-locked-note" className="vs-locked-note">
                  <Lock className="size-3.5" aria-hidden="true" />
                  Assista ao vídeo no monitor pra liberar
                </span>
              )}
            </div>
            <div className="vs-rack">
              <div className="vs-rack-top">
                <h2>Do seu Vyron</h2>
                {missing.length > 1 && (
                  <button type="button" disabled={!liberado} onClick={() => send(missing)}>
                    Colocar todos de uma vez
                  </button>
                )}
              </div>
              <ul>
                {mine.map((game, index) => (
                  <li key={game.id} style={{ "--vs-i": index } as CSSProperties}>
                    <button
                      ref={(node) => {
                        if (node) thumbs.current.set(game.id, node);
                        else thumbs.current.delete(game.id);
                      }}
                      type="button"
                      aria-pressed={game.id === picked.id}
                      aria-label={`${game.title}${isAdded(game.id) ? ", já na Steam" : ""}`}
                      onClick={() => pick(game.id)}
                    >
                      <span>{game.title}</span>
                      <Image cover src={game.cover} alt="" draggable={false} onError={hideBroken} />
                      {isAdded(game.id) && (
                        <i>
                          <Check className="size-3.5" strokeWidth={3.5} aria-hidden="true" />
                        </i>
                      )}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </>
        )}
        <p className="vs-note">
          Demonstração: nada muda na sua Steam por aqui. Steam é marca da Valve, sem ligação com o
          Vyron.
        </p>
      </div>

      {/* Solto no meio da cena: apertar A de novo não pode levar pra Loja. */}
      <Link
        to="/comprar"
        search={{ produto: "vyron-steam" }}
        inert={busy}
        className="vs-button vs-buy"
      >
        Quero o Vyron Steam · {price}
      </Link>

      {flights.map((flight) => (
        <DiscFlight key={flight.game.id} flight={flight} onLand={() => land(flight)} />
      ))}
    </div>
  );
}
