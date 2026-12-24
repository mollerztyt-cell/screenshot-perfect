import { useEffect, useMemo, useRef, useState } from "react";
import { consoleLibraries, type Game } from "@/lib/data";
import type { CatalogOverride } from "@/lib/admin-content";
import { plain } from "./admin-shared";

export const CONSOLES = Object.entries(consoleLibraries).map(([key, def]) => ({
  key,
  title: def.title,
}));

const PAGE = 60;

/**
 * O catálogo de um console, já com o que o painel pôs e tirou. Recarrega
 * quando as regras mudam. version avisa que a arte larga chegou: ela
 * entra nos mesmos jogos um pouco depois da lista.
 */
export function useCatalog(consoleKey: string, rules: readonly CatalogOverride[]) {
  const signature = rules
    .filter((rule) => rule.consoleKey === consoleKey)
    .map((rule) => `${rule.id}${rule.active}${rule.title}${rule.coverUrl}${rule.badge}`)
    .join("|");
  const [state, setState] = useState<{ key: string; games: Game[]; failed: boolean }>({
    key: "",
    games: [],
    failed: false,
  });
  const [version, setVersion] = useState(0);
  useEffect(() => {
    let alive = true;
    const timers: number[] = [];
    const load = consoleLibraries[consoleKey]?.load();
    load
      ?.then((games) => {
        if (!alive) return;
        setState({ key: consoleKey, games, failed: false });
        for (const wait of [300, 1200, 3000])
          timers.push(window.setTimeout(() => setVersion((now) => now + 1), wait));
      })
      .catch(() => alive && setState({ key: consoleKey, games: [], failed: true }));
    return () => {
      alive = false;
      timers.forEach((timer) => window.clearTimeout(timer));
    };
  }, [consoleKey, signature]);
  const ready = state.key === consoleKey;
  return { games: ready ? state.games : [], ready, failed: ready && state.failed, version };
}

/** Busca e entrega aos poucos: tem console com milhares de jogos. */
export function useGameList(games: readonly Game[], query: string, reset: string) {
  const term = plain(query);
  const found = useMemo(() => {
    if (!term) return games;
    const words = term.split(/\s+/);
    return games
      .filter((game) => {
        const title = plain(game.title);
        return words.every((word) => title.includes(word));
      })
      .sort(
        (a, b) => Number(plain(b.title).startsWith(term)) - Number(plain(a.title).startsWith(term)),
      );
  }, [games, term]);
  const [limit, setLimit] = useState(PAGE);
  useEffect(() => setLimit(PAGE), [term, reset]);
  const end = useRef<HTMLDivElement>(null);
  const more = found.length > limit;
  useEffect(() => {
    const node = end.current;
    if (!node || !more) return;
    const watcher = new IntersectionObserver(
      ([entry]) => entry?.isIntersecting && setLimit((now) => now + PAGE),
      { rootMargin: "600px" },
    );
    watcher.observe(node);
    return () => watcher.disconnect();
  }, [more, limit]);
  return { found, shown: found.slice(0, limit), end };
}
