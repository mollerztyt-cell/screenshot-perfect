import { createFileRoute } from "@tanstack/react-router";
import { pageHead } from "@/lib/metadata";
export const Route = createFileRoute("/multiplayer")({
  component: MultiplayerPage,
  // ?comfort=1 força o Comfort pra testar o modal de abrir sala.
  validateSearch: (search: Record<string, unknown>): { comfort?: 1 } =>
    search.comfort === 1 || search.comfort === "1" ? { comfort: 1 } : {},
  head: () =>
    pageHead("Multiplayer", "Abra uma sala ou entre com um código para jogar com seus amigos."),
});

import { useEffect, useRef, useState } from "react";
import Image from "@/components/arena/image";
import { ComfortUpsellModal } from "@/components/arena/comfort-upsell-modal";
import { ArrowRight, Check, Gamepad2, Gem, Globe, KeyRound, Lock, Play, Plus, RefreshCw, Search, Users, X } from "lucide-react";
import { currentUser, rooms } from "@/lib/data";
import { loadInstalledGames, type InstalledGame } from "@/lib/installed-games";

type LocalRoom = (typeof rooms)[number] & { name?: string };

function MultiplayerPage() {
  const { comfort } = Route.useSearch();
  const hasComfort =
    comfort === 1 ||
    (typeof window !== "undefined" && window.localStorage.getItem("vyron.comfortOwned") === "1");
  const [comfortOpen, setComfortOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [roomList, setRoomList] = useState<LocalRoom[]>(rooms);
  const [tutorialOpen, setTutorialOpen] = useState(false);
  const [tutorialSrc, setTutorialSrc] = useState<string | null>(null);

  const [tutorialError, setTutorialError] = useState(false);

  const openTutorial = async () => {
    setTutorialOpen(true);
    if (!tutorialSrc) {
      try {
        setTutorialError(false);
        const mod = await import("@/lib/tutorial-multiplayer-video");
        setTutorialSrc(mod.tutorialMultiplayerVideo);
      } catch {
        setTutorialError(true);
      }
    }
  };

  useEffect(() => {
    if (!tutorialOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setTutorialOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [tutorialOpen]);
  const [refreshing, setRefreshing] = useState(false);
  const refreshTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (refreshTimer.current) clearTimeout(refreshTimer.current);
    },
    [],
  );

  const refreshRooms = () => {
    if (refreshing) return;
    setRefreshing(true);
    refreshTimer.current = setTimeout(() => setRefreshing(false), 800);
  };
  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden">
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_60%_55%_at_50%_35%,_color-mix(in_oklch,var(--color-primary)_38%,transparent)_0%,_color-mix(in_oklch,var(--color-primary)_14%,transparent)_45%,_transparent_80%)]"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-0 bg-[repeating-linear-gradient(135deg,_color-mix(in_oklch,var(--color-foreground)_4%,transparent)_0px,_color-mix(in_oklch,var(--color-foreground)_4%,transparent)_1px,_transparent_1px,_transparent_14px)] [mask-image:linear-gradient(to_bottom,black_0%,black_60%,transparent_95%)]"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-background to-transparent"
        aria-hidden="true"
      />

      {/* z-20: a section central (relative z-10, depois no DOM) cobria este painel
          e interceptava os cliques do chip Tutorial e dos cards de sala. */}
      <aside className="relative z-20 flex w-full max-w-[540px] flex-col gap-10 px-8 pt-6 lg:absolute lg:top-0 lg:left-0">
        <button
          type="button"
          onClick={openTutorial}
          className="flex w-fit cursor-pointer items-center gap-2 rounded-full border border-border bg-background/60 py-1.5 pr-4 pl-1.5 text-sm font-bold backdrop-blur transition hover:bg-background/80"
        >
          <span className="flex size-7 items-center justify-center rounded-full bg-primary">
            <Play className="size-3 fill-current" aria-hidden="true" />
          </span>
          Tutorial <span className="text-xs font-medium text-muted-foreground">1 min</span>
        </button>

        <div className="flex flex-col gap-5 pl-3">
          <h2 className="flex items-center gap-3 text-lg font-bold">
            Salas abertas
            <button
              type="button"
              aria-label="Atualizar salas"
              aria-busy={refreshing}
              onClick={refreshRooms}
              className="text-muted-foreground transition hover:text-foreground"
            >
              <RefreshCw
                className={`size-4 ${refreshing ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
            </button>
          </h2>

          {roomList.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nenhuma sala aberta agora.</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {roomList.map((room, index) => {
                const full = room.players >= room.max;
                return (
                  <li
                    key={room.id}
                    className="flex items-center gap-4 rounded-2xl border border-white/5 bg-black/55 p-2.5 shadow-[0_18px_45px_-24px_rgb(0_0_0/0.9)] backdrop-blur"
                  >
                    <Image
                      src={room.cover}
                      alt={`Capa de ${room.game}`}
                      width={60}
                      height={76}
                      className="h-[76px] w-[60px] shrink-0 rounded-lg object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="flex min-w-0 items-center gap-2 text-[17px] leading-tight font-bold">
                        <span className="truncate">{room.name ?? `Sala de ${room.host}`}</span>
                        {room.private ? (
                          <span className="flex shrink-0 items-center gap-1 rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold text-white/55">
                            <Lock className="size-2.5" aria-hidden="true" />
                            Privada
                          </span>
                        ) : (
                          <span className="flex shrink-0 items-center gap-1 rounded bg-emerald-400/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                            <Globe className="size-2.5" aria-hidden="true" />
                            Pública
                          </span>
                        )}
                      </p>
                      <p className="mt-1 truncate text-sm text-white/45">{room.game}</p>
                      <p className="mt-2.5 flex items-center gap-1.5 text-[13px] font-semibold text-white/45">
                        <span
                          aria-hidden="true"
                          className={`flex size-[18px] shrink-0 items-center justify-center rounded-full text-[9px] font-black text-white ${
                            index % 2 === 0
                              ? "bg-gradient-to-br from-violet-500 to-indigo-800"
                              : "bg-gradient-to-br from-amber-500 to-rose-800"
                          }`}
                        >
                          {room.host.charAt(0)}
                        </span>
                        <span className="truncate">
                          {room.host}
                          <span className="font-medium text-white/35">#{room.tag}</span>
                        </span>
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-2 self-stretch py-0.5">
                      <button
                        type="button"
                        disabled={full}
                        className={
                          full
                            ? "h-9 w-[86px] cursor-not-allowed rounded-[10px] bg-white/[0.07] text-sm font-bold text-white/70"
                            : "h-9 w-[86px] rounded-[10px] bg-primary text-sm font-bold text-primary-foreground shadow-[0_8px_28px_-8px_var(--color-primary)] transition hover:brightness-110"
                        }
                      >
                        {full ? "Cheia" : "Entrar"}
                      </button>
                      <span className="mt-auto flex items-center gap-1 pr-1 text-xs font-semibold text-white/45">
                        <Users className="size-3.5" aria-hidden="true" />
                        {room.players}/{room.max}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </aside>

      <section className="relative z-10 flex flex-1 flex-col items-center justify-center gap-14 px-6 py-16">
        <h1 className="text-4xl font-bold tracking-tight">Multiplayer</h1>

        <div className="flex flex-col items-center">
          <div className="relative">
            <div className="flex size-[120px] items-center justify-center rounded-full bg-gradient-to-br from-[#2b4a9a] to-[#141b3d] text-5xl font-black ring-[3px] ring-p1 ring-offset-[3px] ring-offset-background shadow-[0_0_28px_-4px_var(--color-p1)]">
              {currentUser.initial}
            </div>
            <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-p1 px-2 py-0.5 text-[10px] font-bold text-background">
              P1
            </span>
          </div>
          <p className="mt-5 text-base font-bold">
            {currentUser.name}
            <span className="font-medium text-muted-foreground">#{currentUser.tag}</span>
          </p>
          <p className="mt-2 text-sm text-muted-foreground">Você</p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-4">
          <button
            type="button"
            onClick={() => (hasComfort ? setCreateOpen(true) : setComfortOpen(true))}
            className="flex h-[52px] items-center gap-3 rounded-xl bg-primary px-8 text-lg font-bold text-primary-foreground shadow-[0_12px_40px_-8px_var(--color-primary)] transition hover:brightness-110"
          >
            <Gamepad2 className="size-5" aria-hidden="true" />
            Abrir sala
            <span className="flex items-center gap-1 rounded-full bg-primary-foreground/20 px-2.5 py-1 text-xs">
              <Gem className="size-3" aria-hidden="true" />
              Comfort
            </span>
          </button>
          <span className="text-sm text-muted-foreground">ou</span>
          <form className="flex h-[52px] overflow-hidden rounded-xl border border-border bg-background/80">
            <label htmlFor="room-code" className="sr-only">
              Código da sala
            </label>
            <input
              id="room-code"
              placeholder="Código"
              className="w-[168px] bg-transparent px-4 text-lg font-semibold placeholder:text-muted-foreground focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Entrar na sala"
              className="flex w-[52px] items-center justify-center border-l border-border transition hover:bg-secondary"
            >
              <ArrowRight className="size-4" aria-hidden="true" />
            </button>
          </form>
        </div>
      </section>

      {tutorialOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
          onClick={() => setTutorialOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Tutorial do Multiplayer"
        >
          <div
            className="relative w-full max-w-3xl rounded-2xl border border-white/10 bg-[#0c0c10] p-3 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              aria-label="Fechar tutorial"
              onClick={() => setTutorialOpen(false)}
              className="absolute -top-3 -right-3 z-10 flex size-9 items-center justify-center rounded-full border border-white/15 bg-[#1a1a20] text-white transition hover:bg-[#26262e]"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
            {tutorialSrc ? (
              <video
                controls
                autoPlay
                playsInline
                className="aspect-video max-h-[75dvh] w-full rounded-xl bg-black"
                src={tutorialSrc}
              />
            ) : tutorialError ? (
              <div className="flex aspect-video w-full flex-col items-center justify-center gap-3 rounded-xl bg-black text-sm text-white/60">
                Não consegui carregar o tutorial.
                <button
                  type="button"
                  onClick={openTutorial}
                  className="rounded-lg bg-primary px-4 py-2 font-bold text-primary-foreground transition hover:brightness-110"
                >
                  Tentar de novo
                </button>
              </div>
            ) : (
              <div className="flex aspect-video w-full items-center justify-center rounded-xl bg-black text-sm text-white/60">
                Carregando tutorial…
              </div>
            )}
          </div>
        </div>
      )}

      {createOpen && (
        <CreateRoomModal
          onClose={() => setCreateOpen(false)}
          onCreate={(room) => {
            setRoomList((list) => [room, ...list]);
            setCreateOpen(false);
          }}
        />
      )}

      {comfortOpen && (
        <ComfortUpsellModal
          title="Abrir sala é do Vyron Comfort"
          description="Até 3 amigos jogam no seu PC pela internet, cada um com o controle dele, só com o launcher. Entrar na sala de alguém continua livre."
          onClose={() => setComfortOpen(false)}
          header={
            <div className="relative overflow-hidden bg-[radial-gradient(ellipse_70%_120%_at_50%_0%,_rgb(139_61_255/0.45)_0%,_rgb(60_20_120/0.25)_55%,_transparent_100%)] bg-[#150f24] px-6 py-8">
              <div className="flex items-center justify-center gap-4">
                <div className="relative">
                  <div className="flex size-[72px] items-center justify-center rounded-full bg-gradient-to-br from-[#2b4a9a] to-[#141b3d] text-3xl font-black text-white ring-[3px] ring-p1 ring-offset-[3px] ring-offset-[#150f24] shadow-[0_0_28px_-4px_var(--color-p1)]">
                    {currentUser.initial}
                  </div>
                  <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-p1 px-2 py-0.5 text-[10px] font-bold text-background">
                    P1
                  </span>
                </div>
                {[2, 3, 4].map((player) => (
                  <div
                    key={player}
                    aria-hidden="true"
                    className="flex size-[72px] items-center justify-center rounded-full border-2 border-white/15 text-white/40"
                  >
                    <Plus className="size-6" />
                  </div>
                ))}
              </div>
            </div>
          }
        />
      )}
    </div>
  );
}

function Segmented<T extends string | number>({
  value,
  onChange,
  options,
  ariaLabel,
}: {
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: React.ReactNode }[];
  ariaLabel: string;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className="flex rounded-2xl border border-white/[0.08] bg-black/70 p-1 shadow-[inset_0_2px_10px_rgb(0_0_0/0.55),inset_0_1px_0_rgb(255_255_255/0.05)]"
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={String(option.value)}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(option.value)}
            className={`flex h-10 min-w-0 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-2 text-[15px] font-extrabold tracking-[-0.02em] transition-all duration-200 active:scale-[0.98] ${
              selected
                ? "bg-[linear-gradient(180deg,rgb(255_255_255/0.17),rgb(255_255_255/0.1))] text-white shadow-[0_6px_18px_rgb(0_0_0/0.5),inset_0_1px_0_rgb(255_255_255/0.22)] ring-1 ring-white/15"
                : "text-white/35 hover:bg-white/[0.05] hover:text-white/85"
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

const IMAGE_NOTES: Record<string, string> = {
  "720p": "Mais leve e com menos atraso. Ideal pra internet fraca.",
  "1080p": "Equilíbrio entre qualidade e atraso. Pede uma internet boa.",
  "4K": "Até o tamanho da sua tela. Tem mais atraso e pede PC e internet fortes.",
};

const FPS_NOTES: Record<number, string> = {
  15: "Por segundo. Menos gasta menos internet.",
  30: "Por segundo. Equilíbrio entre fluidez e internet.",
  60: "Por segundo. 60 é o mais fluido.",
};

function CreateRoomModal({
  onClose,
  onCreate,
}: {
  onClose: () => void;
  onCreate: (room: LocalRoom) => void;
}) {
  const defaultName = `Sala de ${currentUser.name}`;
  const [name, setName] = useState("");
  const [query, setQuery] = useState("");
  const [games, setGames] = useState<InstalledGame[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [access, setAccess] = useState<"code" | "public">("code");
  const [players, setPlayers] = useState(4);
  const [image, setImage] = useState("4K");
  const [fps, setFps] = useState(60);

  useEffect(() => {
    setGames(loadInstalledGames());
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const visible = games.filter((g) => g.title.toLowerCase().includes(query.trim().toLowerCase()));
  const selected = games.find((g) => g.id === selectedId) ?? null;

  const create = () => {
    if (!selected) return;
    onCreate({
      id: `sala-${currentUser.name}-${Date.now()}`,
      name: name.trim() || defaultName,
      host: currentUser.name,
      tag: currentUser.tag,
      game: selected.title,
      cover: selected.cover,
      players: 1,
      max: players,
      private: access === "code",
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Abrir sala"
    >
      <div
        className="rise-in relative flex max-h-[calc(100dvh-2rem)] w-full max-w-[940px] flex-col overflow-y-auto rounded-[24px] lg:overflow-hidden [&>*]:shrink-0 border border-white/[0.12] bg-[linear-gradient(165deg,#191922_0%,#101016_48%,#0a0a0e_100%)] p-6 antialiased shadow-[0_50px_140px_-24px_rgb(0_0_0/0.95),0_0_90px_-42px_var(--color-primary),inset_0_1px_0_rgb(255_255_255/0.1)] [text-rendering:optimizeLegibility] sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-[radial-gradient(ellipse_58%_100%_at_50%_0%,_color-mix(in_oklch,var(--color-primary)_24%,transparent)_0%,_transparent_78%)]"
        />
        {selected && (
          <Image
            key={selected.id}
            src={selected.cover}
            alt=""
            aria-hidden="true"
            width={420}
            height={420}
            className="pointer-events-none absolute -top-24 right-[-60px] size-[420px] rounded-full object-cover opacity-[0.16] blur-3xl saturate-150 transition-opacity duration-500"
          />
        )}
        <div className="relative flex items-start justify-between gap-4">
          <div>
            <p className="mb-2 flex w-fit items-center gap-1.5 rounded-full border border-primary/35 bg-primary/15 px-3 py-1 text-[11px] font-black uppercase tracking-[0.14em] text-primary-foreground/90 shadow-[0_0_24px_-8px_var(--color-primary)]">
              <Gem className="size-3.5" aria-hidden="true" /> Vyron Comfort
            </p>
            <h2 className="text-[30px] font-black leading-none tracking-[-0.04em] text-white">Abrir sala</h2>
            <p className="mt-1.5 max-w-[560px] text-[15px] font-semibold leading-snug tracking-[-0.015em] text-white/55">
              Seus amigos entram e jogam no seu PC, cada um com o controle dele.
            </p>
          </div>
          <button
            type="button"
            aria-label="Fechar"
            onClick={onClose}
            className="flex size-10 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.05] text-white/60 transition-all duration-300 hover:rotate-90 hover:border-white/20 hover:bg-white/10 hover:text-white active:scale-95"
          >
            <X className="size-[18px]" strokeWidth={2.5} aria-hidden="true" />
          </button>
        </div>

        <label htmlFor="room-name" className="sr-only">
          Nome da sala
        </label>
        <input
          id="room-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={defaultName}
          maxLength={48}
          className="relative mt-5 h-[52px] min-h-[52px] w-full shrink-0 rounded-2xl border border-primary/70 bg-black/60 px-5 text-[17px] font-extrabold tracking-[-0.02em] text-white shadow-[0_0_0_4px_color-mix(in_oklch,var(--color-primary)_12%,transparent),inset_0_2px_12px_rgb(0_0_0/0.5)] outline-none transition-all duration-200 placeholder:font-bold placeholder:text-white/35 focus:border-primary focus:bg-black/75 focus:shadow-[0_0_0_5px_color-mix(in_oklch,var(--color-primary)_22%,transparent),0_14px_44px_-14px_var(--color-primary)]"
        />

        <div className="relative mt-6 flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-lg font-black tracking-[-0.03em] text-white">Qual jogo?</h3>
          <div className="flex h-10 w-full max-w-[220px] items-center gap-2.5 rounded-[14px] border border-white/10 bg-black/55 px-4 shadow-[inset_0_2px_10px_rgb(0_0_0/0.45)] transition-all duration-200 focus-within:border-primary/60 focus-within:bg-black/75 focus-within:shadow-[0_0_0_4px_color-mix(in_oklch,var(--color-primary)_14%,transparent)]">
            <Search className="size-[18px] shrink-0 text-white/45" strokeWidth={2.5} aria-hidden="true" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar"
              aria-label="Buscar jogo instalado"
              className="w-full bg-transparent text-base font-bold tracking-[-0.015em] text-white outline-none placeholder:text-white/40"
            />
          </div>
        </div>

        {visible.length === 0 ? (
          <p className="relative mt-5 text-base font-semibold text-white/55">
            {games.length === 0
              ? "Nenhum jogo instalado ainda. Instale um jogo pra abrir uma sala com ele."
              : "Nenhum jogo instalado com esse nome."}
          </p>
        ) : (
          <div className="relative mt-4 flex flex-wrap gap-4">
            {visible.map((game) => {
              const active = game.id === selectedId;
              return (
                <button
                  key={game.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedId(active ? null : game.id)}
                  className="group w-[116px] text-left transition-transform duration-300 hover:-translate-y-1.5 active:scale-[0.98]"
                >
                  <span className="relative block">
                  <Image
                    src={game.cover}
                    alt={`Capa de ${game.title}`}
                    width={116}
                    height={148}
                    className={`h-[148px] w-[116px] rounded-[14px] object-cover transition-all duration-300 ${
                      active
                        ? "scale-[1.03] shadow-[0_24px_60px_-14px_var(--color-primary)] ring-[3px] ring-primary ring-offset-2 ring-offset-[#101016]"
                        : "opacity-75 saturate-[0.95] ring-1 ring-white/10 group-hover:opacity-100 group-hover:shadow-[0_18px_44px_-16px_rgb(0_0_0/0.9)] group-hover:saturate-100"
                    }`}
                  />
                  {active && (
                    <span className="absolute right-2.5 top-2.5 flex size-7 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-[0_8px_24px_-4px_var(--color-primary)] ring-[3px] ring-[#101016]">
                      <Check className="size-4" strokeWidth={4} aria-hidden="true" />
                    </span>
                  )}
                  </span>
                  <span
                    className={`mt-2.5 block truncate text-sm leading-tight tracking-[-0.015em] transition-colors duration-200 ${active ? "font-black text-white" : "font-bold text-white/60 group-hover:text-white/90"}`}
                  >
                    {game.title}
                  </span>
                  <span className={`mt-1 block truncate text-[11px] font-black uppercase tracking-[0.12em] transition-colors duration-200 ${active ? "text-primary-foreground/70" : "text-white/40 group-hover:text-white/60"}`}>
                    {game.console}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        <div className="relative mt-6 grid gap-3 md:grid-cols-2 lg:grid-cols-[1.65fr_1fr_1fr_1.1fr]">
          <div className="rounded-[18px] border border-white/[0.08] bg-[linear-gradient(180deg,rgb(255_255_255/0.05),rgb(255_255_255/0.02))] p-4 shadow-[0_18px_44px_-28px_rgb(0_0_0/0.9),inset_0_1px_0_rgb(255_255_255/0.07)] backdrop-blur transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-[0_24px_54px_-28px_rgb(0_0_0/0.95),0_0_36px_-24px_var(--color-primary),inset_0_1px_0_rgb(255_255_255/0.09)] ">
            <h3 className="mb-3 text-[15px] font-black tracking-[-0.02em] text-white">Quem entra</h3>
            <Segmented
              ariaLabel="Quem entra"
              value={access}
              onChange={setAccess}
              options={[
                {
                  value: "code",
                  label: (
                    <>
                      <KeyRound className="size-4 shrink-0" strokeWidth={2.5} aria-hidden="true" /> Com código
                    </>
                  ),
                },
                {
                  value: "public",
                  label: (
                    <>
                      <Globe className="size-4 shrink-0" strokeWidth={2.5} aria-hidden="true" /> Pública
                    </>
                  ),
                },
              ]}
            />
            <p className="mt-3 min-h-10 text-[13px] font-semibold leading-snug tracking-[-0.01em] text-white/55">
              {access === "code"
                ? "Só entra quem tiver o código."
                : "Qualquer um entra pela lista de salas."}
            </p>
          </div>

          <div className="rounded-[18px] border border-white/[0.08] bg-[linear-gradient(180deg,rgb(255_255_255/0.05),rgb(255_255_255/0.02))] p-4 shadow-[0_18px_44px_-28px_rgb(0_0_0/0.9),inset_0_1px_0_rgb(255_255_255/0.07)] backdrop-blur transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-[0_24px_54px_-28px_rgb(0_0_0/0.95),0_0_36px_-24px_var(--color-primary),inset_0_1px_0_rgb(255_255_255/0.09)] ">
            <h3 className="mb-3 text-[15px] font-black tracking-[-0.02em] text-white">Jogadores</h3>
            <Segmented
              ariaLabel="Jogadores"
              value={players}
              onChange={setPlayers}
              options={[2, 3, 4].map((n) => ({ value: n, label: n }))}
            />
            <p className="mt-3 min-h-10 text-[13px] font-semibold leading-snug tracking-[-0.01em] text-white/55">Contando com você.</p>
          </div>

          <div className="rounded-[18px] border border-white/[0.08] bg-[linear-gradient(180deg,rgb(255_255_255/0.05),rgb(255_255_255/0.02))] p-4 shadow-[0_18px_44px_-28px_rgb(0_0_0/0.9),inset_0_1px_0_rgb(255_255_255/0.07)] backdrop-blur transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-[0_24px_54px_-28px_rgb(0_0_0/0.95),0_0_36px_-24px_var(--color-primary),inset_0_1px_0_rgb(255_255_255/0.09)] ">
            <h3 className="mb-3 text-[15px] font-black tracking-[-0.02em] text-white">Imagem</h3>
            <Segmented
              ariaLabel="Imagem"
              value={image}
              onChange={setImage}
              options={["720p", "1080p", "4K"].map((v) => ({ value: v, label: v }))}
            />
            <p className="mt-3 min-h-10 text-[13px] font-semibold leading-snug tracking-[-0.01em] text-white/55">{IMAGE_NOTES[image]}</p>
          </div>

          <div className="rounded-[18px] border border-white/[0.08] bg-[linear-gradient(180deg,rgb(255_255_255/0.05),rgb(255_255_255/0.02))] p-4 shadow-[0_18px_44px_-28px_rgb(0_0_0/0.9),inset_0_1px_0_rgb(255_255_255/0.07)] backdrop-blur transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-[0_24px_54px_-28px_rgb(0_0_0/0.95),0_0_36px_-24px_var(--color-primary),inset_0_1px_0_rgb(255_255_255/0.09)] ">
            <h3 className="mb-3 text-[15px] font-black tracking-[-0.02em] text-white">Quadros</h3>
            <Segmented
              ariaLabel="Quadros por segundo"
              value={fps}
              onChange={setFps}
              options={[15, 30, 60].map((n) => ({ value: n, label: n }))}
            />
            <p className="mt-3 min-h-10 text-[13px] font-semibold leading-snug tracking-[-0.01em] text-white/55">{FPS_NOTES[fps]}</p>
          </div>
        </div>

        <div aria-hidden="true" className="relative mt-6 h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent" />
        <button
          type="button"
          onClick={create}
          disabled={!selected}
          className={`relative mt-5 flex h-14 w-full items-center justify-center gap-3 rounded-2xl text-[17px] font-black tracking-[-0.025em] transition-all duration-300 ${
            selected
              ? "bg-[linear-gradient(180deg,color-mix(in_oklch,var(--color-primary)_82%,white)_0%,var(--color-primary)_52%,color-mix(in_oklch,var(--color-primary)_88%,black)_100%)] text-primary-foreground shadow-[0_24px_64px_-14px_var(--color-primary),inset_0_1px_0_rgb(255_255_255/0.45)] ring-1 ring-white/25 hover:-translate-y-0.5 hover:brightness-110 hover:shadow-[0_30px_76px_-14px_var(--color-primary),inset_0_1px_0_rgb(255_255_255/0.45)] active:translate-y-0 active:scale-[0.995]"
              : "cursor-not-allowed border border-white/[0.07] bg-white/[0.04] text-white/35 shadow-[inset_0_1px_0_rgb(255_255_255/0.04)]"
          }`}
        >
          <Gamepad2 className="size-6 shrink-0" strokeWidth={2.5} aria-hidden="true" />
          <span className="truncate">{selected ? `Abrir com ${selected.title}` : "Abrir sala"}</span>
        </button>
        {!selected && (
          <p className="relative mt-2.5 text-center text-[13px] text-sm font-semibold text-white/45">Escolha um jogo pra abrir a sala.</p>
        )}
      </div>
    </div>
  );
}
