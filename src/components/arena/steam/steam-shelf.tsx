import { useCallback, useEffect, useMemo, useState } from "react";
import { STORE_SHOWS } from "@/components/arena/connections/store-games";
import type { RoomArt } from "@/components/arena/multiplayer/living-room";

/**
 * Os jogos do Vyron que a pessoa colocou na biblioteca da Steam. A Steam
 * aceita jogo de fora como atalho, com nome e capa próprios; no app de
 * Windows, `add` e `remove` gravam esse atalho. Aqui é só demonstração:
 * a escolha fica neste navegador e nada muda na Steam de ninguém.
 */
const STORAGE_KEY = "vyron.steam.shortcuts.v1";
/** Quantos jogos de exemplo já estavam na biblioteca. */
const OWNED_COUNT = 5;

export type ShelfGame = {
  id: string;
  title: string;
  console: string;
  cover: string;
  art: RoomArt;
  /** Veio do Vyron (e não da própria Steam). */
  fromVyron: boolean;
};

export const OWNED: readonly ShelfGame[] = (STORE_SHOWS["steam"]?.games ?? [])
  .slice(0, OWNED_COUNT)
  .map((game) => ({
    id: `steam-${game.id}`,
    title: game.title,
    console: "PC",
    cover: game.cover,
    art: {
      wide: `https://cdn.cloudflare.steamstatic.com/steam/apps/${game.id}/library_hero.jpg`,
      cover: game.cover,
    },
    fromVyron: false,
  }));

/** Jogos da mesa de teste da apresentação (pedidos pelo Junior). */
const TEST_GAMES: readonly ShelfGame[] = [
  {
    id: "vyron-test-spider-man-2",
    title: "Marvel's Spider-Man 2",
    console: "PlayStation 5",
    cover: "https://cdn.cloudflare.steamstatic.com/steam/apps/2651280/library_600x900.jpg",
    art: {
      wide: "https://cdn.cloudflare.steamstatic.com/steam/apps/2651280/library_hero.jpg",
      cover: "https://cdn.cloudflare.steamstatic.com/steam/apps/2651280/library_600x900.jpg",
    },
    fromVyron: true,
  },
  {
    id: "vyron-test-god-of-war-ragnarok",
    title: "God of War Ragnarök",
    console: "PlayStation 5",
    cover: "https://cdn.cloudflare.steamstatic.com/steam/apps/2322010/library_600x900.jpg",
    art: {
      wide: "https://cdn.cloudflare.steamstatic.com/steam/apps/2322010/library_hero.jpg",
      cover: "https://cdn.cloudflare.steamstatic.com/steam/apps/2322010/library_600x900.jpg",
    },
    fromVyron: true,
  },
];

function loadIds(): string[] {
  try {
    const saved: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "[]");
    if (!Array.isArray(saved)) return [];
    return [...new Set(saved.filter((id): id is string => typeof id === "string"))];
  } catch {
    return [];
  }
}

export function useSteamShelf() {
  // Lido depois de montar, pra página do servidor e do navegador baterem.
  const [ready, setReady] = useState(false);
  const [mine, setMine] = useState<ShelfGame[]>([]);
  const [ids, setIds] = useState<string[]>([]);

  useEffect(() => {
    setMine([...TEST_GAMES]);
    setIds(loadIds());
    setReady(true);
  }, []);

  const change = useCallback((next: (current: string[]) => string[]) => {
    setIds((current) => {
      const list = next(current);
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
      } catch {
        // Sem armazenamento: vale só nesta visita.
      }
      return list;
    });
  }, []);

  const add = useCallback(
    (id: string) => change((list) => [id, ...list.filter((item) => item !== id)]),
    [change],
  );
  const remove = useCallback(
    (id: string) => change((list) => list.filter((item) => item !== id)),
    [change],
  );

  // Jogo desinstalado do Vyron sai da prateleira junto.
  const added = useMemo(
    () => ids.flatMap((id) => mine.find((game) => game.id === id) ?? []),
    [ids, mine],
  );

  return { ready, mine, added, add, remove };
}
