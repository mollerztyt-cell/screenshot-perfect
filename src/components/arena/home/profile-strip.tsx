import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Play } from "lucide-react";
import { toast } from "sonner";
import Image from "@/components/arena/image";
import { IdentityAvatar } from "@/components/arena/identity-avatar";
import { greetingForDate, useProfileIdentity } from "@/lib/profile";
import { consoles } from "@/lib/data";
import { loadInstalledGames, saveInstalledGames, type InstalledGame } from "@/lib/installed-games";
import {
  continueGame,
  memoryCardSlots,
  relativePlayedLabel,
  saveMediaKind,
  sinceConsoleLabel,
  type SaveMediaKind,
} from "@/lib/home";

/**
 * Faixa do perfil sobre o banner: avatar grande com selos, saudação pelo
 * horário, nome#tag e o cartão do save com os espaços do memory card.
 * Clicar num espaço troca o save principal, com a mídia entrando e saindo.
 */
export function ProfileStrip() {
  const identity = useProfileIdentity();
  const [now, setNow] = useState(() => new Date());
  const [games, setGames] = useState<InstalledGame[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  // "in": a mídia do save atual desliza pra dentro da capa;
  // "out": a mídia do novo save desliza pra fora por um instante.
  const [mediaPhase, setMediaPhase] = useState<"normal" | "in" | "out">("normal");
  const swapTimers = useRef<number[]>([]);
  // FLIP dos espaços do memory card: quando um jogo novo entra, os
  // outros deslizam um espaço pro lado e o mais antigo sai deslizando.
  const slotRowRef = useRef<HTMLDivElement | null>(null);
  const slotRefs = useRef(new Map<string, HTMLElement>());
  const prevSlotRects = useRef(new Map<string, { left: number; width: number }>());
  const [exiting, setExiting] = useState<{
    game: InstalledGame;
    left: number;
    width: number;
  } | null>(null);

  const measureSlots = () => {
    const row = slotRowRef.current;
    const rects = new Map<string, { left: number; width: number }>();
    if (!row) return rects;
    const rowLeft = row.getBoundingClientRect().left;
    slotRefs.current.forEach((el, key) => {
      const r = el.getBoundingClientRect();
      rects.set(key, { left: r.left - rowLeft, width: r.width });
    });
    return rects;
  };

  useEffect(() => {
    setGames(loadInstalledGames());
    const id = setInterval(() => setNow(new Date()), 20_000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => () => swapTimers.current.forEach((t) => window.clearTimeout(t)), []);

  const current =
    games.find((g) => g.id === selectedId && g.lastPlayedAt) ?? continueGame(games);
  const slots = memoryCardSlots(games, current?.id ?? null);
  const slotKey = (slot: (typeof slots)[number], i: number) =>
    slot.kind === "game" ? `game:${slot.game.id}` : slot.kind === "more" ? "more" : `vazio-${i}`;
  const slotSignature = slots.map(slotKey).join("|");

  useLayoutEffect(() => {
    const next = measureSlots();
    const prev = prevSlotRects.current;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prev.size > 0 && !reduceMotion) {
      // Jogo empurrado pra fora dos espaços (não o que virou save
      // principal) sai deslizando pra direita e sumindo.
      prev.forEach((rect, key) => {
        if (!key.startsWith("game:") || next.has(key)) return;
        const id = key.slice("game:".length);
        if (id === current?.id) return;
        const game = games.find((g) => g.id === id);
        if (game) setExiting({ game, left: rect.left, width: rect.width });
      });
      next.forEach((rect, key) => {
        const el = slotRefs.current.get(key);
        if (!el) return;
        const before = prev.get(key);
        if (before) {
          const dx = before.left - rect.left;
          if (Math.abs(dx) > 1) {
            el.animate(
              [{ transform: `translateX(${dx}px)` }, { transform: "translateX(0)" }],
              { duration: 260, easing: "cubic-bezier(.22,1,.36,1)" },
            );
          }
        } else if (key.startsWith("game:")) {
          // Jogo novo entrando no espaço.
          el.animate(
            [
              { opacity: 0, transform: "translateX(-18px) scale(.94)" },
              { opacity: 1, transform: "translateX(0) scale(1)" },
            ],
            { duration: 260, easing: "cubic-bezier(.22,1,.36,1)" },
          );
        }
      });
    }
    prevSlotRects.current = next;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slotSignature]);

  useEffect(() => {
    if (!exiting) return;
    const t = window.setTimeout(() => setExiting(null), 280);
    return () => window.clearTimeout(t);
  }, [exiting]);

  useEffect(() => {
    // Redimensionar não é troca de jogo: reancora as posições pra não
    // deslizar à toa na próxima troca.
    const onResize = () => {
      prevSlotRects.current = measureSlots();
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const heartColor = identity.console
    ? (consoles.find((c) => c.name === identity.console)?.color ?? "#8b5cf6")
    : null;

  const play = (game: InstalledGame) => {
    const next = games.map((g) =>
      g.id === game.id ? { ...g, lastPlayedAt: new Date().toISOString() } : g,
    );
    setGames(next);
    saveInstalledGames(next);
    toast.info(`${game.title} abre pelo app Windows do Vyron`, {
      description: "Nesta versão web o jogo ainda não inicia daqui.",
    });
  };

  const swapSave = (game: InstalledGame) => {
    if (game.id === current?.id) return;
    swapTimers.current.forEach((t) => window.clearTimeout(t));
    swapTimers.current = [];
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion) {
      setSelectedId(game.id);
      setMediaPhase("normal");
      return;
    }
    // O disco/cartucho atual entra, o novo sai e volta pra capa:
    // 150ms + 150ms, sem segurar o clique (outro clique só retargeta).
    setMediaPhase("in");
    swapTimers.current.push(
      window.setTimeout(() => {
        setSelectedId(game.id);
        setMediaPhase("out");
      }, 150),
      window.setTimeout(() => setMediaPhase("normal"), 320),
    );
  };

  return (
    <div className="relative flex flex-col gap-6 xl:flex-row xl:items-end xl:gap-10">
      {heartColor ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -left-32 h-[380px] w-[600px] transition-opacity duration-300 motion-reduce:transition-none"
          style={{
            // Brilho bem fraco (10% da cor do console) saindo de trás do
            // avatar e sumindo aos poucos, sem borda reta: o degradê já
            // chega transparente antes de qualquer beirada do bloco.
            background: `radial-gradient(closest-side, ${heartColor}1a, transparent)`,
          }}
        />
      ) : null}
      <div className="relative flex min-w-0 items-end gap-5">
        <Link to="/perfil" aria-label="Abrir meu perfil" className="relative shrink-0">
          <IdentityAvatar
            identity={identity}
            comfortBadge="lg"
            className="size-32 bg-gradient-to-br from-[#2a3f8f] to-[#1a2350] text-6xl font-black shadow-[0_0_0_4px_#010102,0_0_0_7px_var(--primary),0_0_36px_-6px_var(--primary)]"
          />
        </Link>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-muted-foreground">{greetingForDate(now)}</p>
          <p className="flex flex-wrap items-center gap-x-3 gap-y-2 text-5xl font-extrabold tracking-[-0.045em] lg:text-6xl">
            <span className="whitespace-nowrap">
              {identity.name}
              <span className="text-[0.36em] font-semibold tracking-normal text-primary">
                #{identity.tag}
              </span>
            </span>
            {identity.console ? (
              <span
                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/35 px-3 py-1 text-xs font-bold tracking-normal text-white/90 backdrop-blur-sm"
                title="Console do coração"
              >
                <span
                  aria-hidden="true"
                  className="size-2 rounded-full"
                  style={{ backgroundColor: heartColor ?? "#8b5cf6" }}
                />
                {sinceConsoleLabel(identity.console)}
              </span>
            ) : null}
          </p>
        </div>
      </div>

      {current ? (
        <div className="group relative flex w-full min-w-0 flex-1 items-center gap-3 overflow-hidden rounded-[22px] border border-white/10 bg-[#0b0912]/55 p-3.5 shadow-2xl backdrop-blur-xl backdrop-saturate-150 min-[1500px]:gap-4 xl:min-w-[35rem]">
          <Image
            src={current.cover}
            alt=""
            aria-hidden="true"
            fill
            className="scale-125 object-cover opacity-30 blur-[34px] saturate-150"
          />
          <div aria-hidden="true" className="absolute inset-0 bg-black/25" />
          {/* Capa com a mídia guardada atrás: no hover/foco ela desliza pra fora. */}
          <div className="relative h-[102px] w-[112px] shrink-0" aria-hidden="true">
            <SaveMedia kind={saveMediaKind(current.console)} phase={mediaPhase} />
            <Image
              src={current.cover}
              alt=""
              width={68}
              height={102}
              className="absolute left-0 top-0 z-10 aspect-[2/3] h-[102px] w-[68px] rounded-lg object-cover shadow-xl"
            />
          </div>
          <div className="relative min-w-[6.5rem] shrink basis-56">
            <p className="text-xs font-bold uppercase tracking-wider text-violet-200/90">
              Seu último save
            </p>
            <p className="truncate text-xl font-bold">{current.title}</p>
            <p className="truncate text-xs text-muted-foreground">
              {current.console} · {relativePlayedLabel(current.lastPlayedAt, now.getTime())}
              {current.playMinutes ? ` · ${current.playMinutes} min jogados` : ""}
            </p>
            <p className="mt-1 hidden text-xs text-white/60 min-[1500px]:block">
              Guardado no memory card, do jeitinho que você deixou.
            </p>
          </div>

          {/* Espaços do memory card: os outros jogos recentes. */}
          <div className="relative hidden min-w-0 flex-1 flex-col items-center gap-1.5 sm:flex">
            <p className="whitespace-nowrap text-[10px] font-bold uppercase tracking-wider text-white/50">
              MEMORY CARD · JOGADOS RECENTEMENTE
            </p>
            <div ref={slotRowRef} className="relative flex gap-2">
              {exiting ? (
                <div
                  aria-hidden="true"
                  ref={(el) => {
                    if (el && !el.dataset.saindo) {
                      el.dataset.saindo = "1";
                      el.animate(
                        [
                          { opacity: 1, transform: "translateX(0)" },
                          { opacity: 0, transform: "translateX(56px)" },
                        ],
                        { duration: 260, easing: "cubic-bezier(.22,1,.36,1)", fill: "forwards" },
                      );
                    }
                  }}
                  className="pointer-events-none absolute top-0 z-10 flex flex-col items-center gap-1 p-0.5"
                  style={{ left: exiting.left, width: exiting.width }}
                >
                  <Image
                    src={exiting.game.cover}
                    alt=""
                    width={56}
                    height={84}
                    className="h-[60px] w-10 rounded-md object-cover shadow-lg ring-1 ring-white/15 min-[1500px]:h-[84px] min-[1500px]:w-14"
                  />
                  <span className="h-[14px] min-[1500px]:h-[15px]" />
                </div>
              ) : null}
              {slots.map((slot, i) => {
                const key = slotKey(slot, i);
                const ref = (el: HTMLElement | null) => {
                  if (el) slotRefs.current.set(key, el);
                  else slotRefs.current.delete(key);
                };
                if (slot.kind === "game") {
                  const game = slot.game;
                  return (
                    <button
                      key={key}
                      ref={ref}
                      type="button"
                      onClick={() => swapSave(game)}
                      aria-label={`Continuar daqui: ${game.title}, jogado ${relativePlayedLabel(game.lastPlayedAt, now.getTime())}`}
                      className="group/slot relative flex w-11 flex-col items-center gap-1 rounded-lg p-0.5 transition-[transform,background-color] duration-200 ease-out hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary motion-reduce:transition-none motion-safe:hover:-translate-y-0.5 min-[1500px]:w-[62px]"
                    >
                      <Image
                        src={game.cover}
                        alt=""
                        width={56}
                        height={84}
                        className="h-[60px] w-10 rounded-md object-cover shadow-lg ring-1 ring-white/15 transition-[box-shadow] duration-200 group-hover/slot:ring-primary group-focus-visible/slot:ring-primary min-[1500px]:h-[84px] min-[1500px]:w-14"
                      />
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute bottom-7 left-1/2 z-20 w-max max-w-40 -translate-x-1/2 rounded-lg bg-black/85 px-2 py-1 text-center text-[11px] font-bold leading-tight text-white opacity-0 shadow-xl transition-opacity duration-150 group-hover/slot:opacity-100 group-focus-visible/slot:opacity-100 motion-reduce:transition-none"
                      >
                        {game.title}
                        <span className="block text-[10px] font-semibold text-violet-300">
                          Continuar daqui
                        </span>
                      </span>
                      <span className="w-full truncate text-center text-[9px] font-semibold text-white/65 min-[1500px]:text-[10px]">
                        {relativePlayedLabel(game.lastPlayedAt, now.getTime())}
                      </span>
                    </button>
                  );
                }
                if (slot.kind === "more") {
                  return (
                    <Link
                      key={key}
                      ref={ref}
                      to="/meus-jogos"
                      search={{ ordenar: "recentes" }}
                      aria-label={`Ver mais ${slot.count} jogos recentes em Meus jogos`}
                      className="group/slot relative flex w-11 flex-col items-center gap-1 rounded-lg p-0.5 transition-[transform,background-color] duration-200 ease-out hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary motion-reduce:transition-none motion-safe:hover:-translate-y-0.5 min-[1500px]:w-[62px]"
                    >
                      <span className="grid h-[60px] w-10 place-items-center rounded-md border border-dashed border-white/25 bg-black/35 text-base font-black text-white/85 shadow-lg ring-1 ring-transparent transition-[box-shadow,color] duration-200 group-hover/slot:text-white group-hover/slot:ring-primary group-focus-visible/slot:text-white group-focus-visible/slot:ring-primary min-[1500px]:h-[84px] min-[1500px]:w-14 min-[1500px]:text-xl">
                        +{slot.count}
                      </span>
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute bottom-7 left-1/2 z-20 w-max max-w-40 -translate-x-1/2 rounded-lg bg-black/85 px-2 py-1 text-center text-[11px] font-bold leading-tight text-white opacity-0 shadow-xl transition-opacity duration-150 group-hover/slot:opacity-100 group-focus-visible/slot:opacity-100 motion-reduce:transition-none"
                      >
                        Ver todos os recentes
                      </span>
                      <span className="w-full truncate text-center text-[9px] font-semibold text-white/65 min-[1500px]:text-[10px]">
                        recentes
                      </span>
                    </Link>
                  );
                }
                return (
                  <div
                    key={key}
                    ref={ref}
                    aria-hidden="true"
                    className="flex w-11 flex-col items-center gap-1 p-0.5 min-[1500px]:w-[62px]"
                  >
                    <span className="block h-[60px] w-10 rounded-md border border-dashed border-white/15 bg-black/25 min-[1500px]:h-[84px] min-[1500px]:w-14" />
                    <span aria-hidden="true" className="h-[14px] min-[1500px]:h-[15px]" />
                  </div>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            onClick={() => play(current)}
            aria-label={`Continuar jogando ${current.title}`}
            className="relative flex h-[54px] shrink-0 items-center gap-2 rounded-[14px] bg-primary px-4 text-base min-[1500px]:px-[26px] font-bold text-primary-foreground shadow-lg shadow-primary/30 transition-[filter] duration-200 hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none"
          >
            <Play className="size-4 fill-current" aria-hidden="true" />
            Jogar
          </button>
        </div>
      ) : (
        <div className="relative flex w-full min-w-0 flex-1 items-center gap-4 rounded-[22px] border border-white/10 bg-card/80 p-5 shadow-2xl backdrop-blur">
          <div className="min-w-0 flex-1">
            <p className="font-bold">Nenhum jogo jogado ainda</p>
            <p className="text-sm text-muted-foreground">
              Escolha um console e o último jogo aparece aqui pra continuar.
            </p>
          </div>
          <Link
            to="/consoles"
            className="shrink-0 rounded-xl bg-primary px-5 py-3 text-sm font-bold text-primary-foreground shadow-lg shadow-primary/30 transition hover:brightness-110"
          >
            Ver consoles
          </Link>
        </div>
      )}
    </div>
  );
}

/**
 * Mídia genérica do save (desenho original, sem logo de fabricante):
 * disco nos consoles de CD/DVD, cartucho nos de cartucho. Fica guardada
 * atrás da capa e desliza pra fora no hover e no foco do cartão; na
 * troca de save ela entra e sai (phase "in"/"out").
 */
function SaveMedia({
  kind,
  phase,
}: {
  kind: SaveMediaKind;
  phase: "normal" | "in" | "out";
}) {
  const slide =
    phase === "in"
      ? "translate-x-0 transition-transform duration-150 ease-in motion-reduce:transition-none"
      : phase === "out"
        ? "translate-x-[44px] transition-transform duration-150 ease-out motion-reduce:transition-none"
        : "transition-transform duration-300 ease-out motion-reduce:transition-none motion-safe:group-hover:translate-x-[44px] motion-safe:group-focus-within:translate-x-[44px]";
  if (kind === "disco") {
    return (
      <svg
        viewBox="0 0 100 100"
        className={`absolute left-[2px] top-[5px] size-[92px] drop-shadow-xl ${
          phase === "normal"
            ? "motion-safe:group-hover:rotate-[24deg] motion-safe:group-focus-within:rotate-[24deg]"
            : phase === "out"
              ? "rotate-[24deg]"
              : ""
        } ${slide}`}
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="save-disc" cx="38%" cy="34%" r="80%">
            <stop offset="0%" stopColor="#f4f4f5" />
            <stop offset="45%" stopColor="#c7c9d9" />
            <stop offset="78%" stopColor="#8b8fa8" />
            <stop offset="100%" stopColor="#5b5f78" />
          </radialGradient>
        </defs>
        <circle cx="50" cy="50" r="48" fill="url(#save-disc)" />
        <circle cx="50" cy="50" r="48" fill="none" stroke="rgb(255 255 255 / 0.35)" strokeWidth="1.5" />
        <circle cx="50" cy="50" r="34" fill="none" stroke="rgb(90 80 180 / 0.28)" strokeWidth="7" />
        <circle cx="50" cy="50" r="20" fill="none" stroke="rgb(255 255 255 / 0.4)" strokeWidth="1.5" />
        <circle cx="50" cy="50" r="11" fill="#17141f" />
        <circle cx="50" cy="50" r="11" fill="none" stroke="rgb(255 255 255 / 0.55)" strokeWidth="2" />
        <path d="M22 30a36 36 0 0 1 22-13" fill="none" stroke="rgb(255 255 255 / 0.65)" strokeWidth="4" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 72 96"
      className={`absolute left-[3px] top-[6px] h-[90px] w-[68px] drop-shadow-xl ${
        phase === "normal"
          ? "motion-safe:group-hover:-rotate-3 motion-safe:group-focus-within:-rotate-3"
          : phase === "out"
            ? "-rotate-3"
            : ""
      } ${slide}`}
      aria-hidden="true"
    >
      <rect x="3" y="3" width="66" height="90" rx="7" fill="#2a2735" stroke="rgb(255 255 255 / 0.22)" strokeWidth="1.5" />
      <rect x="10" y="10" width="52" height="42" rx="4" fill="#4c3a78" />
      <rect x="10" y="10" width="52" height="42" rx="4" fill="none" stroke="rgb(255 255 255 / 0.18)" />
      <path d="M18 42c7-12 13-18 18-18s11 6 18 18" fill="none" stroke="#c4b5fd" strokeWidth="3" strokeLinecap="round" />
      <circle cx="50" cy="20" r="4" fill="#e9d5ff" />
      {[62, 69, 76].map((y) => (
        <rect key={y} x="12" y={y} width="48" height="3.5" rx="1.75" fill="rgb(255 255 255 / 0.16)" />
      ))}
      <rect x="24" y="84" width="24" height="6" rx="2" fill="#17141f" />
    </svg>
  );
}
