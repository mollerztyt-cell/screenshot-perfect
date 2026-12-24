import { useEffect, useState } from "react";
import { fetchGameMetadata, normalizeTitle, type FetchedMetadata } from "./metadata-api";
import type { Game } from "./data";

/**
 * Preenche SÓ o que falta (capa/descrição) de fontes gratuitas.
 * Regra de ouro, igual à do Irori: nunca substitui o que já existe
 * nem uma escolha manual — manual vence tudo, existente vence busca,
 * busca só entra em campo vazio.
 */
export type GameMetadata = { cover?: string; description?: string };

const CACHE_KEY = "vyron.metadataCache.v1";
const MANUAL_KEY = "vyron.manualMetadata.v1";

export const metadataKey = (game: Pick<Game, "title" | "platform">): string =>
  `${normalizeTitle(game.platform)}|${normalizeTitle(game.title)}`;

function readStore(key: string): Record<string, GameMetadata> {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(key) ?? "{}");
    return typeof parsed === "object" && parsed !== null ? parsed as Record<string, GameMetadata> : {};
  } catch { return {}; }
}
function writeStore(key: string, value: Record<string, GameMetadata>): void {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* sem storage */ }
}

/** Escolha manual da pessoa: fica salva e nenhuma busca passa por cima. */
export function setManualMetadata(game: Pick<Game, "title" | "platform">, metadata: GameMetadata): void {
  const store = readStore(MANUAL_KEY);
  store[metadataKey(game)] = { ...store[metadataKey(game)], ...metadata };
  writeStore(MANUAL_KEY, store);
}
export const getManualMetadata = (game: Pick<Game, "title" | "platform">): GameMetadata =>
  readStore(MANUAL_KEY)[metadataKey(game)] ?? {};
export const getCachedMetadata = (game: Pick<Game, "title" | "platform">): GameMetadata =>
  readStore(CACHE_KEY)[metadataKey(game)] ?? {};

/**
 * Junta manual + existente + buscado sem substituir nada:
 * campo só recebe valor da busca se estiver vazio nos dois primeiros.
 */
export function mergeMetadata(
  game: Pick<Game, "cover" | "description">,
  manual: GameMetadata,
  fetched: Partial<FetchedMetadata> | GameMetadata,
): Required<GameMetadata> {
  return {
    cover: manual.cover || game.cover || fetched.cover || "",
    description: manual.description || game.description || fetched.description || "",
  };
}

export const needsMetadata = (game: Pick<Game, "cover" | "description">, manual: GameMetadata): boolean =>
  !(manual.cover || game.cover) || !(manual.description || game.description);

/**
 * Capa/descrição finais do jogo. Se falta algo, busca uma vez nas
 * fontes gratuitas, guarda em cache e preenche só o vazio.
 */
export function useFilledMetadata(game: Game | undefined): Required<GameMetadata> & { source: string } {
  const [fetched, setFetched] = useState<FetchedMetadata>({ cover: "", description: "", source: "" });
  const key = game ? metadataKey(game) : "";
  useEffect(() => {
    setFetched({ cover: "", description: "", source: "" });
    if (!game) return;
    const manual = getManualMetadata(game);
    if (!needsMetadata(game, manual)) return;
    const cached = getCachedMetadata(game);
    if (cached.cover || cached.description) {
      setFetched({ cover: cached.cover ?? "", description: cached.description ?? "", source: "" });
      if (!needsMetadata(game, { ...manual, ...cached })) return;
    }
    let alive = true;
    fetchGameMetadata({ data: { title: game.title } })
      .then((result) => {
        if (!alive || (!result.cover && !result.description)) return;
        const store = readStore(CACHE_KEY);
        // Cache também não substitui: só grava campo que ainda está vazio.
        const previous = store[key] ?? {};
        store[key] = {
          cover: previous.cover || result.cover || undefined,
          description: previous.description || result.description || undefined,
        };
        writeStore(CACHE_KEY, store);
        setFetched(result);
      })
      .catch(() => {});
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  if (!game) return { cover: "", description: "", source: "" };
  const manual = getManualMetadata(game);
  const cached = getCachedMetadata(game);
  const merged = mergeMetadata(game, manual, {
    cover: fetched.cover || cached.cover || "",
    description: fetched.description || cached.description || "",
  });
  return { ...merged, source: fetched.source };
}
