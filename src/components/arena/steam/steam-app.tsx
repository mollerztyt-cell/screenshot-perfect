import { Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  Check,
  Compass,
  Heart,
  Home,
  Library,
  LogOut,
  Play,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  UserRound,
  Users,
} from "lucide-react";
import { STORE_SHOWS } from "@/components/arena/connections/store-games";
import Image from "@/components/arena/image";
import { launchGame } from "@/components/arena/moments/moments";
import { GameArt, hideBroken } from "@/components/arena/multiplayer/living-room";
import { useProfileIdentity } from "@/lib/profile";
import { cn } from "@/lib/utils";
import { VYRON_STEAM_PRICE } from "@/lib/vyron-steam";
import { OWNED, useSteamShelf, type ShelfGame } from "./steam-shelf";
import "./steam-app.css";

/**
 * Área própria do Vyron Steam, depois da compra: tela cheia, lateral
 * própria e nenhuma parte do Vyron principal. É outro produto dentro
 * do mesmo app — por isso o verde, no lugar do roxo do Vyron.
 */
type Section =
  | "inicio"
  | "biblioteca"
  | "descobrir"
  | "favoritos"
  | "online"
  | "conta"
  | "configuracoes"
  | "instrucoes";

const NAV: Array<{ id: Section; label: string; icon: typeof Home }> = [
  { id: "inicio", label: "Início", icon: Home },
  { id: "biblioteca", label: "Biblioteca", icon: Library },
  { id: "descobrir", label: "Descobrir", icon: Compass },
  { id: "favoritos", label: "Favoritos", icon: Heart },
  { id: "online", label: "Online", icon: Users },
];
const NAV_CONTA: Array<{ id: Section; label: string; icon: typeof Home }> = [
  { id: "conta", label: "Conta", icon: UserRound },
  { id: "configuracoes", label: "Configurações", icon: Settings },
  { id: "instrucoes", label: "Instruções", icon: BookOpen },
];

const FAVORITES_KEY = "vyron.steam.favorites.v1";
const SETTINGS_KEY = "vyron.steam.settings.v1";

type AppGame = ShelfGame & { inLibrary: boolean };

const DISCOVER: AppGame[] = (STORE_SHOWS["steam"]?.games ?? []).map((game) => ({
  id: `steam-${game.id}`,
  title: game.title,
  console: "PC",
  cover: game.cover,
  art: {
    wide: `https://cdn.cloudflare.steamstatic.com/steam/apps/${game.id}/library_hero.jpg`,
    cover: game.cover,
  },
  fromVyron: false,
  inLibrary: OWNED.some((owned) => owned.id === `steam-${game.id}`),
}));

function loadFavorites(): string[] {
  try {
    const saved: unknown = JSON.parse(window.localStorage.getItem(FAVORITES_KEY) ?? "[]");
    return Array.isArray(saved)
      ? [...new Set(saved.filter((id): id is string => typeof id === "string"))]
      : [];
  } catch {
    return [];
  }
}

function GameCard({
  game,
  favorite,
  onOpen,
  onFavorite,
  action,
}: {
  game: AppGame;
  favorite: boolean;
  onOpen: () => void;
  onFavorite: () => void;
  action?: { label: string; run: () => void; danger?: boolean };
}) {
  return (
    <li className="vsa-card">
      <button type="button" className="vsa-card-cover" onClick={onOpen} aria-label={game.title}>
        <span>{game.title}</span>
        <Image cover src={game.cover} alt="" draggable={false} onError={hideBroken} />
        {game.fromVyron && (
          <img src="/images/vyron-logo.svg" alt="" className="vsa-mark" draggable={false} />
        )}
      </button>
      <div className="vsa-card-row">
        <span className="min-w-0">
          <b>{game.title}</b>
          <small>{game.fromVyron ? `Do seu Vyron · ${game.console}` : "Na sua Steam"}</small>
        </span>
        <button
          type="button"
          className={cn("vsa-heart", favorite && "is-on")}
          aria-pressed={favorite}
          aria-label={favorite ? `Tirar ${game.title} dos favoritos` : `Favoritar ${game.title}`}
          onClick={onFavorite}
        >
          <Heart className={cn("size-4", favorite && "fill-current")} aria-hidden="true" />
        </button>
      </div>
      {action && (
        <button
          type="button"
          className={cn("vsa-card-action", action.danger && "is-danger")}
          onClick={action.run}
        >
          {action.label}
        </button>
      )}
    </li>
  );
}

export function SteamApp() {
  const me = useProfileIdentity();
  const { ready, mine, added, add, remove } = useSteamShelf();
  const [section, setSection] = useState<Section>("inicio");
  const [featuredId, setFeaturedId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [favorites, setFavorites] = useState<string[]>([]);
  const [settings, setSettings] = useState({ sounds: true, openHere: true });

  useEffect(() => {
    setFavorites(loadFavorites());
    try {
      const saved: unknown = JSON.parse(window.localStorage.getItem(SETTINGS_KEY) ?? "{}");
      if (saved && typeof saved === "object") {
        const record = saved as Record<string, unknown>;
        setSettings({
          sounds: record["sounds"] !== false,
          openHere: record["openHere"] !== false,
        });
      }
    } catch {
      // Sem armazenamento: vale o padrão.
    }
  }, []);

  const library: AppGame[] = useMemo(
    () => [
      ...added.map((game) => ({ ...game, inLibrary: true })),
      ...OWNED.map((game) => ({ ...game, inLibrary: true })),
    ],
    [added],
  );
  const waiting: AppGame[] = mine
    .filter((game) => !added.some((item) => item.id === game.id))
    .map((game) => ({ ...game, inLibrary: false }));
  const all = useMemo(() => {
    const byId = new Map<string, AppGame>();
    for (const game of [...library, ...waiting, ...DISCOVER]) {
      if (!byId.has(game.id)) byId.set(game.id, game);
    }
    return [...byId.values()];
  }, [library, waiting]);
  const featured =
    all.find((game) => game.id === featuredId) ??
    library[0] ??
    DISCOVER.find((game) => game.title === "Cyberpunk 2077") ??
    DISCOVER[0];
  const favoriteGames = all.filter((game) => favorites.includes(game.id));
  const term = query.trim().toLowerCase();
  const match = (game: AppGame) => !term || game.title.toLowerCase().includes(term);

  const toggleFavorite = (id: string) => {
    setFavorites((current) => {
      const next = current.includes(id) ? current.filter((item) => item !== id) : [id, ...current];
      try {
        window.localStorage.setItem(FAVORITES_KEY, JSON.stringify(next));
      } catch {
        // Sem armazenamento: vale só nesta visita.
      }
      return next;
    });
  };
  const saveSetting = (key: keyof typeof settings, value: boolean) => {
    setSettings((current) => {
      const next = { ...current, [key]: value };
      try {
        window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
      } catch {
        // Sem armazenamento: vale só nesta visita.
      }
      return next;
    });
  };
  const open = (game: AppGame) => {
    setFeaturedId(game.id);
    setSection("inicio");
  };
  const play = (game: AppGame) =>
    launchGame({ id: game.id, title: game.title, console: game.console, cover: game.cover });

  const navButton = (item: (typeof NAV)[number]) => (
    <button
      key={item.id}
      type="button"
      aria-current={section === item.id ? "page" : undefined}
      className={cn("vsa-nav-item", section === item.id && "is-active")}
      onClick={() => setSection(item.id)}
    >
      <item.icon className="size-5" aria-hidden="true" />
      {item.label}
      {item.id === "favoritos" && favorites.length > 0 && (
        <span className="vsa-nav-count">{favorites.length}</span>
      )}
    </button>
  );

  const grid = (games: AppGame[], empty: string, withActions = false) =>
    games.length === 0 ? (
      <p className="vsa-empty">{empty}</p>
    ) : (
      <ul className="vsa-grid">
        {games.map((game) => (
          <GameCard
            key={game.id}
            game={game}
            favorite={favorites.includes(game.id)}
            onOpen={() => open(game)}
            onFavorite={() => toggleFavorite(game.id)}
            action={
              !withActions
                ? undefined
                : game.fromVyron && game.inLibrary
                  ? { label: "Tirar da Steam", danger: true, run: () => remove(game.id) }
                  : game.fromVyron
                    ? { label: "Colocar na Steam", run: () => add(game.id) }
                    : undefined
            }
          />
        ))}
      </ul>
    );

  return (
    <div className="vsa-app">
      <aside className="vsa-side">
        <div className="vsa-brand">
          <img src="/images/vyron-logo.svg" alt="" draggable={false} />
          <span>
            <b>VYRON</b>
            <small>STEAM</small>
          </span>
        </div>
        <p className="vsa-side-title">Seu espaço</p>
        <nav aria-label="Vyron Steam">{NAV.map(navButton)}</nav>
        <p className="vsa-side-title">Conta</p>
        <nav aria-label="Conta do Vyron Steam">{NAV_CONTA.map(navButton)}</nav>
        <div className="vsa-side-spacer" />
        <div className="vsa-account">
          <span className="vsa-account-top">
            <ShieldCheck className="size-4" aria-hidden="true" />
            Conta conectada
          </span>
          <b>
            {me.name}
            <span className="vsa-tag">#{me.tag}</span>
          </b>
          <small>Vyron Steam ativo · {VYRON_STEAM_PRICE}</small>
        </div>
        <Link to="/" className="vsa-exit">
          <LogOut className="size-5" aria-hidden="true" />
          Voltar pro Vyron
        </Link>
      </aside>

      <div className="vsa-main">
        {section === "inicio" && featured && (
          <>
            <header className="vsa-head">
              <div>
                <p className="vsa-kicker">Seu espaço no Vyron Steam</p>
                <h1>Bem-vindo de volta, {me.name}.</h1>
                <p>Seus jogos do Vyron e da sua Steam, num lugar só.</p>
              </div>
              <button type="button" className="vsa-ghost" onClick={() => setSection("descobrir")}>
                <Compass className="size-4" aria-hidden="true" />
                Explorar jogos
              </button>
            </header>
            <section className="vsa-banner" aria-label={`Destaque: ${featured.title}`}>
              <GameArt art={featured.art} />
              <span className="vsa-banner-shade" aria-hidden="true" />
              <div className="vsa-banner-copy">
                <p className="vsa-kicker">
                  {featured.fromVyron ? "Do seu Vyron, na sua Steam" : "Em destaque"}
                </p>
                <h2>{featured.title}</h2>
                <p>
                  {featured.fromVyron
                    ? `${featured.console}, abre pelo Vyron e aparece na sua biblioteca.`
                    : "Já está na sua biblioteca, pronto pra jogar."}
                </p>
                <div className="vsa-banner-actions">
                  <button type="button" className="vsa-primary" onClick={() => play(featured)}>
                    <Play className="size-4 fill-current" aria-hidden="true" />
                    Jogar agora
                  </button>
                  <button
                    type="button"
                    className="vsa-ghost"
                    aria-pressed={favorites.includes(featured.id)}
                    onClick={() => toggleFavorite(featured.id)}
                  >
                    <Heart
                      className={cn("size-4", favorites.includes(featured.id) && "fill-current")}
                      aria-hidden="true"
                    />
                    Favoritar
                  </button>
                </div>
              </div>
              <ul className="vsa-banner-rail" aria-label="Trocar o destaque">
                {DISCOVER.slice(5, 11).map((game) => (
                  <li key={game.id}>
                    <button
                      type="button"
                      aria-pressed={featured.id === game.id}
                      aria-label={game.title}
                      className={cn(featured.id === game.id && "is-active")}
                      onClick={() => setFeaturedId(game.id)}
                    >
                      <Image cover src={game.cover} alt="" draggable={false} onError={hideBroken} />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
            <div className="vsa-section-head">
              <h2>Sua biblioteca</h2>
              <button type="button" onClick={() => setSection("biblioteca")}>
                Ver tudo
              </button>
            </div>
            {grid(library.slice(0, 6), "Nada por aqui ainda.")}
            {waiting.length > 0 && (
              <>
                <div className="vsa-section-head">
                  <h2>Do seu Vyron, esperando um clique</h2>
                </div>
                {grid(waiting, "", true)}
              </>
            )}
          </>
        )}

        {(section === "biblioteca" || section === "descobrir" || section === "favoritos") && (
          <>
            <header className="vsa-head">
              <div>
                <p className="vsa-kicker">Vyron Steam</p>
                <h1>
                  {section === "biblioteca"
                    ? "Biblioteca"
                    : section === "descobrir"
                      ? "Descobrir"
                      : "Favoritos"}
                </h1>
                <p>
                  {section === "biblioteca"
                    ? `${library.length} jogos na sua Steam${waiting.length ? ` · ${waiting.length} do Vyron esperando` : ""}.`
                    : section === "descobrir"
                      ? "Jogos pra conhecer e colocar na sua biblioteca."
                      : "Os que você marcou com o coração."}
                </p>
              </div>
              <label className="vsa-search">
                <Search className="size-4" aria-hidden="true" />
                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Buscar jogo"
                  aria-label="Buscar jogo"
                />
              </label>
            </header>
            {section === "biblioteca" && (
              <>
                {grid(
                  library.filter(match),
                  ready ? "Nenhum jogo com esse nome na biblioteca." : "Carregando…",
                  true,
                )}
                {waiting.filter(match).length > 0 && (
                  <>
                    <div className="vsa-section-head">
                      <h2>Do seu Vyron, esperando um clique</h2>
                    </div>
                    {grid(waiting.filter(match), "", true)}
                  </>
                )}
              </>
            )}
            {section === "descobrir" &&
              grid(DISCOVER.filter(match), "Nenhum jogo com esse nome por aqui.")}
            {section === "favoritos" &&
              grid(
                favoriteGames.filter(match),
                "Nenhum favorito ainda. Toque no coração de um jogo pra ele morar aqui.",
              )}
          </>
        )}

        {section === "online" && (
          <>
            <header className="vsa-head">
              <div>
                <p className="vsa-kicker">Vyron Steam</p>
                <h1>Online</h1>
                <p>Quem está por perto agora. Exemplo, por enquanto.</p>
              </div>
            </header>
            <ul className="vsa-people">
              {[
                {
                  name: me.name,
                  status: featured ? `Jogando ${featured.title}` : "Online",
                  you: true,
                },
                { name: "Nozes", status: "Online", you: false },
                { name: "Gacs", status: "Ausente", you: false },
              ].map((person) => (
                <li key={person.name}>
                  <span className="vsa-face">{person.name.charAt(0).toUpperCase()}</span>
                  <span className="min-w-0 flex-1">
                    <b>
                      {person.name}
                      {person.you && <small> · você</small>}
                    </b>
                    <small>{person.status}</small>
                  </span>
                  <i aria-hidden="true" />
                </li>
              ))}
            </ul>
          </>
        )}

        {section === "conta" && (
          <>
            <header className="vsa-head">
              <div>
                <p className="vsa-kicker">Vyron Steam</p>
                <h1>Conta</h1>
                <p>Sua licença e a ligação com a sua Steam.</p>
              </div>
            </header>
            <div className="vsa-panel">
              <span className="vsa-face is-big">
                {me.avatar ? <img src={me.avatar} alt="" onError={hideBroken} /> : me.initial}
              </span>
              <div className="min-w-0 flex-1">
                <b>
                  {me.name}
                  <span className="vsa-tag">#{me.tag}</span>
                </b>
                <p>Vyron Steam ativo · {VYRON_STEAM_PRICE} uma vez só, sem mensalidade.</p>
                <p className="vsa-muted">
                  Demonstração: nada muda na sua Steam por aqui. Steam é marca da Valve, sem ligação
                  com o Vyron.
                </p>
              </div>
              <span className="vsa-badge">
                <Check className="size-4" aria-hidden="true" />
                Ativo
              </span>
            </div>
          </>
        )}

        {section === "configuracoes" && (
          <>
            <header className="vsa-head">
              <div>
                <p className="vsa-kicker">Vyron Steam</p>
                <h1>Configurações</h1>
                <p>Do seu jeito, guardado neste aparelho.</p>
              </div>
            </header>
            <div className="vsa-panel is-list">
              {(
                [
                  ["sounds", "Sons da interface", "Cliques e avisos dentro do Vyron Steam."],
                  [
                    "openHere",
                    "Abrir direto aqui",
                    "Quem já comprou entra na área, sem passar pela apresentação.",
                  ],
                ] as const
              ).map(([key, title, description]) => (
                <label key={key} className="vsa-setting">
                  <span className="min-w-0 flex-1">
                    <b>{title}</b>
                    <small>{description}</small>
                  </span>
                  <input
                    type="checkbox"
                    checked={settings[key]}
                    onChange={(event) => saveSetting(key, event.target.checked)}
                  />
                </label>
              ))}
            </div>
          </>
        )}

        {section === "instrucoes" && (
          <>
            <header className="vsa-head">
              <div>
                <p className="vsa-kicker">Vyron Steam</p>
                <h1>Instruções</h1>
                <p>Três passos e o jogo aparece na sua biblioteca.</p>
              </div>
            </header>
            <ol className="vsa-steps">
              {[
                ["Escolha o jogo", "Na Biblioteca, os do seu Vyron ficam esperando um clique."],
                ["Coloque na Steam", "Um clique e ele entra com nome e capa próprios."],
                ["Jogue de onde quiser", "Ele abre pelo Vyron, e seus amigos veem você jogando."],
              ].map(([title, description], index) => (
                <li key={title}>
                  <span>{index + 1}</span>
                  <div>
                    <b>{title}</b>
                    <p>{description}</p>
                  </div>
                </li>
              ))}
            </ol>
            <button type="button" className="vsa-primary" onClick={() => setSection("biblioteca")}>
              <Plus className="size-4" aria-hidden="true" />
              Ir pra Biblioteca
            </button>
          </>
        )}

        <footer className="vsa-foot">
          <span>Vyron Steam</span>
          <span>{library.length} jogos na biblioteca</span>
        </footer>
      </div>
    </div>
  );
}
