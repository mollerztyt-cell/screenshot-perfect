import { useEffect, useState } from "react";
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
  onlineExampleAt,
  relativePlayedLabel,
  saveMediaKind,
  sinceConsoleLabel,
  type SaveMediaKind,
} from "@/lib/home";

/**
 * Faixa do perfil sobre o hero, como no modelo: avatar grande com selos,
 * saudação pelo horário, nome#tag, online e cartão "Continuar jogando"
 * com o último jogo de verdade da lista de instalados.
 * O número de online é exemplo rotulado — presença real só com contas.
 */
export function ProfileStrip() {
  const identity = useProfileIdentity();
  const [now, setNow] = useState(() => new Date());
  const [games, setGames] = useState<InstalledGame[]>([]);

  useEffect(() => {
    setGames(loadInstalledGames());
    const id = setInterval(() => setNow(new Date()), 20_000);
    return () => clearInterval(id);
  }, []);

  const current = continueGame(games);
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

  return (
    <div className="relative flex flex-col gap-6 xl:flex-row xl:items-end xl:gap-10">
      {heartColor ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-x-6 -bottom-16 top-0 opacity-70 transition-opacity duration-300 motion-reduce:transition-none"
          style={{
            background: `radial-gradient(560px 260px at 14% 55%, ${heartColor}30, transparent 70%), radial-gradient(640px 280px at 62% 60%, rgb(139 92 246 / 0.20), transparent 72%)`,
          }}
        />
      ) : null}
      <div className="relative flex shrink-0 items-end gap-5">
        <Link to="/perfil" aria-label="Abrir meu perfil" className="relative shrink-0">
          <IdentityAvatar
            identity={identity}
            comfortBadge="lg"
            className="size-32 bg-gradient-to-br from-[#2a3f8f] to-[#1a2350] text-6xl font-black shadow-[0_0_0_4px_#010102,0_0_0_7px_var(--primary),0_0_36px_-6px_var(--primary)]"
          />
        </Link>
        <div>
          <p className="text-sm font-semibold text-muted-foreground">{greetingForDate(now)}</p>
          <p className="flex flex-wrap items-center gap-x-3 gap-y-2 text-5xl font-extrabold tracking-[-0.045em] lg:text-6xl">
            <span>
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
          <p className="mt-1 flex items-center gap-2 text-sm font-semibold">
            <span className="relative flex size-2" aria-hidden="true">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-60 motion-reduce:animate-none" />
              <span className="relative inline-flex size-2 rounded-full bg-emerald-400" />
            </span>
            {onlineExampleAt(now)} online
            <span className="text-xs font-medium text-muted-foreground">(exemplo)</span>
          </p>
        </div>
      </div>

      {current ? (
        <div className="group relative flex w-full min-w-0 flex-1 items-center gap-4 overflow-hidden rounded-[22px] border border-white/10 p-3.5 shadow-2xl">
          <Image
            src={current.cover}
            alt=""
            aria-hidden="true"
            fill
            className="scale-125 object-cover opacity-40 blur-[34px] saturate-150"
          />
          <div aria-hidden="true" className="absolute inset-0 bg-background/45" />
          {/* Capa com a mídia guardada atrás: no hover/foco ela desliza pra fora. */}
          <div className="relative h-[102px] w-[112px] shrink-0" aria-hidden="true">
            <SaveMedia kind={saveMediaKind(current.console)} />
            <Image
              src={current.cover}
              alt=""
              width={68}
              height={102}
              className="absolute left-0 top-0 z-10 aspect-[2/3] h-[102px] w-[68px] rounded-lg object-cover shadow-xl"
            />
          </div>
          <div className="relative min-w-0 flex-1">
            <p className="text-xs font-bold uppercase tracking-wider text-violet-200/90">
              Seu último save
            </p>
            <p className="truncate text-xl font-bold">{current.title}</p>
            <p className="text-xs text-muted-foreground">
              {current.console} · {relativePlayedLabel(current.lastPlayedAt, now.getTime())}
              {current.playMinutes ? ` · ${current.playMinutes} min jogados` : ""}
            </p>
            <p className="mt-1 text-xs text-white/60">
              Guardado no memory card, do jeitinho que você deixou.
            </p>
          </div>
          <button
            type="button"
            onClick={() => play(current)}
            aria-label={`Continuar jogando ${current.title}`}
            className="relative flex h-[54px] shrink-0 items-center gap-2 rounded-[14px] bg-primary px-[26px] text-base font-bold text-primary-foreground shadow-lg shadow-primary/30 transition-[filter] duration-200 hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none"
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
 * atrás da capa e desliza pra fora no hover e no foco do cartão.
 */
function SaveMedia({ kind }: { kind: SaveMediaKind }) {
  const slide =
    "transition-transform duration-300 ease-out motion-reduce:transition-none motion-safe:group-hover:translate-x-[44px] motion-safe:group-focus-within:translate-x-[44px]";
  if (kind === "disco") {
    return (
      <svg
        viewBox="0 0 100 100"
        className={`absolute left-[2px] top-[5px] size-[92px] drop-shadow-xl motion-safe:group-hover:rotate-[24deg] motion-safe:group-focus-within:rotate-[24deg] ${slide}`}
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
      className={`absolute left-[3px] top-[6px] h-[90px] w-[68px] drop-shadow-xl motion-safe:group-hover:-rotate-3 motion-safe:group-focus-within:-rotate-3 ${slide}`}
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
