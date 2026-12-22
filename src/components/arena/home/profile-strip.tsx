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
    <div className="flex flex-col gap-6 xl:flex-row xl:items-center xl:gap-10">
      <div className="flex items-center gap-5">
        <Link to="/perfil" aria-label="Abrir meu perfil" className="relative shrink-0">
          <IdentityAvatar
            identity={identity}
            className="size-32 bg-gradient-to-br from-[#2a3f8f] to-[#1a2350] text-6xl font-black ring-4 ring-primary shadow-[0_0_60px_-10px] shadow-primary lg:size-36"
          />
          {comfort ? (
            <span
              className="absolute -bottom-1 left-1/2 flex size-9 -translate-x-1/2 items-center justify-center rounded-full bg-background"
              title="Vyron Comfort"
            >
              <Gem className="size-4 text-primary" aria-hidden="true" />
            </span>
          ) : null}
        </Link>
        <div>
          <p className="text-sm font-semibold text-muted-foreground">{greetingForDate(now)}</p>
          <p className="text-5xl font-black tracking-tight lg:text-6xl">
            {identity.name}
            <span className="text-2xl font-bold text-muted-foreground">#{identity.tag}</span>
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
        <div className="flex w-full max-w-xl items-center gap-4 rounded-2xl border border-white/10 bg-card/80 p-3.5 shadow-2xl backdrop-blur">
          <Image
            src={current.cover}
            alt={`Capa de ${current.title}`}
            width={68}
            height={90}
            className="h-24 w-[68px] rounded-lg object-cover"
          />
          <div className="min-w-0 flex-1">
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
            className="flex shrink-0 items-center gap-2 rounded-xl bg-primary px-6 py-3.5 text-base font-bold text-primary-foreground shadow-lg shadow-primary/30 transition hover:brightness-110"
          >
            <Play className="size-4 fill-current" aria-hidden="true" />
            Jogar
          </button>
        </div>
      ) : (
        <div className="flex w-full max-w-xl items-center gap-4 rounded-2xl border border-white/10 bg-card/80 p-5 shadow-2xl backdrop-blur">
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
