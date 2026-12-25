import { Link } from "@tanstack/react-router";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import {
  ArrowDownUp,
  BookOpen,
  Check,
  Compass,
  Dices,
  Heart,
  Home,
  Library,
  LogOut,
  Minus,
  Plus,
  RotateCcw,
  Search,
  Settings,
  SquareCheckBig,
  Trash2,
  Undo2,
  UserRound,
  X,
} from "lucide-react";
import { launchGame } from "@/components/arena/moments/moments";
import { playBpSound, type BpSoundName } from "@/lib/big-picture-sounds";
import { useProfileIdentity } from "@/lib/profile";
import { useAccess } from "@/components/arena/access/access";
import { GameGrid } from "./game-grid";
import { GameSheet } from "./game-sheet";
import { ShatterLayer, playGlass, type ShatterHandle } from "./game-shatter";
import { getSteamOwnedGames, getSteamStoreItems, searchSteamStore } from "@/lib/steam-api";
import {
  STORE_GAMES,
  daysAgo,
  hoursLabel,
  matchScore,
  plain,
  steamApiGame,
  storeSearchUrl,
  useSteamLibrary,
  type SteamGame,
} from "./steam-games";
import {
  AccountPage,
  Backdrop,
  HelpPage,
  HomePage,
  SettingsPage,
  StoreList,
  type SteamSettings,
} from "./steam-pages";
import "./steam-fonts.css";
import "./steam-app.css";

/**
 * O Vyron Steam de quem comprou: tela cheia, menu próprio e só jogos da
 * Steam. A cor de tudo vem do jogo em destaque. Remover quebra a capa em
 * pedaços; devolver junta os pedaços de novo.
 */
const NAV = [
  { id: "inicio", label: "Início", icon: Home },
  { id: "biblioteca", label: "Biblioteca", icon: Library },
  { id: "descobrir", label: "Descobrir", icon: Compass },
  { id: "favoritos", label: "Favoritos", icon: Heart },
] as const;
const NAV_ACCOUNT = [
  { id: "conta", label: "Conta", icon: UserRound },
  { id: "configuracoes", label: "Configurações", icon: Settings },
  { id: "instrucoes", label: "Instruções", icon: BookOpen },
] as const;
type Section = (typeof NAV)[number]["id"] | (typeof NAV_ACCOUNT)[number]["id"];

const FILTERS = [
  { id: "todos", label: "Todos", test: () => true },
  { id: "novos", label: "Nunca abri", test: (game: SteamGame) => game.hours === 0 },
  { id: "amigos", label: "Com amigos", test: (game: SteamGame) => game.friends.length > 0 },
  {
    id: "completos",
    label: "Todas as conquistas",
    test: (game: SteamGame) => game.total > 1 && game.got === game.total,
  },
] as const;
type Filter = (typeof FILTERS)[number]["id"] | "removidos";

const never = 1e6;
const ORDERS = [
  {
    id: "recentes",
    label: "Jogados por último",
    by: (a: SteamGame, b: SteamGame) => (a.sessions[0] ?? never) - (b.sessions[0] ?? never),
  },
  { id: "horas", label: "Mais jogados", by: (a: SteamGame, b: SteamGame) => b.hours - a.hours },
  {
    id: "nome",
    label: "De A a Z",
    by: (a: SteamGame, b: SteamGame) => a.title.localeCompare(b.title, "pt-BR"),
  },
] as const;

/** Largura mínima da capa em cada tamanho, em px. */
const SIZES = [132, 176, 236] as const;
const SETTINGS_KEY = "vyron.steam.settings.v1";
const STEAM_ID_KEY = "vyron.steam.id.v1";

const ACCOUNT_ERRORS = {
  "missing-key":
    "Falta a chave da Steam no servidor (STEAM_API_KEY nos Secrets). Sem ela, a biblioteca fica no exemplo.",
  "bad-id": "Não achei esse perfil. Cole o SteamID64 ou o link do seu perfil da Steam.",
  private:
    "A Steam não mostrou os jogos: deixe o perfil público e os “detalhes dos jogos” públicos nas configurações de privacidade.",
  "steam-down": "A Steam não respondeu agora. Tente de novo daqui a pouco.",
} as const;
const UNDO_MS = 9000;
/** O sorteio: quantas capas acende antes de parar. */
const DRAW_HOPS = 18;

type Saved = SteamSettings & { size: number; order: number };
const DEFAULTS: Saved = { sounds: true, light: true, size: 1, order: 0 };

function loadSettings(): Saved {
  try {
    const saved: unknown = JSON.parse(window.localStorage.getItem(SETTINGS_KEY) ?? "{}");
    if (!saved || typeof saved !== "object") return DEFAULTS;
    const record = saved as Record<string, unknown>;
    const pick = (value: unknown, limit: number, fallback: number) =>
      typeof value === "number" && Number.isInteger(value) && value >= 0 && value < limit
        ? value
        : fallback;
    return {
      sounds: record["sounds"] !== false,
      light: record["light"] !== false,
      size: pick(record["size"], SIZES.length, DEFAULTS.size),
      order: pick(record["order"], ORDERS.length, DEFAULTS.order),
    };
  } catch {
    return DEFAULTS;
  }
}

const isField = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable || /^(input|textarea|select)$/i.test(target.tagName));

export function SteamApp() {
  const me = useProfileIdentity();
  // Quem só comprou o Vyron Steam ainda não tem Vyron pra voltar.
  const exit = useAccess().vyron ? "Voltar pro Vyron" : "Conhecer o Vyron";
  /** Jogos da conta da Steam; null = ainda no exemplo. */
  const [account, setAccount] = useState<readonly SteamGame[] | null>(null);
  const [steamId, setSteamId] = useState("");
  const [accountNote, setAccountNote] = useState("");
  const [connecting, setConnecting] = useState(false);
  /** Resultado da busca na loja da Steam (Descobrir), pelo termo digitado. */
  const [storeFound, setStoreFound] = useState<readonly SteamGame[] | null>(null);
  const [searching, setSearching] = useState(false);
  const library = useSteamLibrary(account ?? undefined);
  const [section, setSection] = useState<Section>("inicio");
  const [filter, setFilter] = useState<Filter>("todos");
  const [query, setQuery] = useState("");
  const [settings, setSettings] = useState<Saved>(DEFAULTS);
  const [featured, setFeatured] = useState<SteamGame | null>(null);
  const [sheet, setSheet] = useState<SteamGame | null>(null);
  const [closing, setClosing] = useState(false);
  const [selected, setSelected] = useState<readonly string[] | null>(null);
  const [undo, setUndo] = useState<readonly SteamGame[]>([]);
  const [joining, setJoining] = useState<readonly string[]>([]);
  const [marked, setMarked] = useState<string | null>(null);
  /** Confirmação visível ao adicionar pelo Descobrir. */
  const [addedNotice, setAddedNotice] = useState<{ title: string; key: number } | null>(null);

  const search = useRef<HTMLInputElement>(null);
  const scroll = useRef<HTMLDivElement>(null);
  const pieces = useRef<ShatterHandle>(null);
  const covers = useRef(new Map<string, HTMLElement>());
  const drawTimer = useRef(0);
  const undoTimer = useRef(0);
  const addedTimer = useRef(0);
  /** Quem recebe o foco depois que a lista mudar. */
  const focusNext = useRef<string | null>(null);

  useEffect(() => {
    setSettings(loadSettings());
    return () => {
      window.clearTimeout(drawTimer.current);
      window.clearTimeout(undoTimer.current);
      window.clearTimeout(addedTimer.current);
    };
  }, []);

  /* ---------- conta da Steam (Biblioteca de verdade) ---------- */
  const connect = useCallback(async (input: string) => {
    if (!input.trim() || connecting) return;
    setConnecting(true);
    setAccountNote("Buscando seus jogos na Steam…");
    try {
      const result = await getSteamOwnedGames({ data: { steamId: input } });
      if (!result.ok) {
        setAccountNote(ACCOUNT_ERRORS[result.error]);
        return;
      }
      setAccount(
        result.games.map((game) =>
          steamApiGame(game.app, game.title, {
            line: "Na sua biblioteca da Steam.",
            minutes: game.minutes,
            lastPlayed: game.lastPlayed,
            cover: game.cover,
            wide: game.wide,
          }),
        ),
      );
      setSteamId(result.steamId);
      setAccountNote("");
      try {
        window.localStorage.setItem(STEAM_ID_KEY, result.steamId);
      } catch {
        // Sem armazenamento: vale só nesta visita.
      }
    } catch {
      setAccountNote(ACCOUNT_ERRORS["steam-down"]);
    } finally {
      setConnecting(false);
    }
  }, [connecting]);

  useEffect(() => {
    let saved = "";
    try {
      saved = window.localStorage.getItem(STEAM_ID_KEY) ?? "";
    } catch {
      saved = "";
    }
    if (saved) {
      setSteamId(saved);
      void connect(saved);
    }
    // Só na abertura: depois, quem manda é o botão de conectar.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const disconnect = () => {
    setAccount(null);
    setSteamId("");
    setAccountNote("");
    try {
      window.localStorage.removeItem(STEAM_ID_KEY);
    } catch {
      // Sem armazenamento: nada pra apagar.
    }
  };

  const coverRef = useCallback((id: string, node: HTMLElement | null) => {
    if (node) covers.current.set(id, node);
    else covers.current.delete(id);
  }, []);
  const sound = (name: BpSoundName) => {
    if (settings.sounds) playBpSound(name);
  };
  const change = (next: Partial<Saved>) =>
    setSettings((current) => {
      const all = { ...current, ...next };
      try {
        window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(all));
      } catch {
        // Sem armazenamento: vale só nesta visita.
      }
      return all;
    });

  const addGame = (game: SteamGame) => {
    sound("select");
    library.add(game);
    window.clearTimeout(addedTimer.current);
    setAddedNotice({ title: game.title, key: Date.now() });
    addedTimer.current = window.setTimeout(() => setAddedNotice(null), 6000);
  };

  /* ---------- o que aparece ---------- */
  const order = ORDERS[settings.order] ?? ORDERS[0];
  const recent = library.games
    .filter((game) => game.sessions.length > 0)
    .sort(ORDERS[0].by)
    .slice(0, 9);
  /* Início: adicionados primeiro, depois jogados por último e, se não
     tiver nenhum dos dois (conta ligada sem sessão, por exemplo), o
     resto da biblioteca. Tendo jogo na biblioteca, o Início nunca fica
     vazio — adicionado não tem sessão, então não entrava em `recent`. */
  const addedGames = library.added.flatMap(
    (entry) => library.games.find((game) => game.app === entry.app) ?? [],
  );
  const homeGames = [
    ...addedGames,
    ...recent,
    ...[...library.games].sort((a, b) => b.hours - a.hours),
  ]
    .filter((game, index, list) => list.findIndex((item) => item.app === game.app) === index)
    .slice(0, 9);
  const favoriteIds = [...new Set([...library.favorites, ...library.wishes])];
  const lovedById = new Map<string, SteamGame>();
  for (const game of library.games) {
    if (favoriteIds.includes(game.id)) lovedById.set(game.id, game);
  }
  for (const game of library.wishGames) {
    if (!lovedById.has(game.id)) lovedById.set(game.id, game);
  }
  for (const game of STORE_GAMES) {
    if (library.wishes.includes(game.id) && !lovedById.has(game.id)) lovedById.set(game.id, game);
  }
  const loved = [...lovedById.values()].filter((game) => !library.removedIds.includes(game.id));
  const base =
    section === "favoritos"
      ? loved
      : filter === "removidos"
        ? library.removed
        : library.games.filter(FILTERS.find((item) => item.id === filter)?.test ?? (() => true));
  const term = plain(query);
  const found = (games: readonly SteamGame[]) =>
    games
      .map((game) => ({ game, score: matchScore(game, term) }))
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score || order.by(a.game, b.game))
      .map((item) => item.game);
  const inRemoved = section === "biblioteca" && filter === "removidos";
  const shown = term ? found(base) : inRemoved ? [...base] : [...base].sort(order.by);
  const ownedApps = new Set(library.games.map((game) => game.app));
  /* No Descobrir quem já está na biblioteca continua na lista, com o
     botão "Adicionado" — trocar de aba e voltar não volta pra
     "Adicionar" nem faz o card sumir. Na busca da Biblioteca ele já
     aparece na grade, então lá a seção da loja só mostra os de fora. */
  const shop = term
    ? (storeFound ?? found(STORE_GAMES))
    : [...STORE_GAMES].sort(
        (a, b) => Number(library.wishes.includes(b.id)) - Number(library.wishes.includes(a.id)),
      );
  const shopOutside = shop.filter((game) => !ownedApps.has(game.app));
  const outside = term && !inRemoved ? found(library.removed) : [];
  const listing = section === "biblioteca" || section === "favoritos";
  const home = featured && homeGames.includes(featured) ? featured : homeGames[0];
  const lit =
    sheet ??
    (section === "inicio" ? home : listing ? (featured ?? shown[0]) : (featured ?? homeGames[0]));
  /* Favoritos antigos do Descobrir guardaram só o id: busca nome/capa. */
  const missingWishApps = library.wishes
    .filter((id) => !lovedById.has(id))
    .map((id) => Number(id.replace(/^steam-/, "")))
    .filter((app) => Number.isInteger(app) && app > 0);
  const missingWishKey = missingWishApps.join(",");
  useEffect(() => {
    if (!missingWishKey) return;
    let alive = true;
    getSteamStoreItems({ data: { apps: missingWishKey.split(",").map(Number) } })
      .then((items) => {
        if (alive) {
          library.rememberWishGames(
            items
              .filter((item) => item.title)
              .map((item) => steamApiGame(item.app, item.title, { image: item.image, cover: item.cover, wide: item.wide })),
          );
        }
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [missingWishKey]);

  /* Adicionados/favoritados guardados podem ter a capa antiga do CDN,
     que em jogo novo dá 404 e caía na miniatura ampliada: troca pela
     library_600x900 certa (caminho com hash) assim que abrir. */
  const storedArtKey = [...library.added, ...library.wishGames].map((game) => game.app).join(",");
  useEffect(() => {
    if (!storedArtKey) return;
    let alive = true;
    getSteamStoreItems({ data: { apps: storedArtKey.split(",").map(Number) } })
      .then((items) => {
        if (alive) {
          library.refreshArt(
            items
              .filter((item) => item.cover || item.wide)
              .map((item) => steamApiGame(item.app, item.title, { image: item.image, cover: item.cover, wide: item.wide })),
          );
        }
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storedArtKey]);

  const note = (game: SteamGame) =>
    game.hours === 0
      ? "Nunca aberto"
      : order.id === "recentes"
        ? daysAgo(game.sessions[0]).replace(/^./, (letter) => letter.toUpperCase())
        : hoursLabel(game.hours);

  /* Descobrir (e o “na loja” da busca): a loja da Steam inteira. */
  useEffect(() => {
    if (term.length < 2) {
      setStoreFound(null);
      setSearching(false);
      return;
    }
    setSearching(true);
    let alive = true;
    const timer = window.setTimeout(() => {
      searchSteamStore({ data: { term: query.trim() } })
        .then((items) => {
          if (!alive) return;
          setStoreFound(
            items.map((item) =>
              steamApiGame(item.app, item.title, {
                line: "",
                image: item.image,
                cover: item.cover,
                wide: item.wide,
              }),
            ),
          );
        })
        .catch(() => {
          if (alive) setStoreFound(null);
        })
        .finally(() => {
          if (alive) setSearching(false);
        });
    }, 350);
    return () => {
      alive = false;
      window.clearTimeout(timer);
    };
  }, [term, query]);

  /* ---------- andar pela tela ---------- */
  const stopDraw = () => {
    window.clearTimeout(drawTimer.current);
    setMarked(null);
  };
  const go = (next: Section) => {
    if (next === section) return;
    sound("section");
    stopDraw();
    setSelected(null);
    setSection(next);
    if (next !== "biblioteca" && next !== "favoritos" && next !== "descobrir") setQuery("");
  };
  const pickFilter = (next: Filter) => {
    sound("move");
    stopDraw();
    setSelected(null);
    setFeatured(null);
    setFilter(next);
  };
  const type = (text: string) => {
    stopDraw();
    if (section !== "biblioteca" && section !== "descobrir" && section !== "favoritos")
      setSection("biblioteca");
    // Busca nova olha a biblioteca toda, não só o filtro que sobrou.
    if (!query && text) setFilter("todos");
    // A tela passa a acender com o primeiro resultado.
    setFeatured(null);
    setQuery(text);
  };
  useEffect(() => {
    scroll.current?.scrollTo({ top: 0 });
  }, [section, filter, term]);

  const open = (game: SteamGame) => {
    sound("select");
    stopDraw();
    setFeatured(game);
    setClosing(false);
    setSheet(game);
  };
  const closeSheet = () => {
    if (!sheet || closing) return;
    sound("back");
    setClosing(true);
  };
  const step = (by: 1 | -1) => {
    const list = section === "inicio" ? homeGames : shown;
    const at = list.findIndex((game) => game.id === sheet?.id);
    const next = list[(at + by + list.length) % list.length];
    if (at < 0 || !next) return;
    sound("move");
    setFeatured(next);
    setSheet(next);
  };
  const play = (game: SteamGame) =>
    launchGame({ id: game.id, title: game.title, console: "PC", cover: game.cover });
  const favorite = (game: SteamGame) => {
    sound("favorite");
    const lovedAlready = library.favorites.includes(game.id) || library.wishes.includes(game.id);
    if (!lovedAlready) {
      library.toggleFavorite(game.id);
      return;
    }
    if (library.favorites.includes(game.id)) library.toggleFavorite(game.id);
    if (library.wishes.includes(game.id)) library.toggleWish(game);
  };

  /* ---------- remover e devolver ---------- */
  const remove = (games: readonly SteamGame[], from?: HTMLElement | null) => {
    const last = games[games.length - 1];
    if (!last) return;
    stopDraw();
    if (settings.sounds) playGlass(false);
    games.forEach((game, index) => {
      const cover = from ?? covers.current.get(game.id);
      if (cover) pieces.current?.shatter(cover, game.tint, index * 45);
      library.remove(game.id);
    });
    const gone = new Set(games.map((game) => game.id));
    const at = shown.findIndex((game) => game.id === last.id);
    const left = (game: SteamGame) => !gone.has(game.id);
    focusNext.current = (shown.slice(at).find(left) ?? [...shown].reverse().find(left))?.id ?? null;
    if (featured && gone.has(featured.id)) setFeatured(null);
    setSelected(null);
    setSheet(null);
    setClosing(false);
    setUndo(games);
    window.clearTimeout(undoTimer.current);
    undoTimer.current = window.setTimeout(() => setUndo([]), UNDO_MS);
  };
  const restore = (games: readonly SteamGame[]) => {
    if (games.length === 0) return;
    if (settings.sounds) playGlass(true);
    const ids = games.map((game) => game.id);
    library.restore(ids);
    window.clearTimeout(undoTimer.current);
    setUndo([]);
    setFeatured(games[0] ?? null);
    // Um por um, na lista de removidos, ele só sai dali. Os outros casos
    // terminam na biblioteca, com as capas se montando.
    if (inRemoved && library.removed.length > ids.length) return;
    if (section !== "favoritos") setSection("biblioteca");
    setFilter("todos");
    focusNext.current = ids[0] ?? null;
    setJoining(ids);
  };
  const arriving = useRef<readonly string[]>([]);
  useLayoutEffect(() => {
    if (joining.length === 0 || arriving.current === joining) return;
    arriving.current = joining;
    const first = covers.current.get(joining[0] ?? "");
    first?.scrollIntoView({ block: "nearest" });
    const done = () => setJoining((current) => (current === joining ? [] : current));
    for (const id of joining) {
      const cover = covers.current.get(id);
      const game = shown.find((item) => item.id === id);
      if (cover && game) pieces.current?.join(cover, game.tint, done);
    }
    // Se nenhuma delas está na tela (um filtro ligado), nada fica escondido.
    if (!joining.some((id) => covers.current.has(id))) done();
  });
  useEffect(() => {
    const id = focusNext.current;
    if (!id) return;
    focusNext.current = null;
    const rail = document.querySelector<HTMLElement>('.sg-rail [aria-pressed="true"]');
    (covers.current.get(id) ?? rail)?.focus({ preventScroll: true });
  });

  /* ---------- sortear ---------- */
  const draw = () => {
    const winner = shown[Math.floor(Math.random() * shown.length)];
    if (!winner || marked) return;
    const view = scroll.current?.getBoundingClientRect();
    const visible = shown.filter((game) => {
      const box = covers.current.get(game.id)?.getBoundingClientRect();
      return box && view && box.top < view.bottom - 40 && box.bottom > view.top + 40;
    });
    let before = "";
    const hop = (left: number) => {
      if (left === 0) {
        covers.current.get(winner.id)?.scrollIntoView({ block: "nearest" });
        setMarked(winner.id);
        setFeatured(winner);
        sound("select");
        drawTimer.current = window.setTimeout(() => {
          setMarked(null);
          open(winner);
        }, 750);
        return;
      }
      const others = visible.filter((game) => game.id !== before);
      const next = others[Math.floor(Math.random() * others.length)] ?? winner;
      before = next.id;
      setMarked(next.id);
      sound("move");
      // Vai perdendo velocidade até parar.
      drawTimer.current = window.setTimeout(
        () => hop(left - 1),
        70 + (1 - left / DRAW_HOPS) ** 3 * 330,
      );
    };
    hop(DRAW_HOPS);
  };

  /* ---------- teclado ---------- */
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || document.querySelector(".vm-launch")) return;
      const { key } = event;
      if (key === "Escape") {
        if (sheet) closeSheet();
        else if (marked) stopDraw();
        else if (selected) setSelected(null);
        else if (query) {
          setQuery("");
          search.current?.blur();
        } else return;
        event.preventDefault();
        return;
      }
      if (sheet) {
        if (key !== "ArrowLeft" && key !== "ArrowRight") return;
        // Entre os botões as setas andam normalmente; nas pontas, troca de jogo.
        const buttons = [...document.querySelectorAll<HTMLElement>(".sg-sheet .sg-actions > *")];
        const at = buttons.indexOf(document.activeElement as HTMLElement);
        if (at < 0 || (key === "ArrowLeft" ? at > 0 : at < buttons.length - 1)) return;
        event.preventDefault();
        step(key === "ArrowLeft" ? -1 : 1);
        return;
      }
      if (isField(event.target)) return;
      if ((event.ctrlKey || event.metaKey) && key.toLowerCase() === "z" && undo.length > 0) {
        event.preventDefault();
        restore(undo);
        return;
      }
      if (event.ctrlKey || event.metaKey || event.altKey || key.length !== 1 || key === " ") return;
      event.preventDefault();
      type(query + key);
      search.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const mark = (game: SteamGame) => {
    sound("move");
    setSelected((current) =>
      current?.includes(game.id)
        ? current.filter((id) => id !== game.id)
        : [...(current ?? []), game.id],
    );
  };
  const chosen = shown.filter((game) => selected?.includes(game.id));

  const navButton = (item: (typeof NAV)[number] | (typeof NAV_ACCOUNT)[number]) => (
    <button
      key={item.id}
      type="button"
      title={item.label}
      aria-current={section === item.id ? "page" : undefined}
      onClick={() => go(item.id)}
    >
      <item.icon className="size-5" aria-hidden="true" />
      <span>{item.label}</span>
      {item.id === "favoritos" && loved.length > 0 && <small>{loved.length}</small>}
    </button>
  );

  const heading =
    section === "biblioteca"
      ? {
          title: "Biblioteca",
          text: `${library.games.length} ${library.games.length === 1 ? "jogo" : "jogos"} da sua Steam`,
        }
      : section === "descobrir"
        ? { title: "Descobrir", text: "Adicione com um clique. Os que já são seus ficam marcados." }
        : section === "favoritos"
          ? { title: "Favoritos", text: "Os que você marcou com o coração" }
          : { title: NAV_ACCOUNT.find((item) => item.id === section)?.label ?? "", text: "" };

  return (
    <div
      className="sg-app"
      data-section={section}
      data-light={settings.light ? "" : undefined}
      style={{ "--sg-tint": settings.light && lit ? lit.tint : "#5c6b80" } as CSSProperties}
    >
      <Backdrop game={settings.light || section === "inicio" ? lit : undefined} />

      <aside className="sg-side">
        <div className="sg-brand">
          <img src="/images/vyron-logo.svg" alt="" draggable={false} />
          <b>
            Vyron <span>Steam</span>
          </b>
        </div>
        <nav aria-label="Vyron Steam">{NAV.map(navButton)}</nav>
        <nav aria-label="Conta do Vyron Steam">{NAV_ACCOUNT.map(navButton)}</nav>
        <Link to="/" title={exit} className="sg-exit">
          <LogOut className="size-5" aria-hidden="true" />
          <span>{exit}</span>
        </Link>
      </aside>

      <div className="sg-main">
        <header className="sg-top">
          {section !== "inicio" && (
            <div className="sg-heading">
              <h1>{heading.title}</h1>
              <p>{heading.text}</p>
            </div>
          )}
          <label className="sg-search">
            <Search className="size-6" aria-hidden="true" />
            <input
              ref={search}
              type="text"
              value={query}
              placeholder="Digite o nome de um jogo"
              aria-label="Pesquisar jogos"
              autoComplete="off"
              spellCheck={false}
              onChange={(event) => type(event.target.value)}
              onKeyDown={(event) => {
                if (event.key !== "Enter" && event.key !== "ArrowDown") return;
                const first = shown[0];
                if (!first || !listing) return;
                // Leva pra primeira capa, sem o Enter já abrir o jogo.
                event.preventDefault();
                covers.current.get(first.id)?.focus();
              }}
            />
            {query && (
              <button
                type="button"
                aria-label="Limpar a pesquisa"
                onClick={() => {
                  setQuery("");
                  search.current?.focus();
                }}
              >
                <X className="size-5" aria-hidden="true" />
              </button>
            )}
          </label>
        </header>

        {listing && (
          <div className="sg-bar">
            {section === "biblioteca" && (
              <div className="sg-filters" role="group" aria-label="Filtrar">
                {FILTERS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={filter === item.id}
                    onClick={() => pickFilter(item.id)}
                  >
                    {item.label}
                  </button>
                ))}
                {(library.removed.length > 0 || filter === "removidos") && (
                  <button
                    type="button"
                    aria-pressed={filter === "removidos"}
                    onClick={() => pickFilter("removidos")}
                  >
                    Removidos <small>{library.removed.length}</small>
                  </button>
                )}
              </div>
            )}
            <div className="sg-tools-bar">
              {inRemoved ? (
                library.removed.length > 0 && (
                  <button type="button" onClick={() => restore(library.removed)}>
                    <RotateCcw className="size-[18px]" aria-hidden="true" />
                    Devolver todos
                  </button>
                )
              ) : (
                <>
                  <button
                    type="button"
                    aria-label={`Ordem: ${order.label}. Trocar`}
                    onClick={() => {
                      sound("move");
                      change({ order: (settings.order + 1) % ORDERS.length });
                    }}
                  >
                    <ArrowDownUp className="size-[18px]" aria-hidden="true" />
                    {order.label}
                  </button>
                  <button
                    type="button"
                    aria-pressed={selected !== null}
                    onClick={() => {
                      sound("move");
                      stopDraw();
                      setSelected(selected ? null : []);
                    }}
                  >
                    <SquareCheckBig className="size-[18px]" aria-hidden="true" />
                    Organizar
                  </button>
                  <button
                    type="button"
                    disabled={shown.length < 2 || selected !== null}
                    onClick={() => (marked ? stopDraw() : draw())}
                  >
                    <Dices className="size-[18px]" aria-hidden="true" />
                    Sortear
                  </button>
                </>
              )}
              <span className="sg-zoom" role="group" aria-label="Tamanho das capas">
                <button
                  type="button"
                  aria-label="Capas menores"
                  disabled={settings.size === 0}
                  onClick={() => change({ size: settings.size - 1 })}
                >
                  <Minus className="size-[18px]" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label="Capas maiores"
                  disabled={settings.size === SIZES.length - 1}
                  onClick={() => change({ size: settings.size + 1 })}
                >
                  <Plus className="size-[18px]" aria-hidden="true" />
                </button>
              </span>
            </div>
          </div>
        )}

        <div ref={scroll} className="sg-scroll">
          {section === "inicio" &&
            (home ? (
              <HomePage
                game={home}
                recent={homeGames}
                heading={
                  addedGames.length > 0
                    ? recent.length > 0
                      ? "Adicionados e recentes"
                      : "Adicionados por último"
                    : recent.length > 0
                      ? "Jogados por último"
                      : "Seus jogos"
                }
                onFeature={(game) => {
                  if (game.id === home.id) return;
                  sound("move");
                  setFeatured(game);
                }}
                onPlay={play}
                onOpen={open}
              />
            ) : (
              <div className="sg-empty">
                <h2>Nenhum jogo pra continuar</h2>
                <button type="button" className="sg-button" onClick={() => go("biblioteca")}>
                  Ir pra Biblioteca
                </button>
              </div>
            ))}

          {listing && (
            <>
              {section === "biblioteca" && (
                <form
                  className="sg-steamid"
                  onSubmit={(event) => {
                    event.preventDefault();
                    void connect(steamId);
                  }}
                >
                  <label>
                    <b>{account ? "Sua conta da Steam" : "Ligar sua conta da Steam"}</b>
                    <small>
                      {account
                        ? `${account.length} jogos da sua conta.`
                        : "Cole seu SteamID64 ou o link do perfil e a biblioteca vira a sua, de verdade. O perfil precisa estar público."}
                    </small>
                  </label>
                  <input
                    type="text"
                    value={steamId}
                    placeholder="SteamID64 ou steamcommunity.com/id/seunome"
                    aria-label="Seu SteamID ou link do perfil da Steam"
                    autoComplete="off"
                    spellCheck={false}
                    onChange={(event) => setSteamId(event.target.value)}
                  />
                  <button type="submit" className="sg-button sg-button-main" disabled={connecting}>
                    {connecting ? "Buscando…" : account ? "Atualizar" : "Conectar"}
                  </button>
                  {account && (
                    <button type="button" className="sg-button" onClick={disconnect}>
                      Desligar
                    </button>
                  )}
                  {accountNote && (
                    <p className="sg-steamid-note" role="status">
                      {accountNote}
                    </p>
                  )}
                </form>
              )}
              <GameGrid
                games={shown}
                size={SIZES[settings.size] ?? SIZES[1]}
                favorites={favoriteIds}
                joining={joining}
                selected={selected}
                marked={marked}
                removed={inRemoved}
                note={note}
                coverRef={coverRef}
                onOpen={(game) => (inRemoved ? restore([game]) : open(game))}
                onPlay={play}
                onFavorite={favorite}
                onRemove={(game) => remove([game])}
                onMark={mark}
                onFeature={(game) => {
                  if (!marked && !sheet) setFeatured(game);
                }}
              />
              {outside.length > 0 && (
                <p className="sg-outside">
                  Você removeu {outside.map((game) => game.title).join(", ")}.
                  <button type="button" onClick={() => restore(outside)}>
                    <Undo2 className="size-4" aria-hidden="true" />
                    Devolver
                  </button>
                </p>
              )}
              {shown.length === 0 && outside.length === 0 && (
                <div className="sg-empty">
                  <h2>
                    {term
                      ? `Você não tem nenhum “${query.trim()}”`
                      : section === "favoritos"
                        ? "Nenhum favorito ainda"
                        : inRemoved
                          ? "Nada removido"
                          : library.games.length === 0
                            ? "Você removeu todos os jogos"
                            : "Nenhum jogo aqui"}
                  </h2>
                  {term ? (
                    shopOutside.length === 0 && (
                      <a
                        href={storeSearchUrl(query.trim())}
                        target="_blank"
                        rel="noreferrer"
                        className="sg-button"
                      >
                        <Search className="size-4" aria-hidden="true" />
                        Procurar na loja da Steam
                      </a>
                    )
                  ) : section === "favoritos" ? (
                    <p>Clique no coração de uma capa e o jogo aparece nesta aba.</p>
                  ) : library.games.length === 0 ? (
                    <button
                      type="button"
                      className="sg-button"
                      onClick={() => restore(library.removed)}
                    >
                      <RotateCcw className="size-4" aria-hidden="true" />
                      Devolver todos
                    </button>
                  ) : (
                    <button type="button" className="sg-button" onClick={() => pickFilter("todos")}>
                      Ver todos os jogos
                    </button>
                  )}
                </div>
              )}
              {term && shopOutside.length > 0 && !inRemoved && (
                <>
                  <h2 className="sg-between">Na loja da Steam</h2>
                  <StoreList
                    games={shopOutside}
                    wishes={library.wishes}
                    inLibrary={library.games.map((game) => game.id)}
                    onWish={(game) => {
                      sound("favorite");
                      library.toggleWish(game);
                    }}
                    onAdd={addGame}
                  />
                </>
              )}
            </>
          )}

          {section === "descobrir" &&
            (searching && term ? (
              <div className="sg-empty">
                <h2>Procurando “{query.trim()}” na loja da Steam…</h2>
              </div>
            ) : shop.length > 0 ? (
              <StoreList
                games={shop}
                wishes={library.wishes}
                inLibrary={library.games.map((game) => game.id)}
                onWish={(game) => {
                  sound("favorite");
                  library.toggleWish(game);
                }}
                onAdd={addGame}
              />
            ) : (
              <div className="sg-empty">
                <h2>Nenhum “{query.trim()}” na loja da Steam</h2>
                <a
                  href={storeSearchUrl(query.trim())}
                  target="_blank"
                  rel="noreferrer"
                  className="sg-button"
                >
                  <Search className="size-4" aria-hidden="true" />
                  Procurar na loja da Steam
                </a>
              </div>
            ))}

          {section === "conta" && (
            <AccountPage
              me={me}
              games={library.games}
              removed={library.removed.length}
              connected={account !== null}
            />
          )}
          {section === "configuracoes" && (
            <SettingsPage
              settings={settings}
              onChange={(key, value) => change({ [key]: value })}
              removed={library.removed.length}
              onRestoreAll={() => restore(library.removed)}
            />
          )}
          {section === "instrucoes" && <HelpPage />}
        </div>
      </div>

      {selected && (
        <div className="sg-dock" role="toolbar" aria-label="Jogos marcados">
          <b>
            {chosen.length === 0
              ? "Clique nas capas pra marcar"
              : `${chosen.length} ${chosen.length === 1 ? "marcado" : "marcados"}`}
          </b>
          <button
            type="button"
            className="sg-button"
            onClick={() =>
              setSelected(chosen.length === shown.length ? [] : shown.map((game) => game.id))
            }
          >
            {chosen.length === shown.length && shown.length > 0 ? "Desmarcar" : "Marcar todos"}
          </button>
          <button
            type="button"
            className="sg-button"
            disabled={chosen.length === 0}
            onClick={() => {
              sound("favorite");
              library.favoriteAll(chosen.map((game) => game.id));
              setSelected(null);
            }}
          >
            <Heart className="size-[18px]" aria-hidden="true" />
            Favoritar
          </button>
          <button
            type="button"
            className="sg-button sg-button-main"
            disabled={chosen.length === 0}
            onClick={() => remove(chosen)}
          >
            <Trash2 className="size-[18px]" aria-hidden="true" />
            Remover
          </button>
          <button
            type="button"
            className="sg-round"
            aria-label="Sair do modo organizar"
            onClick={() => setSelected(null)}
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>
      )}

      <div aria-live="polite">
        {addedNotice && (
          <div key={addedNotice.key} className="sg-dock sg-added" role="status">
            <span className="sg-added-check" aria-hidden="true">
              <Check className="size-5" />
            </span>
            <b>
              <span>Adicionado à biblioteca:</span> {addedNotice.title}
            </b>
            <button
              type="button"
              className="sg-button sg-button-main"
              onClick={() => {
                setAddedNotice(null);
                go("biblioteca");
              }}
            >
              Ver biblioteca
            </button>
            <button
              type="button"
              className="sg-round"
              aria-label="Fechar confirmação"
              onClick={() => setAddedNotice(null)}
            >
              <X className="size-5" aria-hidden="true" />
            </button>
          </div>
        )}
        {undo.length > 0 && listing && !selected && !sheet && (
          <div
            key={undo[0]?.id}
            className="sg-dock sg-undo"
            style={{ "--sg-undo": `${UNDO_MS}ms` } as CSSProperties}
          >
            <b>
              {undo.length === 1 ? `${undo[0]?.title} removido` : `${undo.length} jogos removidos`}
            </b>
            <button
              type="button"
              className="sg-button sg-button-main"
              onClick={() => restore(undo)}
            >
              <Undo2 className="size-[18px]" aria-hidden="true" />
              Desfazer
            </button>
          </div>
        )}
      </div>

      {sheet && (
        <GameSheet
          game={sheet}
          from={() =>
            (section === "inicio"
              ? document.querySelector<HTMLElement>('.sg-rail [aria-pressed="true"]')
              : covers.current.get(sheet.id)
            )?.getBoundingClientRect() ?? null
          }
          closing={closing}
          favorite={favoriteIds.includes(sheet.id)}
          onPlay={() => play(sheet)}
          onFavorite={() => favorite(sheet)}
          onRemove={(cover) => remove([sheet], cover)}
          onStep={
            (section === "inicio" ? homeGames : shown).some((game) => game.id === sheet.id)
              ? step
              : null
          }
          onClose={closeSheet}
          onClosed={() => {
            setSheet(null);
            setClosing(false);
            focusNext.current = sheet.id;
          }}
        />
      )}
      <ShatterLayer ref={pieces} />
    </div>
  );
}
