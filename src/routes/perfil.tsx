import { createFileRoute, Link } from "@tanstack/react-router";
import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Camera,
  Check,
  Heart,
  Pencil,
  Plus,
  Search,
  Trophy,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { ConsolePickerDialog } from "@/components/arena/home/first-console";
import { ComfortBadge } from "@/components/arena/identity-avatar";
import { filterSearchGames, normalizeSearch } from "@/lib/big-picture";
import { consoleLibraries, consoles, currentUser, newArrivals } from "@/lib/data";
import { consoleLogos } from "@/lib/console-logos";
import { useFriendsState } from "@/lib/friends";
import { recentlyPlayedGames, relativePlayedLabel, shortConsoleName, sinceConsoleLabel } from "@/lib/home";
import {
  INSTALLED_GAMES_STORAGE_KEY,
  loadInstalledGames,
  type InstalledGame,
} from "@/lib/installed-games";
import { initialFromName, notifyProfileChanged, PROFILE_STORAGE_KEY } from "@/lib/profile";
import {
  favoriteKey,
  formatPlayMinutes,
  MAX_FAVORITES,
  mostPlayedConsole,
  mostPlayedGame,
  normalizeFavorites,
  profileStats,
  scaledImageSize,
  type FavoriteGame,
} from "@/lib/profile-page";
import { cn } from "@/lib/utils";
import { pageHead } from "@/lib/metadata";

export const Route = createFileRoute("/perfil")({
  component: ProfilePage,
  head: () =>
    pageHead("Perfil", "Seu perfil no Vyron: jogos, favoritos e o console do coração."),
});

type Profile = {
  name: string;
  bio: string;
  country: string;
  avatar: string;
  cover: string;
  favorites: FavoriteGame[];
  console: string;
  privacy?: Record<string, boolean>;
};

const initial: Profile = {
  name: currentUser.name,
  bio: "",
  country: "",
  avatar: "",
  cover: "",
  favorites: [],
  console: "",
};

/** Foto até 512px, capa até 1600px: reduz antes de salvar, sem limite de MB. */
async function readImageReduced(file: File, maxDimension: number): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error("imagem inválida"));
      img.src = url;
    });
    // SVG sem tamanho intrínseco carrega com 0×0: sem esta trava
    // virava um avatar/capa transparente de 1×1 salvo no perfil.
    if (!image.naturalWidth || !image.naturalHeight) {
      throw new Error("imagem sem dimensões");
    }
    const { width, height } = scaledImageSize(image.naturalWidth, image.naturalHeight, maxDimension);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("canvas indisponível");
    context.drawImage(image, 0, 0, width, height);
    const dataUrl = canvas.toDataURL("image/webp", 0.85);
    if (!dataUrl.startsWith("data:image/")) throw new Error("imagem inválida");
    // Navegador sem encode WebP devolve PNG sem avisar: uma capa
    // fotográfica em PNG estoura a cota do localStorage e a troca
    // se perdia no reload. JPEG grande é bem menor que PNG.
    if (!dataUrl.startsWith("data:image/webp") && dataUrl.length > 1_500_000) {
      return canvas.toDataURL("image/jpeg", 0.85);
    }
    return dataUrl;
  } finally {
    URL.revokeObjectURL(url);
  }
}

type SearchableGame = FavoriteGame;

/**
 * Catálogos de todos os consoles, carregados só na primeira busca de
 * favorito e guardados em memória (mesmo padrão da tela Consoles).
 */
let allGamesCache: Promise<SearchableGame[]> | null = null;
function loadAllGames(): Promise<SearchableGame[]> {
  allGamesCache ??= Promise.allSettled(
    Object.values(consoleLibraries).map(async (def) => {
      const games = await def.load();
      return games.map(
        (g): SearchableGame => ({ id: g.id, title: g.title, cover: g.cover, console: def.title }),
      );
    }),
  ).then((loaded) => {
    // Catálogo que falhou (chunk/rede) não fica fora pra sempre:
    // entrega o parcial agora e a próxima abertura do seletor tenta
    // de novo, em vez de a busca jurar "nenhum jogo" a sessão toda.
    if (loaded.some((r) => r.status === "rejected")) allGamesCache = null;
    return loaded.flatMap((r) => (r.status === "fulfilled" ? r.value : []));
  });
  return allGamesCache;
}

/**
 * Capa de favorito com rede de segurança: URL quebrada (hotlink
 * morto) cai no mesmo bloco com o título de quando não há capa,
 * em vez do ícone de imagem quebrada do navegador.
 */
function FavoriteCover({
  game,
  alt,
  titleClassName,
}: {
  game: FavoriteGame;
  alt: string;
  titleClassName: string;
}) {
  const [failedCover, setFailedCover] = useState("");
  if (!game.cover || game.cover === failedCover) {
    return (
      <span
        className={cn(
          "flex aspect-[2/3] w-full items-center justify-center p-2 text-center font-bold",
          titleClassName,
        )}
      >
        {game.title}
      </span>
    );
  }
  return (
    <img
      src={game.cover}
      alt={alt}
      loading="lazy"
      onError={() => setFailedCover(game.cover)}
      className="aspect-[2/3] w-full object-cover"
    />
  );
}

/**
 * Escolher jogos favoritos: busca em Meus jogos e em todos os
 * catálogos. Sem digitar, mostra os jogos de Meus jogos.
 */
function FavoritePicker({
  value,
  installed,
  onChange,
}: {
  value: FavoriteGame[];
  installed: InstalledGame[];
  onChange: (favorites: FavoriteGame[]) => void;
}) {
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  const [catalog, setCatalog] = useState<SearchableGame[] | null>(null);
  const [loading, setLoading] = useState(false);
  // Busca vale pelo texto normalizado: "!!" ou "é" não são busca
  // (o filtro devolveria zero e a tela jurava "nenhum jogo").
  const searching = normalizeSearch(deferredQuery).length >= 2;

  useEffect(() => {
    if (!searching || catalog) return;
    let alive = true;
    setLoading(true);
    loadAllGames()
      .then((games) => {
        if (alive) setCatalog(games);
      })
      .catch(() => {
        if (alive) setCatalog([]);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [searching, catalog]);

  const mine: SearchableGame[] = useMemo(() => {
    // Mesmo jogo+console duas vezes em Meus jogos (ids diferentes)
    // virava chave repetida na grade e favorito duplicado.
    const seen = new Set<string>();
    return installed.flatMap((g) => {
      const game = { id: g.id, title: g.title, cover: g.cover, console: g.console };
      const key = favoriteKey(game);
      if (seen.has(key)) return [];
      seen.add(key);
      return [game];
    });
  }, [installed]);
  // Um a mais que o teto da grade pra saber se há mais resultados:
  // sem isso "24 jogos encontrados" mentia quando eram 200.
  const found = useMemo(() => {
    if (!searching) return mine;
    // Meus jogos primeiro: o filtro descarta repetidos título+console.
    return filterSearchGames([...mine, ...(catalog ?? [])], deferredQuery, 25);
  }, [searching, mine, catalog, deferredQuery]);
  const results = found.slice(0, 24);
  const hasMore = found.length > results.length;

  const toggle = (game: FavoriteGame) => {
    const key = favoriteKey(game);
    if (value.some((f) => favoriteKey(f) === key)) {
      onChange(value.filter((f) => favoriteKey(f) !== key));
    } else if (value.length >= MAX_FAVORITES) {
      toast(`São ${MAX_FAVORITES} favoritos no máximo. Tire um pra pôr outro.`);
    } else {
      onChange([...value, game]);
    }
  };

  return (
    <div>
      <label className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 focus-within:border-primary/60">
        <Search className="size-4 shrink-0 text-white/50" aria-hidden="true" />
        <span className="sr-only">Buscar jogo favorito</span>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar em Meus jogos e nos catálogos…"
          className="min-w-0 flex-1 bg-transparent text-sm font-semibold outline-none placeholder:text-white/40"
        />
        {query ? (
          <button
            type="button"
            aria-label="Limpar busca"
            onClick={() => setQuery("")}
            className="shrink-0 rounded-full p-1 text-white/60 transition hover:text-white focus-visible:outline-2 focus-visible:outline-primary"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        ) : null}
      </label>
      <p className="mt-2 text-xs text-muted-foreground">
        {searching
          ? loading && !catalog
            ? "Procurando nos catálogos…"
            : hasMore
              ? `Mostrando ${results.length} — refine a busca pra ver os outros.`
              : `${results.length} ${results.length === 1 ? "jogo encontrado" : "jogos encontrados"}`
          : "Seus jogos de Meus jogos — ou busque qualquer jogo dos catálogos."}
      </p>
      {results.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">
          {searching
            ? loading && !catalog
              ? "Procurando nos catálogos…"
              : "Nenhum jogo com esse nome."
            : "Nenhum jogo em Meus jogos ainda. Busque pelo nome pra escolher um favorito."}
        </p>
      ) : (
        <div className="mt-3 grid max-h-72 grid-cols-3 gap-2 overflow-y-auto pr-1 sm:grid-cols-4">
          {results.map((game) => {
            const selected = value.some((f) => favoriteKey(f) === favoriteKey(game));
            return (
              <button
                key={favoriteKey(game)}
                type="button"
                aria-pressed={selected}
                aria-label={`${selected ? "Tirar" : "Pôr"} ${game.title} (${shortConsoleName(game.console)}) ${selected ? "dos" : "nos"} favoritos`}
                onClick={() => toggle(game)}
                className={cn(
                  "group relative overflow-hidden rounded-lg border text-left transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
                  selected ? "border-violet-400 ring-2 ring-violet-500" : "border-white/10 hover:border-white/30",
                )}
              >
                <FavoriteCover game={game} alt="" titleClassName="bg-white/[0.04] text-xs" />
                {selected ? (
                  <span className="absolute right-1.5 top-1.5 flex size-6 items-center justify-center rounded-full bg-violet-500 text-white">
                    <Check className="size-4" aria-hidden="true" />
                  </span>
                ) : null}
                <span className="block bg-black/40 px-2 py-1.5">
                  <span className="block truncate text-xs font-bold">{game.title}</span>
                  <span className="block truncate text-[11px] text-muted-foreground">
                    {shortConsoleName(game.console)}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

/**
 * Console do coração na lista oficial, aceitando apelido de outra
 * fonte/versão ("PlayStation 2", "Nintendo Switch", "Super
 * Nintendo"): sem isso a logo e a cor sumiam e sobrava texto roxo.
 * O nome curto é único entre os consoles da lista.
 */
function findHeartConsole(name: string) {
  if (!name) return undefined;
  const short = shortConsoleName(name).toLowerCase();
  return consoles.find((c) => shortConsoleName(c.name).toLowerCase() === short);
}

/**
 * Perfil salvo, limpo campo a campo: versão antiga/corrompida com
 * tipo errado (nome número, console objeto, nome só espaços) não
 * pode derrubar a tela nem mostrar nome vazio enquanto o resto do
 * app mostra o usuário padrão.
 */
function parseSavedProfile(raw: string | null): Profile {
  if (!raw) return initial;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return initial;
    const saved = parsed as Partial<Profile> & { favorites?: unknown };
    const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");
    const privacy =
      saved.privacy && typeof saved.privacy === "object" && !Array.isArray(saved.privacy)
        ? Object.fromEntries(
            Object.entries(saved.privacy).filter(([, v]) => typeof v === "boolean"),
          )
        : undefined;
    return {
      name: text(saved.name) || initial.name,
      bio: text(saved.bio),
      country: text(saved.country),
      avatar: text(saved.avatar),
      cover: text(saved.cover),
      favorites: normalizeFavorites(saved.favorites, newArrivals),
      console: text(saved.console),
      ...(privacy ? { privacy } : {}),
    };
  } catch {
    return initial;
  }
}

function ProfilePage() {
  const [profile, setProfile] = useState<Profile>(initial);
  const [ready, setReady] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<Profile>(initial);
  const [choosing, setChoosing] = useState(false);
  const [consolePickerOpen, setConsolePickerOpen] = useState(false);
  const [installed, setInstalled] = useState<InstalledGame[]>([]);
  const [pendingImages, setPendingImages] = useState(0);
  const [failedAvatar, setFailedAvatar] = useState("");
  const imageSeq = useRef({ avatar: 0, cover: 0 });
  const saveWarned = useRef(false);
  const editingRef = useRef(false);
  useEffect(() => {
    editingRef.current = editing;
  }, [editing]);
  const friendsState = useFriendsState();

  useEffect(() => {
    try {
      setProfile(parseSavedProfile(localStorage.getItem(PROFILE_STORAGE_KEY)));
    } catch {
      // Storage ilegível: começa do padrão.
    }
    setInstalled(loadInstalledGames());
    setReady(true);
  }, []);

  // Outra aba mexeu (perfil ou Meus jogos): números, favoritos e
  // console do coração acompanham, em vez de esta aba sobrescrever
  // a mudança nova com o estado velho no próximo clique. Editando,
  // o rascunho manda e nada é puxado por baixo dele.
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === INSTALLED_GAMES_STORAGE_KEY) {
        setInstalled(loadInstalledGames());
      } else if (event.key === PROFILE_STORAGE_KEY && !editingRef.current) {
        setProfile(parseSavedProfile(event.newValue));
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
      saveWarned.current = false;
      notifyProfileChanged();
    } catch {
      // Storage cheio/indisponível: avisa uma vez em vez de a foto/
      // capa/favorito sumirem no reload sem explicação.
      if (!saveWarned.current) {
        saveWarned.current = true;
        toast.error(
          "Não consegui salvar o perfil neste dispositivo (armazenamento cheio). A mudança vale só nesta visita.",
        );
      }
    }
  }, [profile, ready]);

  const update = (patch: Partial<Profile>) => setProfile((p) => ({ ...p, ...patch }));
  const edit = () => {
    setDraft({ ...profile });
    setEditing(true);
  };
  const patchDraft = (patch: Partial<Profile>) => setDraft((p) => ({ ...p, ...patch }));

  const handleImage = async (
    file: File | undefined,
    key: "avatar" | "cover",
    apply: (patch: Partial<Profile>) => void,
  ) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Esse arquivo não é uma imagem. Escolha uma foto ou capa.");
      return;
    }
    // Duas escolhas seguidas: a última vence. Sem o selo, a imagem
    // grande (lenta) da primeira escolha sobrescrevia a segunda.
    const seq = ++imageSeq.current[key];
    setPendingImages((n) => n + 1);
    try {
      const dataUrl = await readImageReduced(file, key === "avatar" ? 512 : 1600);
      if (imageSeq.current[key] === seq) apply({ [key]: dataUrl });
    } catch {
      if (imageSeq.current[key] === seq) {
        toast.error("Não consegui ler essa imagem. Tente outra.");
      }
    } finally {
      setPendingImages((n) => Math.max(0, n - 1));
    }
  };

  const stats = profileStats(installed);
  const recent = recentlyPlayedGames(installed, 6);
  const topGame = mostPlayedGame(installed);
  const topConsole = mostPlayedConsole(installed);
  const friends = useMemo(
    () =>
      [...friendsState.friends].sort(
        (a, b) => Number(b.online) - Number(a.online) || a.name.localeCompare(b.name),
      ),
    [friendsState.friends],
  );
  const heartConsole = findHeartConsole(profile.console);
  const heartLogo = heartConsole
    ? consoleLogos[heartConsole.name]
    : profile.console
      ? consoleLogos[profile.console]
      : undefined;
  // Sem capa: fundo suave na cor do console do coração (roxo sem console).
  const coverFallback = {
    backgroundImage: `radial-gradient(720px 300px at 18% 0%, color-mix(in srgb, ${heartConsole?.color ?? "#8b5cf6"} 38%, transparent), transparent 70%), linear-gradient(135deg, color-mix(in srgb, ${heartConsole?.color ?? "#8b5cf6"} 22%, #0c0b10), #0c0b10)`,
  };
  // Capa por cima do fundo suave: URL com espaço/parêntese vai
  // entre aspas (sem quebrar o CSS) e, se a imagem falhar, o fundo
  // aparece em vez de um bloco vazio.
  const coverStyle = (cover: string) =>
    cover
      ? {
          backgroundImage: `url("${cover.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"), ${coverFallback.backgroundImage}`,
        }
      : coverFallback;

  const panel = "rounded-2xl border border-white/10 bg-card/80 p-5";

  return (
    <div className="mx-auto max-w-[1600px] space-y-9 px-6 pb-16 pt-6 lg:px-10">
      <div className="flex items-center gap-4">
        <Link to="/" aria-label="Voltar" className="rounded-xl border border-white/10 p-3">
          <ArrowLeft className="size-4" />
        </Link>
        <Link
          to="/amigos"
          className="flex items-center gap-2 rounded-xl border border-white/10 bg-card px-4 py-3 text-sm text-muted-foreground"
        >
          <Search className="size-4" /> Procurar perfil
        </Link>
      </div>

      <header className="relative overflow-hidden rounded-3xl border border-white/10 bg-card">
        <div
          className="group relative h-52 bg-cover bg-center"
          style={coverStyle(profile.cover)}
        >
          <label className="absolute right-5 top-5 flex cursor-pointer items-center gap-2 rounded-xl bg-black/60 px-4 py-3 text-sm opacity-0 transition-opacity duration-200 hover:opacity-100 focus-within:opacity-100 focus-within:outline-2 focus-within:outline-primary group-hover:opacity-100">
            <Camera className="size-4" /> {profile.cover ? "Trocar capa" : "Adicionar capa"}
            <input
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={(e) => {
                void handleImage(e.target.files?.[0], "cover", update);
                e.target.value = "";
              }}
            />
          </label>
        </div>
        <div className="relative flex flex-wrap items-end gap-5 px-6 pb-6">
          <div className="relative -mt-16 shrink-0">
            <label className="relative flex size-32 cursor-pointer items-center justify-center overflow-hidden rounded-full border-4 border-violet-500 bg-gradient-to-br from-blue-800 to-violet-950 text-5xl font-black focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-primary">
              {profile.avatar && profile.avatar !== failedAvatar ? (
                <img
                  src={profile.avatar}
                  alt="Avatar"
                  onError={() => setFailedAvatar(profile.avatar)}
                  className="size-full object-cover"
                />
              ) : (
                initialFromName(profile.name)
              )}
              <span className="absolute bottom-1 right-2 rounded-full bg-violet-600 p-2">
                <Camera className="size-4" />
              </span>
              <input
                type="file"
                accept="image/*"
                aria-label="Trocar foto"
                className="sr-only"
                onChange={(e) => {
                  void handleImage(e.target.files?.[0], "avatar", update);
                  e.target.value = "";
                }}
              />
            </label>
            <ComfortBadge size="lg" />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="flex flex-wrap items-center gap-x-3 gap-y-2 text-4xl font-black">
              <span>
                {profile.name}{" "}
                <span className="text-xl text-muted-foreground">#{currentUser.tag}</span>
              </span>
              {profile.console ? (
                <span
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/35 px-3 py-1 text-xs font-bold text-white/90"
                  title="Console do coração"
                >
                  <span
                    aria-hidden="true"
                    className="size-2 rounded-full"
                    style={{ backgroundColor: heartConsole?.color ?? "#8b5cf6" }}
                  />
                  {sinceConsoleLabel(profile.console)}
                </span>
              ) : null}
            </h1>
            {profile.country ? (
              <p className="mt-2 text-sm text-violet-300">{profile.country}</p>
            ) : (
              <button
                type="button"
                onClick={edit}
                className="mt-2 text-sm text-violet-300 transition hover:text-violet-200 focus-visible:outline-2 focus-visible:outline-primary"
              >
                Escolher país
              </button>
            )}
            <p className="mt-2 text-sm text-muted-foreground">
              {profile.bio || "Escreva uma bio — uma frase sobre você."}
            </p>
          </div>
          <button
            onClick={edit}
            className="flex items-center gap-2 rounded-xl border border-white/15 px-4 py-3 text-sm font-bold transition hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-primary"
          >
            <Pencil className="size-4" /> Editar perfil
          </button>
        </div>

        <div className="grid grid-cols-2 gap-4 border-t border-white/10 p-6 sm:grid-cols-4">
          {[
            ["Tempo de jogo", formatPlayMinutes(stats.totalMinutes)],
            ["Jogos", String(stats.games)],
            ["Consoles diferentes", String(stats.consoles)],
            ["Favoritos", String(profile.favorites.length)],
          ].map(([label, value]) => (
            <div key={label}>
              <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                {label}
              </p>
              <p className="mt-2 text-3xl font-black">{value}</p>
            </div>
          ))}
        </div>
      </header>

      <Dialog open={editing} onOpenChange={setEditing}>
        <DialogContent className="flex max-h-[94dvh] w-[calc(100%-2rem)] max-w-[704px] flex-col gap-0 overflow-hidden rounded-2xl border-white/10 bg-[#0c0b10] p-0">
          <DialogTitle className="sr-only">Editar perfil</DialogTitle>
          <div className="min-h-0 flex-1 overflow-y-auto">
            <div
              className="h-48 bg-cover bg-center"
              style={coverStyle(draft.cover)}
            />
            <div className="relative -mt-8 flex items-center gap-3 px-6">
              <div className="relative shrink-0">
                <div className="flex size-20 items-center justify-center overflow-hidden rounded-full border-2 border-violet-400 bg-blue-950 text-2xl font-bold">
                  {draft.avatar && draft.avatar !== failedAvatar ? (
                    <img
                      src={draft.avatar}
                      alt="Avatar"
                      onError={() => setFailedAvatar(draft.avatar)}
                      className="size-full object-cover"
                    />
                  ) : (
                    initialFromName(draft.name)
                  )}
                </div>
                <ComfortBadge size="md" className="bottom-0 right-0" />
              </div>
              <div>
                <p className="font-bold">
                  {draft.name} <span className="text-violet-400">#{currentUser.tag}</span>
                </p>
                <p className="text-sm text-muted-foreground">{draft.bio || "Sem bio ainda"}</p>
              </div>
            </div>
            <div className="space-y-5 p-6">
              <section className="space-y-3">
                <h3 className="text-sm font-bold">Aparência</h3>
                <div className="flex flex-wrap gap-2">
                  {(["avatar", "cover"] as const).map((key, i) => (
                    <label
                      key={key}
                      className="flex cursor-pointer items-center gap-2 rounded-xl border border-white/15 px-3 py-2 text-sm font-bold focus-within:outline-2 focus-within:outline-primary"
                    >
                      <Camera className="size-4" />
                      {i === 0 ? "Trocar foto" : "Escolher capa"}
                      <input
                        type="file"
                        accept="image/*"
                        className="sr-only"
                        onChange={(e) => {
                          void handleImage(e.target.files?.[0], key, patchDraft);
                          e.target.value = "";
                        }}
                      />
                    </label>
                  ))}
                </div>
                <label className="block text-xs text-muted-foreground">
                  Trocar apelido
                  <input
                    value={draft.name}
                    maxLength={40}
                    onChange={(e) => patchDraft({ name: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-white/15 bg-black/20 p-3 text-sm text-foreground"
                  />
                </label>
              </section>

              <section className="border-t border-white/10 pt-5">
                <h3 className="mb-3 text-sm font-bold">Sobre você</h3>
                <textarea
                  value={draft.bio}
                  maxLength={140}
                  onChange={(e) => patchDraft({ bio: e.target.value })}
                  placeholder="Uma frase sobre você. Ex.: Zerando todos os Resident Evil, um por mês."
                  className="min-h-20 w-full rounded-xl border border-white/15 bg-black/20 p-3 text-sm"
                />
                <p className="text-right text-xs text-muted-foreground">{draft.bio.length}/140</p>
                <label className="mt-3 block text-xs text-muted-foreground">
                  País
                  <input
                    value={draft.country}
                    maxLength={60}
                    onChange={(e) => patchDraft({ country: e.target.value })}
                    placeholder="Ex.: Brasil"
                    className="mt-1 w-full rounded-xl border border-white/15 bg-black/20 p-3 text-sm text-foreground"
                  />
                </label>
              </section>

              <section className="border-t border-white/10 pt-5">
                <h3 className="mb-3 flex items-center gap-2 text-sm font-bold">
                  <Heart className="size-4 text-violet-300" /> Console do coração
                </h3>
                <label className="block text-xs text-muted-foreground">
                  Qual foi seu primeiro console?
                  <span className="relative mt-1 flex items-center">
                    {draft.console ? (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute left-3 size-2.5 rounded-full"
                        style={{
                          backgroundColor:
                            findHeartConsole(draft.console)?.color ?? "#8b5cf6",
                        }}
                      />
                    ) : null}
                    <select
                      value={draft.console}
                      onChange={(e) => patchDraft({ console: e.target.value })}
                      aria-label="Console do coração"
                      className={cn(
                        "w-full appearance-none rounded-xl border border-white/15 bg-black/20 p-3 pr-10 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400",
                        draft.console && "pl-8",
                      )}
                    >
                      <option value="">Nenhum por agora</option>
                      {draft.console && !consoles.some((c) => c.name === draft.console) ? (
                        <option value={draft.console}>{draft.console}</option>
                      ) : null}
                      {consoles.map((c) => (
                        <option key={c.name} value={c.name}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                    <span aria-hidden="true" className="pointer-events-none absolute right-3 text-muted-foreground">
                      ▾
                    </span>
                  </span>
                </label>
                <p className="mt-2 text-xs text-muted-foreground">
                  {draft.console ? (
                    <>
                      Aparece no seu perfil como{" "}
                      <span className="font-bold text-white/90">
                        “{sinceConsoleLabel(draft.console)}”
                      </span>
                      .
                    </>
                  ) : (
                    "Escolha um console para mostrar o selo “Começou no …” no seu perfil."
                  )}
                </p>
              </section>

              <section className="border-t border-white/10 pt-5">
                <h3 className="mb-3 text-sm font-bold">
                  Jogos favoritos{" "}
                  <span className="text-muted-foreground">
                    {draft.favorites.length}/{MAX_FAVORITES}
                  </span>
                </h3>
                <FavoritePicker
                  value={draft.favorites}
                  installed={installed}
                  onChange={(favorites) => patchDraft({ favorites })}
                />
              </section>

              <section className="border-t border-white/10 pt-5">
                <h3 className="mb-3 text-sm font-bold">O que aparece pra quem visita</h3>
                {(
                  [
                    ["stats", "Mostrar números de jogo", "Tempo de jogo, jogos e favoritos."],
                    ["highlights", "Mostrar destaques", "Jogo mais jogado e console do coração."],
                    ["achievements", "Mostrar conquistas", "Conquistas dos jogos de PC e RetroAchievements."],
                    ["recent", "Mostrar Jogando ultimamente", "Os últimos jogos que você abriu."],
                  ] as const
                ).map(([key, title, desc]) => (
                  <label
                    key={key}
                    className="mb-2 flex cursor-pointer items-center gap-3 rounded-xl bg-white/[0.03] p-4"
                  >
                    <span className="flex-1">
                      <span className="block text-sm font-bold">{title}</span>
                      <span className="text-xs text-muted-foreground">{desc}</span>
                    </span>
                    <input
                      type="checkbox"
                      role="switch"
                      checked={draft.privacy?.[key] ?? true}
                      onChange={(e) =>
                        patchDraft({ privacy: { ...draft.privacy, [key]: e.target.checked } })
                      }
                      className="peer sr-only"
                    />
                    <span className="relative h-6 w-11 rounded-full bg-zinc-700 transition peer-checked:bg-violet-500 peer-focus-visible:ring-2 peer-focus-visible:ring-violet-300 after:absolute after:left-1 after:top-1 after:size-4 after:rounded-full after:bg-white after:transition-transform peer-checked:after:translate-x-5" />
                  </label>
                ))}
                <p className="text-xs text-muted-foreground">
                  Preferências salvas neste dispositivo. Você continua vendo tudo no seu perfil.
                </p>
              </section>
            </div>
          </div>
          <div className="flex justify-end gap-3 border-t border-white/10 p-4">
            <button
              onClick={() => setEditing(false)}
              className="rounded-xl border border-white/15 px-5 py-3 text-sm font-bold"
            >
              Cancelar
            </button>
            <button
              onClick={() => {
                // Sem espaços nas pontas: nome colado com espaço
                // deixava a inicial do avatar em branco e divergia
                // da identidade (que apara) no resto do app.
                setProfile({
                  ...draft,
                  name: draft.name.trim(),
                  bio: draft.bio.trim(),
                  country: draft.country.trim(),
                  console: draft.console.trim(),
                });
                setEditing(false);
              }}
              // Foto/capa ainda carregando: salvar agora descartava
              // a imagem escolhida sem avisar.
              disabled={!draft.name.trim() || pendingImages > 0}
              className="rounded-xl bg-violet-500 px-5 py-3 text-sm font-bold text-white disabled:opacity-50"
            >
              Salvar perfil
            </button>
          </div>
        </DialogContent>
      </Dialog>

      <section>
        <div className="mb-4 flex justify-between">
          <h2 className="text-xl font-bold">Jogos favoritos</h2>
          <button
            onClick={() => setChoosing(!choosing)}
            className="text-sm font-bold text-violet-300 focus-visible:outline-2 focus-visible:outline-primary"
          >
            {choosing ? "Pronto" : "Escolher"}
          </button>
        </div>
        {choosing ? (
          <div className={cn(panel, "mb-4")}>
            <FavoritePicker
              value={profile.favorites}
              installed={installed}
              onChange={(favorites) => update({ favorites })}
            />
          </div>
        ) : null}
        {profile.favorites.length === 0 && !choosing ? (
          <div className={cn(panel, "flex flex-wrap items-center justify-between gap-4 py-4")}>
            <p className="text-sm text-muted-foreground">Nenhum favorito ainda.</p>
            <button
              type="button"
              onClick={() => setChoosing(true)}
              className="rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-violet-500 focus-visible:outline-2 focus-visible:outline-primary"
            >
              Escolher favoritos
            </button>
          </div>
        ) : profile.favorites.length > 0 ? (
          <div className="grid grid-cols-3 gap-4 sm:grid-cols-6 xl:grid-cols-8">
            {profile.favorites.map((game) => (
              <figure key={favoriteKey(game)} className="group min-w-0">
                <div className="relative overflow-hidden rounded-xl border border-white/10">
                  <FavoriteCover
                    game={game}
                    alt={game.title}
                    titleClassName="bg-card/60 p-3 text-sm"
                  />
                  <button
                    type="button"
                    aria-label={`Tirar ${game.title} dos favoritos`}
                    onClick={() =>
                      update({
                        favorites: profile.favorites.filter(
                          (f) => favoriteKey(f) !== favoriteKey(game),
                        ),
                      })
                    }
                    className="absolute right-2 top-2 flex size-7 items-center justify-center rounded-full bg-black/65 text-white opacity-0 transition-opacity duration-200 hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-primary group-hover:opacity-100"
                  >
                    <X className="size-4" aria-hidden="true" />
                  </button>
                </div>
                <figcaption className="mt-2 min-w-0">
                  <span className="block truncate text-sm font-bold">{game.title}</span>
                  {game.console ? (
                    <span className="block truncate text-xs text-muted-foreground">
                      {shortConsoleName(game.console)}
                    </span>
                  ) : null}
                </figcaption>
              </figure>
            ))}
            {profile.favorites.length < MAX_FAVORITES ? (
              <button
                type="button"
                onClick={() => setChoosing(true)}
                aria-label="Escolher jogo favorito"
                className="flex aspect-[2/3] items-center justify-center self-start rounded-xl border border-dashed border-white/20 bg-card/30 transition hover:border-violet-400 focus-visible:outline-2 focus-visible:outline-primary"
              >
                <Plus className="size-6 text-muted-foreground" />
              </button>
            ) : null}
          </div>
        ) : null}
      </section>

      <div className="grid gap-6 xl:grid-cols-[1fr_300px]">
        <div className="space-y-6">
          <section>
            <h2 className="mb-3 text-xl font-bold">Jogando ultimamente</h2>
            {recent.length ? (
              <div className="grid grid-cols-3 gap-4 sm:grid-cols-6">
                {recent.map((game) => (
                  <figure key={game.id} className="min-w-0">
                    <img
                      src={game.cover}
                      alt={game.title}
                      loading="lazy"
                      className="aspect-[2/3] w-full rounded-xl border border-white/10 object-cover"
                    />
                    <figcaption className="mt-2 min-w-0">
                      <span className="block truncate text-sm font-bold">{game.title}</span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {shortConsoleName(game.console)} · {relativePlayedLabel(game.lastPlayedAt)}
                        {game.playMinutes ? ` · ${formatPlayMinutes(game.playMinutes)}` : ""}
                      </span>
                    </figcaption>
                  </figure>
                ))}
              </div>
            ) : (
              <div className={cn(panel, "text-sm text-muted-foreground")}>
                Nenhum jogo jogado ainda. Quando você jogar, ele aparece aqui.
              </div>
            )}
          </section>

          <section>
            <div className="mb-3 flex justify-between">
              <h2 className="text-xl font-bold">Amigos</h2>
              <Link to="/amigos" className="text-sm text-violet-300">
                Encontrar amigos
              </Link>
            </div>
            {friends.length ? (
              <div className={cn(panel, "flex flex-wrap gap-x-6 gap-y-4")}>
                {friends.map((friend) => (
                  <Link
                    key={friend.id}
                    to="/amigos"
                    className="flex min-w-0 items-center gap-3 rounded-xl focus-visible:outline-2 focus-visible:outline-primary"
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        "relative grid size-12 shrink-0 place-items-center rounded-full bg-gradient-to-br from-violet-600 to-blue-800 text-lg font-black text-white",
                        !friend.online && "opacity-55 saturate-50",
                      )}
                    >
                      {friend.name.charAt(0).toUpperCase()}
                      <span
                        className={cn(
                          "absolute bottom-0 right-0 size-3 rounded-full ring-2 ring-[#0b0b10]",
                          friend.online ? "bg-emerald-400" : "bg-zinc-500",
                        )}
                      />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-bold">
                        {friend.name}
                        <span className="font-semibold text-muted-foreground">#{friend.tag}</span>
                      </span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {friend.online ? (friend.activity ?? "On-line agora") : "Off-line"}
                      </span>
                    </span>
                  </Link>
                ))}
              </div>
            ) : (
              <div className={cn(panel, "flex gap-3 text-sm text-muted-foreground")}>
                <Users className="size-5 shrink-0" /> Procure alguém pelo nome e tag.
              </div>
            )}
          </section>
        </div>

        <aside className="h-fit space-y-6">
          <section
            className={cn(panel, "relative overflow-hidden text-center")}
            aria-label="Console do coração"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background: `radial-gradient(320px 180px at 50% 0%, color-mix(in srgb, ${heartConsole?.color ?? "#8b5cf6"} 26%, transparent), transparent 72%)`,
              }}
            />
            <div className="relative">
              <h3 className="flex items-center justify-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                <Heart className="size-4 fill-violet-400 text-violet-400" aria-hidden="true" />
                Console do coração
              </h3>
              {profile.console ? (
                <>
                  <div className="mx-auto my-5 flex h-20 max-w-[210px] items-center justify-center">
                    {heartLogo ? (
                      <img
                        src={heartLogo.src}
                        alt={profile.console}
                        className={cn(
                          "max-h-full w-auto max-w-full object-contain drop-shadow-[0_2px_10px_rgb(0_0_0/0.45)]",
                          heartLogo.blend && "mix-blend-screen",
                        )}
                      />
                    ) : (
                      <span className="text-2xl font-black">{profile.console}</span>
                    )}
                  </div>
                  <p className="text-lg font-extrabold tracking-tight">
                    {sinceConsoleLabel(profile.console)}
                  </p>
                </>
              ) : (
                <>
                  <Heart className="mx-auto my-6 size-10 text-violet-300" aria-hidden="true" />
                  <p className="text-sm text-muted-foreground">
                    Qual foi seu primeiro console?
                  </p>
                </>
              )}
              <button
                type="button"
                onClick={() => setConsolePickerOpen(true)}
                className="mt-5 rounded-xl border border-white/15 px-4 py-2.5 text-sm font-bold transition hover:border-violet-400/70 hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-primary"
              >
                {profile.console ? "Trocar" : "Escolher"}
              </button>
            </div>
          </section>

          <section className={panel}>
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Mais jogado
            </h3>
            {topGame ? (
              <div className="mt-4 flex items-center gap-4">
                <img
                  src={topGame.cover}
                  alt={topGame.title}
                  loading="lazy"
                  className="h-24 w-16 shrink-0 rounded-lg border border-white/10 object-cover"
                />
                <div className="min-w-0">
                  <p className="truncate font-bold">{topGame.title}</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {shortConsoleName(topGame.console)}
                  </p>
                  <p className="text-sm font-bold text-violet-300">
                    {formatPlayMinutes(topGame.playMinutes ?? 0)} jogados
                  </p>
                </div>
              </div>
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">
                Jogue um pouco e o seu jogo mais jogado aparece aqui.
              </p>
            )}
          </section>

          <section className={panel}>
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Console mais jogado
            </h3>
            {topConsole ? (
              <div className="mt-3">
                <p className="text-2xl font-black">{topConsole.console}</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {formatPlayMinutes(topConsole.minutes)} em {topConsole.games}{" "}
                  {topConsole.games === 1 ? "jogo" : "jogos"}
                </p>
              </div>
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">
                Jogue um pouco e o console que você mais usa aparece aqui.
              </p>
            )}
          </section>
        </aside>
      </div>

      <section
        className={cn(panel, "flex items-center gap-4")}
        aria-label="Conquistas"
      >
        <span className="flex size-12 shrink-0 items-center justify-center rounded-full border border-violet-500/30 bg-violet-500/10">
          <Trophy className="size-6 text-violet-300" aria-hidden="true" />
        </span>
        <div>
          <h2 className="font-bold">Conquistas</h2>
          <p className="text-sm text-muted-foreground">
            Suas conquistas vão aparecer aqui.
          </p>
        </div>
      </section>

      <ConsolePickerDialog
        open={consolePickerOpen}
        onOpenChange={setConsolePickerOpen}
        onChoose={(name) => update({ console: name })}
      />
    </div>
  );
}
