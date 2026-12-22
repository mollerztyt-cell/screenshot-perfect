import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Gem, Play } from "lucide-react";
import { toast } from "sonner";
import Image from "@/components/arena/image";
import { IdentityAvatar } from "@/components/arena/identity-avatar";
import { greetingForDate, useProfileIdentity } from "@/lib/profile";
import { useComfort } from "@/lib/comfort";
import { loadInstalledGames, saveInstalledGames, type InstalledGame } from "@/lib/installed-games";
import { continueGame, onlineExampleAt, relativePlayedLabel } from "@/lib/home";

/**
 * Faixa do perfil sobre o hero, como no modelo: avatar grande com selos,
 * saudação pelo horário, nome#tag, online e cartão "Continuar jogando"
 * com o último jogo de verdade da lista de instalados.
 * O número de online é exemplo rotulado — presença real só com contas.
 */
export function ProfileStrip() {
  const identity = useProfileIdentity();
  const comfort = useComfort();
  const [now, setNow] = useState(() => new Date());
  const [games, setGames] = useState<InstalledGame[]>([]);

  useEffect(() => {
    setGames(loadInstalledGames());
    const id = setInterval(() => setNow(new Date()), 20_000);
    return () => clearInterval(id);
  }, []);

  const current = continueGame(games);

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
    <div className="flex flex-col gap-6 xl:flex-row xl:items-end xl:gap-10">
      <div className="flex items-end gap-5">
        <Link to="/perfil" aria-label="Abrir meu perfil" className="relative shrink-0">
          <IdentityAvatar
            identity={identity}
            className="size-32 bg-gradient-to-br from-[#2a3f8f] to-[#1a2350] text-6xl font-black shadow-[0_0_0_4px_#010102,0_0_0_7px_var(--primary),0_0_36px_-6px_var(--primary)]"
          />
          {comfort ? (
            <span
              className="absolute bottom-0 left-1/2 flex size-9 translate-y-1/3 -translate-x-1/2 items-center justify-center rounded-full bg-background ring-2 ring-primary"
              title="Vyron Comfort"
            >
              <Gem className="size-4 text-primary" aria-hidden="true" />
            </span>
          ) : null}
        </Link>
        <div>
          <p className="text-sm font-semibold text-muted-foreground">{greetingForDate(now)}</p>
          <p className="text-5xl font-extrabold tracking-[-0.045em] lg:text-6xl">
            {identity.name}
            <span className="text-[0.36em] font-semibold tracking-normal text-primary">
              #{identity.tag}
            </span>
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
        <div className="relative flex w-full items-center gap-4 overflow-hidden rounded-[22px] border border-white/10 p-3.5 shadow-2xl xl:w-[clamp(420px,34vw,520px)]">
          <Image
            src={current.cover}
            alt=""
            aria-hidden="true"
            fill
            className="scale-125 object-cover opacity-40 blur-[34px] saturate-150"
          />
          <div aria-hidden="true" className="absolute inset-0 bg-background/45" />
          <Image
            src={current.cover}
            alt={`Capa de ${current.title}`}
            width={68}
            height={102}
            className="relative aspect-[2/3] h-[102px] w-[68px] shrink-0 rounded-lg object-cover"
          />
          <div className="relative min-w-0 flex-1">
            <p className="text-xs font-semibold text-muted-foreground">Continuar jogando</p>
            <p className="truncate text-xl font-bold">{current.title}</p>
            <p className="text-xs text-muted-foreground">
              {current.console} · {relativePlayedLabel(current.lastPlayedAt, now.getTime())}
              {current.playMinutes ? ` · ${current.playMinutes} min` : ""}
            </p>
          </div>
          <button
            type="button"
            onClick={() => play(current)}
            className="relative flex h-[54px] shrink-0 items-center gap-2 rounded-[14px] bg-primary px-[26px] text-base font-bold text-primary-foreground shadow-lg shadow-primary/30 transition hover:brightness-110"
          >
            <Play className="size-4 fill-current" aria-hidden="true" />
            Jogar
          </button>
        </div>
      ) : (
        <div className="flex w-full items-center gap-4 rounded-[22px] border border-white/10 bg-card/80 p-5 shadow-2xl backdrop-blur xl:w-[clamp(420px,34vw,520px)]">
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
