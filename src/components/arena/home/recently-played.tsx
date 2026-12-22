import { useEffect, useState } from "react";
import { toast } from "sonner";
import Image from "@/components/arena/image";
import { loadInstalledGames, saveInstalledGames, type InstalledGame } from "@/lib/installed-games";
import { recentlyPlayedGames, relativePlayedLabel } from "@/lib/home";

/**
 * "Jogados recentemente" com os instalados de verdade, do último jogado
 * pro mais antigo, com título e tempo sobre a capa como no modelo.
 */
export function RecentlyPlayed() {
  const [games, setGames] = useState<InstalledGame[]>([]);

  useEffect(() => {
    setGames(loadInstalledGames());
  }, []);

  const recent = recentlyPlayedGames(games);
  if (recent.length === 0) return null;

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
    <section aria-labelledby="jogados-recentemente">
      <h2 id="jogados-recentemente" className="mb-5 text-xl font-bold">
        Jogados recentemente
      </h2>
      <div className="no-scrollbar -mx-2 flex gap-4 overflow-x-auto overscroll-x-contain px-2 py-2">
        {recent.map((game) => (
          <button
            key={game.id}
            type="button"
            onClick={() => play(game)}
            className="group relative aspect-[186/280] w-48 shrink-0 overflow-hidden rounded-xl text-left ring-2 ring-transparent transition-[transform,box-shadow] duration-180 ease-out motion-reduce:transition-none motion-safe:hover:-translate-y-1 hover:shadow-2xl hover:shadow-primary/20 hover:ring-primary"
          >
            <Image src={game.cover} alt="" fill sizes="192px" className="object-cover" />
            <span className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/90 via-black/55 to-transparent p-3 pt-10">
              <span className="block truncate text-sm font-bold text-white">{game.title}</span>
              <span className="block text-xs text-white/70">
                {relativePlayedLabel(game.lastPlayedAt)}
                {game.playMinutes ? ` · ${game.playMinutes} min` : ""}
              </span>
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
