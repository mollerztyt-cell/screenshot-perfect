import { createFileRoute, Link } from "@tanstack/react-router";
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
import { ArrowRight, Bell, ArrowLeftRight, Check, ChevronDown, ChevronUp, Copy, Eye, EyeOff, Gamepad2, Gem, Globe, KeyRound, LoaderCircle, Lock, Mic, MicOff, Play, Plus, Power, RefreshCw, Search, Send, ShieldCheck, SlidersHorizontal, Speaker, Users, Volume2, X } from "lucide-react";
import { currentUser, rooms } from "@/lib/data";
import { exampleResidentEvil4, loadInstalledGames, type InstalledGame } from "@/lib/installed-games";
import { readVoiceConfig, RoomVoiceClient, type VoiceStatus } from "@/lib/voice-signaling";
import { useComfort } from "@/lib/comfort";
import { ComfortBadge, IdentityAvatar } from "@/components/arena/identity-avatar";
import { useProfileIdentity } from "@/lib/profile";
import { useFriendsState, type FriendProfile } from "@/lib/friends";
import { useModalFocus } from "@/lib/use-modal-focus";

type LocalRoom = (typeof rooms)[number] & { name?: string };

type RoomSettings = {
  access: "code" | "public";
  players: number;
  image: string;
  fps: number;
  locked: boolean;
  fullscreen: boolean;
};

type ActiveRoom = {
  id: string;
  name: string;
  game: InstalledGame;
  code: string;
  settings: RoomSettings;
  /** "guest" quando entrou por convite, pela lista ou por código: o dono é o P1 e você é o P2. */
  role?: "host" | "guest";
  /** Dono da sala quando você é convidado (sem isso, o dono é você). */
  host?: { name: string; tag: string };
};

/** Copia de verdade: clipboard moderno, com fallback; false se nada funcionou. */
async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const area = document.createElement("textarea");
      area.value = text;
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand("copy");
      area.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

function MultiplayerPage() {
  const identity = useProfileIdentity();
  const { comfort } = Route.useSearch();
  // Liberado com a compra (simulada por ora) ou ?comfort=1 pra testar.
  // Hook sempre chamado (sem curto-circuito) pra ordem dos hooks não mudar
  // quando o ?comfort entra/sai da URL.
  const comfortOwned = useComfort();
  const hasComfort = comfort === 1 || comfortOwned;
  const [comfortOpen, setComfortOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [roomList, setRoomList] = useState<LocalRoom[]>(rooms);
  const [tutorialOpen, setTutorialOpen] = useState(false);
  const [activeRoom, setActiveRoom] = useState<ActiveRoom | null>(null);
  const [invite, setInvite] = useState<number | null>(null);
  const [joinCode, setJoinCode] = useState("");
  const [codeError, setCodeError] = useState(false);

  const makeCode = () => {
    const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ";
    return Array.from({ length: 6 }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join("");
  };

  // Entrar numa sala da lista: você vira convidado (P2), o dono continua P1.
  // Sala privada aparece na lista, mas só entra com o código (como diz o
  // ajuste "Quem entra"): clicar nela leva o foco pro campo do código.
  const joinListedRoom = (room: LocalRoom) => {
    if (room.private) {
      document.getElementById("room-code")?.focus();
      return;
    }
    setActiveRoom({
      id: room.id,
      name: room.name ?? `Sala de ${room.host}`,
      game: { id: `${room.id}-game`, title: room.game, console: "", cover: room.cover },
      code: makeCode(),
      settings: { access: room.private ? "code" : "public", players: room.max, image: "4K", fps: 60, locked: false, fullscreen: false },
      role: "guest",
      host: { name: room.host, tag: room.tag },
    });
  };

  // Sem servidor ainda, um código de 6 letras entra na sala simulada,
  // do mesmo jeito que o "Simular convite". Código curto só avisa.
  const joinByCode = () => {
    const code = joinCode.trim().toUpperCase();
    // Código da sala são 6 letras (o gerador não usa dígitos).
    if (!/^[A-Z]{6}$/.test(code)) {
      setCodeError(true);
      return;
    }
    setCodeError(false);
    setActiveRoom({
      id: `codigo-${code}`,
      name: "Sala de Nozes",
      game: exampleResidentEvil4(),
      code,
      settings: { access: "code", players: 4, image: "4K", fps: 60, locked: false, fullscreen: false },
      role: "guest",
      host: { name: "Nozes", tag: "4666" },
    });
  };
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

  if (activeRoom) {
    return (
      <>
        <RoomScreen
          room={activeRoom}
          onTutorial={openTutorial}
          onExit={() => {
            // Convidado só sai: a sala continua na lista. Dono encerrando tira da lista.
            if (activeRoom.role !== "guest") {
              setRoomList((list) => list.filter((r) => r.id !== activeRoom.id));
            }
            setActiveRoom(null);
          }}
          onUpdate={(next) => {
            setActiveRoom(next);
            if (next.role === "guest") return;
            setRoomList((list) =>
              list.map((r) =>
                r.id === next.id
                  ? { ...r, name: next.name, game: next.game.title, cover: next.game.cover, max: next.settings.players, private: next.settings.access === "code" }
                  : r,
              ),
            );
          }}
        />
        {tutorialOpen && (
        <TutorialModal
          src={tutorialSrc}
          error={tutorialError}
          onClose={() => setTutorialOpen(false)}
          onRetry={openTutorial}
        />
      )}

      </>
    );
  }

  return (
    <div className="relative flex min-h-dvh flex-col items-center justify-center gap-[clamp(28px,5vh,56px)] overflow-hidden px-6 py-8 sm:px-8">
      {/* Brilho roxo centralizado atrás dos lugares. */}
      <div
        className="pointer-events-none absolute top-[42%] left-1/2 h-[560px] w-[min(980px,92%)] -translate-x-1/2 -translate-y-1/2 bg-[radial-gradient(ellipse_55%_55%_at_50%_50%,_color-mix(in_oklch,var(--color-primary)_42%,transparent)_0%,_color-mix(in_oklch,var(--color-primary)_16%,transparent)_48%,_transparent_78%)]"
        aria-hidden="true"
      />

      <button
        type="button"
        onClick={openTutorial}
        className="absolute top-6 left-6 z-20 flex cursor-pointer items-center gap-2 rounded-full border border-border bg-background/60 py-1.5 pr-4 pl-1.5 text-sm font-bold backdrop-blur transition hover:bg-background/80"
      >
        <span className="flex size-7 items-center justify-center rounded-full bg-primary">
          <Play className="size-3 fill-current" aria-hidden="true" />
        </span>
        Tutorial <span className="text-xs font-medium text-muted-foreground">1 min</span>
      </button>

      <div className="relative z-10 text-center">
        <h1 className="text-[44px] leading-none font-black tracking-[-0.03em]">Multiplayer</h1>
        <p className="mt-3 text-base text-white/60">Seu sofá, com os amigos de qualquer lugar.</p>
      </div>

      <div className="relative z-10 flex flex-wrap items-start justify-center gap-[clamp(24px,5vw,72px)]">
        <div className="flex w-[clamp(104px,14vh,148px)] flex-col items-center">
          <div className="relative">
            <span
              aria-hidden="true"
              className="absolute -bottom-3 left-1/2 h-8 w-[85%] -translate-x-1/2 rounded-full bg-[#1fa2ff]/45 blur-xl"
            />
            <IdentityAvatar
              identity={identity}
              className="relative size-[clamp(104px,14vh,148px)] bg-gradient-to-br from-[#2b4a9a] to-[#141b3d] text-[clamp(2.75rem,6vh,4rem)] font-black shadow-[0_0_36px_-6px_#1fa2ff] ring-[3px] ring-[#1fa2ff]"
            />
            <span className="absolute -bottom-2.5 left-1/2 z-10 -translate-x-1/2 rounded-full bg-[#1fa2ff] px-2.5 py-0.5 text-[11px] font-black text-black">
              P1
            </span>
          </div>
          <p className="mt-6 max-w-full truncate text-base font-bold">{identity.name}</p>
          <p className="mt-1 text-sm text-muted-foreground">Você</p>
        </div>
        {[
          { label: "P2", color: "#a78bfa" },
          { label: "P3", color: "#34d399" },
          { label: "P4", color: "#fbbf24" },
        ].map((slot) => (
          <button
            key={slot.label}
            type="button"
            onClick={() => (hasComfort ? setCreateOpen(true) : setComfortOpen(true))}
            aria-label={`Abrir sala no lugar ${slot.label}`}
            className="group flex w-[clamp(104px,14vh,148px)] flex-col items-center"
          >
            <span className="relative block">
              <span
                aria-hidden="true"
                className="absolute -bottom-3 left-1/2 h-8 w-[85%] -translate-x-1/2 rounded-full opacity-45 blur-xl transition group-hover:opacity-70"
                style={{ backgroundColor: slot.color }}
              />
              <span
                className="relative flex size-[clamp(104px,14vh,148px)] items-center justify-center rounded-full border-2 bg-black/45 backdrop-blur transition group-hover:bg-black/65"
                style={{ borderColor: slot.color, color: slot.color, boxShadow: `0 0 36px -10px ${slot.color}` }}
              >
                <Gamepad2 className="size-[clamp(2.5rem,5.5vh,3.5rem)]" aria-hidden="true" />
              </span>
              <span
                className="absolute -bottom-2.5 left-1/2 z-10 -translate-x-1/2 rounded-full px-2.5 py-0.5 text-[11px] font-black text-black"
                style={{ backgroundColor: slot.color }}
              >
                {slot.label}
              </span>
            </span>
            <span className="mt-6 text-base font-bold text-white">Vazio</span>
            <span className="mt-1 text-sm text-muted-foreground">Abrir sala</span>
          </button>
        ))}
      </div>

      <div className="relative z-10 flex flex-wrap items-center justify-center gap-4">
        <button
          type="button"
          data-pad-first
          onClick={() => (hasComfort ? setCreateOpen(true) : setComfortOpen(true))}
          className="flex h-14 items-center gap-3 rounded-2xl bg-primary px-8 text-lg font-bold text-primary-foreground shadow-[0_12px_40px_-8px_var(--color-primary)] transition hover:brightness-110"
        >
          Abrir sala
          <span className="flex items-center gap-1 rounded-full bg-primary-foreground/20 px-2.5 py-1 text-xs">
            <Gem className="size-3" aria-hidden="true" />
            Comfort
          </span>
        </button>
        <span className="text-sm text-muted-foreground">ou</span>
        <div className="relative">
          <form
            className={`flex h-14 overflow-hidden rounded-2xl border bg-black/55 backdrop-blur transition ${codeError ? "border-red-400/70 shadow-[0_0_0_3px_rgb(248_113_113/0.15)]" : "border-white/10"}`}
            onSubmit={(e) => {
              e.preventDefault();
              joinByCode();
            }}
          >
            <label htmlFor="room-code" className="sr-only">
              Código da sala
            </label>
            <input
              id="room-code"
              value={joinCode}
              onChange={(e) => {
                setJoinCode(e.target.value.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 6));
                setCodeError(false);
              }}
              placeholder="Código"
              maxLength={6}
              autoComplete="off"
              className="w-[176px] bg-transparent px-5 text-lg font-bold tracking-[0.18em] uppercase placeholder:font-semibold placeholder:tracking-normal placeholder:normal-case placeholder:text-white/70 focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Entrar na sala"
              className="flex w-[52px] items-center justify-center transition hover:bg-white/5 active:scale-95"
            >
              <ArrowRight className="size-4" aria-hidden="true" />
            </button>
          </form>
          {codeError && (
            <p className="absolute top-full left-1/2 mt-2 -translate-x-1/2 text-[13px] font-bold whitespace-nowrap text-red-300">
              O código tem 6 letras.
            </p>
          )}
        </div>
      </div>

      <section className="relative z-10 w-full max-w-[1240px]">
        <h2 className="flex items-center gap-3 text-lg font-extrabold">
          Salas abertas
          <button
            type="button"
            aria-label="Atualizar salas"
            aria-busy={refreshing}
            onClick={refreshRooms}
            className="text-muted-foreground transition hover:text-foreground"
          >
            <RefreshCw className={`size-4 ${refreshing ? "animate-spin" : ""}`} aria-hidden="true" />
          </button>
        </h2>

        {roomList.length === 0 ? (
          <p className="mt-5 text-sm text-muted-foreground">Nenhuma sala aberta agora.</p>
        ) : (
          <ul className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {roomList.map((room) => {
              const full = room.players >= room.max;
              return (
                <li
                  key={room.id}
                  className={`flex items-center gap-3.5 rounded-2xl border border-white/[0.08] bg-black/55 p-3 shadow-[0_18px_45px_-24px_rgb(0_0_0/0.9)] backdrop-blur ${full ? "opacity-55" : ""}`}
                >
                  <Image
                    src={room.cover}
                    alt={`Capa de ${room.game}`}
                    width={66}
                    height={88}
                    className="h-[88px] w-[66px] shrink-0 rounded-lg object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-[17px] leading-tight font-bold whitespace-nowrap">
                      {room.name ?? `Sala de ${room.host}`}
                    </p>
                    <p className="mt-1 truncate text-sm text-white/45">{room.game}</p>
                    <p className="mt-2.5 flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap text-white/50">
                      {room.private ? (
                        <Lock className="size-3.5 shrink-0 text-amber-200/60" aria-hidden="true" />
                      ) : (
                        <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-sky-400" />
                      )}
                      {room.private ? "Privada" : "Pública"} · {room.players}/{room.max} jogadores
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={full}
                    onClick={() => joinListedRoom(room)}
                    className={
                      full
                        ? "h-10 w-[72px] shrink-0 cursor-not-allowed rounded-xl bg-white/[0.08] text-sm font-bold text-white/80"
                        : "h-10 w-[72px] shrink-0 rounded-xl bg-primary text-sm font-bold text-primary-foreground shadow-[0_8px_28px_-8px_var(--color-primary)] transition hover:brightness-110"
                    }
                  >
                    {full ? "Cheia" : "Entrar"}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <button
        type="button"
        onClick={() => setInvite(Date.now())}
        className="absolute right-6 bottom-6 z-20 flex items-center gap-1.5 rounded-full border border-white/10 bg-black/45 px-3.5 py-2 text-xs font-bold text-white/55 backdrop-blur transition hover:border-violet-400/40 hover:text-white active:scale-[0.98]"
      >
        <Bell className="size-3.5" aria-hidden="true" />
        Simular convite
      </button>

      {invite !== null && (
        <InviteToast
          key={invite}
          onAccept={() => {
            setInvite(null);
            setActiveRoom({
              id: `convite-${invite}`,
              name: "Sala de Nozes",
              game: exampleResidentEvil4(),
              code: "PKKHPB",
              settings: { access: "code", players: 4, image: "4K", fps: 60, locked: false, fullscreen: false },
              role: "guest",
              host: { name: "Nozes", tag: "4666" },
            });
          }}
          onDecline={() => setInvite(null)}
        />
      )}

      {tutorialOpen && (
        <TutorialModal src={tutorialSrc} error={tutorialError} onClose={() => setTutorialOpen(false)} onRetry={openTutorial} />
      )}

      {createOpen && (
        <CreateRoomModal
          onClose={() => setCreateOpen(false)}
          onCreate={(room, active) => {
            setRoomList((list) => [room, ...list]);
            setCreateOpen(false);
            setActiveRoom(active);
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
                  <IdentityAvatar identity={identity} className="size-[72px] bg-gradient-to-br from-[#2b4a9a] to-[#141b3d] text-3xl font-black text-white ring-[3px] ring-p1 ring-offset-[3px] ring-offset-[#150f24] shadow-[0_0_28px_-4px_var(--color-p1)]" />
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
  disabled = false,
}: {
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: React.ReactNode }[];
  ariaLabel: string;
  disabled?: boolean;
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
            disabled={disabled}
            onClick={() => onChange(option.value)}
            className={`flex h-10 min-w-0 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-2 text-[15px] font-extrabold tracking-[-0.02em] transition-all duration-200 active:scale-[0.98] ${
              selected
                ? "bg-violet-500/25 text-white shadow-[0_6px_18px_rgb(0_0_0/0.5),inset_0_1px_0_rgb(255_255_255/0.18)] ring-1 ring-violet-400/45"
                : "text-white/35 hover:bg-white/[0.05] hover:text-white/85"
            } ${disabled ? "cursor-not-allowed opacity-50" : ""}`}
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
  onCreate: (room: LocalRoom, active: ActiveRoom) => void;
}) {
  const identity = useProfileIdentity();
  const defaultName = `Sala de ${identity.name}`;
  const [name, setName] = useState("");
  const [query, setQuery] = useState("");
  const [games, setGames] = useState<InstalledGame[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [access, setAccess] = useState<"code" | "public">("code");
  const [players, setPlayers] = useState(4);
  const [image, setImage] = useState("4K");
  const [fps, setFps] = useState(60);

  const dialogRef = useModalFocus({ onClose });

  useEffect(() => {
    setGames(loadInstalledGames());
  }, []);

  const visible = games.filter((g) => g.title.toLowerCase().includes(query.trim().toLowerCase()));
  const selected = games.find((g) => g.id === selectedId) ?? null;
  const createdRef = useRef(false);

  const create = () => {
    // Clique duplo não pode criar duas salas na lista.
    if (!selected || createdRef.current) return;
    createdRef.current = true;
    const id = `sala-${currentUser.name}-${Date.now()}`;
    const roomName = name.trim() || defaultName;
    const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ";
    const code = Array.from({ length: 6 }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join("");
    onCreate(
      {
        id,
        name: roomName,
        host: identity.name,
        tag: identity.tag,
        game: selected.title,
        cover: selected.cover,
        players: 1,
        max: players,
        private: access === "code",
      },
      {
        id,
        name: roomName,
        game: selected,
        code,
        settings: { access, players, image, fps, locked: false, fullscreen: false },
      },
    );
  };

  return (
    <div
      ref={dialogRef}
      tabIndex={-1}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 p-4 outline-none"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Abrir sala"
    >
      <div
        className="rise-in relative flex max-h-[calc(100dvh-2rem)] w-full max-w-[940px] flex-col overflow-y-auto rounded-[24px] lg:overflow-hidden [&>*]:shrink-0 border border-white/[0.12] bg-[#0e0e12] p-6 antialiased shadow-[0_50px_140px_-24px_rgb(0_0_0/0.95),inset_0_1px_0_rgb(255_255_255/0.1)] [text-rendering:optimizeLegibility] sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative flex items-start justify-between gap-4">
          <div>
            <p className="mb-2 flex w-fit items-center gap-1.5 rounded-full border border-violet-400/35 bg-violet-500/10 px-3 py-1 text-[11px] font-black uppercase tracking-[0.14em] text-violet-300">
              <Gem className="size-3.5 text-violet-300" aria-hidden="true" /> Vyron Comfort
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
          className="relative mt-5 h-[52px] min-h-[52px] w-full shrink-0 rounded-2xl border border-white/15 bg-black/60 px-5 text-[17px] font-extrabold tracking-[-0.02em] text-white shadow-[inset_0_2px_12px_rgb(0_0_0/0.5)] outline-none transition-all duration-200 placeholder:font-bold placeholder:text-white/35 focus:border-violet-400/70 focus:bg-black/75 focus:shadow-[0_0_0_3px_rgb(167_139_250/0.14),inset_0_2px_12px_rgb(0_0_0/0.5)]"
        />

        <div className="relative mt-6 flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-lg font-black tracking-[-0.03em] text-white">Qual jogo?</h3>
          <div className="flex h-10 w-full max-w-[220px] items-center gap-2.5 rounded-[14px] border border-white/10 bg-black/55 px-4 shadow-[inset_0_2px_10px_rgb(0_0_0/0.45)] transition-all duration-200 focus-within:border-white/30 focus-within:bg-black/75">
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
          <div className="relative mt-4 flex flex-wrap gap-5">
            {visible.map((game) => {
              const active = game.id === selectedId;
              return (
                <button
                  key={game.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedId(active ? null : game.id)}
                  className="group w-[132px] text-left transition-transform duration-300 hover:-translate-y-1.5 active:scale-[0.98]"
                >
                  <span className="relative block">
                  <Image
                    src={game.cover}
                    alt={`Capa de ${game.title}`}
                    width={132}
                    height={168}
                    className={`h-[168px] w-[132px] rounded-[14px] object-cover transition-all duration-300 ${
                      active
                        ? "scale-[1.03] shadow-[0_24px_60px_-14px_rgb(0_0_0/0.9)] ring-[3px] ring-primary ring-offset-2 ring-offset-[#0e0e12]"
                        : "opacity-75 saturate-[0.95] ring-1 ring-white/10 group-hover:opacity-100 group-hover:shadow-[0_18px_44px_-16px_rgb(0_0_0/0.9)] group-hover:saturate-100"
                    }`}
                  />
                  {active && (
                    <span className="absolute right-2.5 top-2.5 flex size-7 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-[0_8px_24px_-4px_rgb(0_0_0/0.8)] ring-[3px] ring-[#0e0e12]">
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

        <div className="relative mt-5 grid gap-3 md:grid-cols-2 lg:grid-cols-[1.65fr_1fr_1fr_1.1fr]">
          <div className="rounded-[18px] border border-white/[0.08] bg-[linear-gradient(180deg,rgb(255_255_255/0.05),rgb(255_255_255/0.02))] px-4 py-3 shadow-[0_18px_44px_-28px_rgb(0_0_0/0.9),inset_0_1px_0_rgb(255_255_255/0.07)] backdrop-blur transition-all duration-300 hover:-translate-y-0.5 hover:border-white/20 hover:shadow-[0_24px_54px_-28px_rgb(0_0_0/0.95),inset_0_1px_0_rgb(255_255_255/0.09)] ">
            <h3 className="mb-2.5 text-[15px] font-black tracking-[-0.02em] text-white">Quem entra</h3>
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
            <p className="mt-2 text-[13px] font-semibold leading-snug tracking-[-0.01em] text-white/55">
              {access === "code"
                ? "Só entra quem tiver o código."
                : "Qualquer um entra pela lista de salas."}
            </p>
          </div>

          <div className="rounded-[18px] border border-white/[0.08] bg-[linear-gradient(180deg,rgb(255_255_255/0.05),rgb(255_255_255/0.02))] px-4 py-3 shadow-[0_18px_44px_-28px_rgb(0_0_0/0.9),inset_0_1px_0_rgb(255_255_255/0.07)] backdrop-blur transition-all duration-300 hover:-translate-y-0.5 hover:border-white/20 hover:shadow-[0_24px_54px_-28px_rgb(0_0_0/0.95),inset_0_1px_0_rgb(255_255_255/0.09)] ">
            <h3 className="mb-2.5 text-[15px] font-black tracking-[-0.02em] text-white">Jogadores</h3>
            <Segmented
              ariaLabel="Jogadores"
              value={players}
              onChange={setPlayers}
              options={[2, 3, 4].map((n) => ({ value: n, label: n }))}
            />
            <p className="mt-2 text-[13px] font-semibold leading-snug tracking-[-0.01em] text-white/55">Contando com você.</p>
          </div>

          <div className="rounded-[18px] border border-white/[0.08] bg-[linear-gradient(180deg,rgb(255_255_255/0.05),rgb(255_255_255/0.02))] px-4 py-3 shadow-[0_18px_44px_-28px_rgb(0_0_0/0.9),inset_0_1px_0_rgb(255_255_255/0.07)] backdrop-blur transition-all duration-300 hover:-translate-y-0.5 hover:border-white/20 hover:shadow-[0_24px_54px_-28px_rgb(0_0_0/0.95),inset_0_1px_0_rgb(255_255_255/0.09)] ">
            <h3 className="mb-2.5 text-[15px] font-black tracking-[-0.02em] text-white">Imagem</h3>
            <Segmented
              ariaLabel="Imagem"
              value={image}
              onChange={setImage}
              options={["720p", "1080p", "4K"].map((v) => ({ value: v, label: v }))}
            />
            <p className="mt-2 text-[13px] font-semibold leading-snug tracking-[-0.01em] text-white/55">{IMAGE_NOTES[image]}</p>
          </div>

          <div className="rounded-[18px] border border-white/[0.08] bg-[linear-gradient(180deg,rgb(255_255_255/0.05),rgb(255_255_255/0.02))] px-4 py-3 shadow-[0_18px_44px_-28px_rgb(0_0_0/0.9),inset_0_1px_0_rgb(255_255_255/0.07)] backdrop-blur transition-all duration-300 hover:-translate-y-0.5 hover:border-white/20 hover:shadow-[0_24px_54px_-28px_rgb(0_0_0/0.95),inset_0_1px_0_rgb(255_255_255/0.09)] ">
            <h3 className="mb-2.5 text-[15px] font-black tracking-[-0.02em] text-white">Quadros</h3>
            <Segmented
              ariaLabel="Quadros por segundo"
              value={fps}
              onChange={setFps}
              options={[15, 30, 60].map((n) => ({ value: n, label: n }))}
            />
            <p className="mt-2 text-[13px] font-semibold leading-snug tracking-[-0.01em] text-white/55">{FPS_NOTES[fps]}</p>
          </div>
        </div>

        <div aria-hidden="true" className="relative mt-5 h-px bg-gradient-to-r from-transparent via-white/15 to-transparent" />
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

function TutorialModal({
  src,
  error,
  onClose,
  onRetry,
}: {
  src: string | null;
  error: boolean;
  onClose: () => void;
  onRetry: () => void;
}) {
  const dialogRef = useModalFocus({ onClose });
  return (
    <div
      ref={dialogRef}
      tabIndex={-1}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm outline-none"
      onClick={onClose}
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
          onClick={onClose}
          className="absolute -top-3 -right-3 z-10 flex size-9 items-center justify-center rounded-full border border-white/15 bg-[#1a1a20] text-white transition hover:bg-[#26262e]"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
        {src ? (
          <video controls autoPlay playsInline className="aspect-video max-h-[75dvh] w-full rounded-xl bg-black" src={src} />
        ) : error ? (
          <div className="flex aspect-video w-full flex-col items-center justify-center gap-3 rounded-xl bg-black text-sm text-white/60">
            Não consegui carregar o tutorial.
            <button type="button" onClick={onRetry} className="rounded-lg bg-primary px-4 py-2 font-bold text-primary-foreground transition hover:brightness-110">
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
  );
}

type DeviceOption = { name: string; detail: string; now?: string };

const MIC_OPTIONS: DeviceOption[] = [
  { name: "Padrão do Windows", detail: "ATK N9 PRO dongle", now: "Agora: ATK N9 PRO dongle" },
  { name: "ATK N9 PRO dongle", detail: "Microphone" },
];

const OUTPUT_OPTIONS: DeviceOption[] = [
  { name: "Padrão do Windows", detail: "ATK N9 PRO dongle", now: "Agora: ATK N9 PRO dongle" },
  { name: "Realtek Digital Output", detail: "Realtek(R) Audio" },
  { name: "PHP FTV", detail: "NVIDIA High Definition Audio" },
  { name: "ATK N9 PRO dongle", detail: "Alto-falantes" },
];

function DeviceSelect({
  label,
  icon,
  options,
  value,
  onChange,
}: {
  label: string;
  icon: React.ReactNode;
  options: DeviceOption[];
  value: string;
  onChange: (name: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => o.name === value) ?? options[0];
  return (
    <div>
      <p className="mb-2 text-sm font-bold text-white/55">{label}</p>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={`flex w-full items-center gap-3 rounded-2xl border bg-black/50 px-3.5 py-3 text-left transition ${open ? "border-violet-400/70 shadow-[0_0_0_3px_rgb(167_139_250/0.14)]" : "border-white/10 hover:border-white/25"}`}
      >
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-violet-500/15 text-violet-300">{icon}</span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[15px] font-extrabold text-white">{selected.name}</span>
          <span className="block truncate text-[13px] font-semibold text-white/45">{selected.detail}</span>
        </span>
        {open ? <ChevronUp className="size-4 shrink-0 text-white/50" aria-hidden="true" /> : <ChevronDown className="size-4 shrink-0 text-white/50" aria-hidden="true" />}
      </button>
      {open && (
        <div className="mt-2 flex flex-col gap-1 rounded-2xl border border-white/10 bg-black/60 p-1.5">
          {options.map((option) => {
            const active = option.name === value;
            return (
              <button
                key={option.name}
                type="button"
                onClick={() => {
                  onChange(option.name);
                  setOpen(false);
                }}
                className={`flex items-center gap-3 rounded-xl px-2.5 py-2.5 text-left transition ${active ? "bg-violet-500/15" : "hover:bg-white/[0.06]"}`}
              >
                <span className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${active ? "bg-primary text-primary-foreground" : "bg-violet-500/15 text-violet-300"}`}>{icon}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-extrabold text-white">{option.name}</span>
                  <span className="block truncate text-[13px] font-semibold text-white/45">{option.now ?? option.detail}</span>
                </span>
                {active && <Check className="size-5 shrink-0 text-violet-300" strokeWidth={3} aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function Toggle({ value, onChange, label, disabled = false }: { value: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={value}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!value)}
      className={`relative h-7 w-12 shrink-0 rounded-full transition-colors duration-200 ${value ? "bg-primary" : "bg-white/15"} ${disabled ? "cursor-not-allowed opacity-50" : ""}`}
    >
      <span className={`absolute top-1 size-5 rounded-full bg-white shadow transition-all duration-200 ${value ? "left-6" : "left-1"}`} />
    </button>
  );
}

function RoomScreen({
  room,
  onExit,
  onUpdate,
  onTutorial,
}: {
  room: ActiveRoom;
  onExit: () => void;
  onUpdate: (room: ActiveRoom) => void;
  onTutorial: () => void;
}) {
  const identity = useProfileIdentity();
  const [micOn, setMicOn] = useState(false);
  const [panel, setPanel] = useState<"mic" | "settings" | null>(null);
  const [swapOpen, setSwapOpen] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [codeVisible, setCodeVisible] = useState(true);
  const [copied, setCopied] = useState(false);
  const [started, setStarted] = useState(false);
  const [micDevice, setMicDevice] = useState(MIC_OPTIONS[0].name);
  const [outputDevice, setOutputDevice] = useState(OUTPUT_OPTIONS[0].name);
  const [micStarting, setMicStarting] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const [speaking, setSpeaking] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [activeMicLabel, setActiveMicLabel] = useState<string | null>(null);
  // Captura local real do microfone. O stream entra no cliente WebRTC da
  // sala (voice-signaling) — mas só existe transmissão se houver servidor
  // de sinalização configurado (VITE_VYRON_SIGNALING_URL). Sem URL, nada
  // conecta e a tela diz isso, sem fingir que a voz chega nos outros.
  const localMicStreamRef = useRef<MediaStream | null>(null);
  const voiceRef = useRef<RoomVoiceClient | null>(null);
  const remoteAudioRef = useRef(new Map<string, HTMLAudioElement>());
  const [voiceStatus, setVoiceStatus] = useState<VoiceStatus>("unconfigured");
  const [voicePeers, setVoicePeers] = useState(0);
  const [voiceDetail, setVoiceDetail] = useState<string | null>(null);
  // Saída de som escolhida, já resolvida pro deviceId real ("" = padrão).
  // null = ainda não resolvida/sem suporte a setSinkId neste navegador.
  const outputSinkIdRef = useRef<string | null>(null);

  const applySink = (audio: HTMLAudioElement) => {
    const sinkId = outputSinkIdRef.current;
    if (sinkId === null) return;
    const withSink = audio as HTMLAudioElement & { setSinkId?: (id: string) => Promise<void> };
    if (withSink.setSinkId) void withSink.setSinkId(sinkId).catch(() => {});
  };

  // "Ouvir em" de verdade: casa o nome escolhido com o label do
  // enumerateDevices e aplica setSinkId nos áudios remotos da sala.
  const changeOutputDevice = async (name: string) => {
    setOutputDevice(name);
    if (name === OUTPUT_OPTIONS[0].name) {
      outputSinkIdRef.current = "";
    } else if (navigator.mediaDevices?.enumerateDevices) {
      try {
        const devices = await navigator.mediaDevices.enumerateDevices();
        const wanted = name.toLowerCase();
        const match = devices.find(
          (d) => d.kind === "audiooutput" && d.label.toLowerCase().includes(wanted),
        );
        // Sem label (permissão ainda não dada) mantém a saída atual; ao
        // ligar o mic, changeOutputDevice é reaplicado com os labels abertos.
        if (match) outputSinkIdRef.current = match.deviceId;
      } catch {
        // Mantém a saída atual.
      }
    }
    for (const audio of remoteAudioRef.current.values()) applySink(audio);
  };

  useEffect(() => {
    const remoteAudios = remoteAudioRef.current;
    const config = readVoiceConfig();
    if (!config.signalingUrl) {
      setVoiceStatus("unconfigured");
      return;
    }
    const client = new RoomVoiceClient({
      config,
      room: room.code,
      peerId: `${currentUser.name}#${currentUser.tag}-${Math.random().toString(36).slice(2, 8)}`,
      name: `${identity.name}#${identity.tag}`,
      onStatus: (status, peerCount, detail) => {
        setVoiceStatus(status);
        setVoicePeers(peerCount);
        setVoiceDetail(detail ?? null);
      },
      onRemoteStream: (peerId, stream) => {
        const existing = remoteAudios.get(peerId);
        if (!stream) {
          existing?.pause();
          existing?.remove();
          remoteAudios.delete(peerId);
          return;
        }
        const audio = existing ?? document.createElement("audio");
        audio.autoplay = true;
        audio.srcObject = stream;
        applySink(audio);
        if (!existing) {
          audio.style.display = "none";
          document.body.appendChild(audio);
          remoteAudios.set(peerId, audio);
        }
        void audio.play().catch(() => {});
      },
    });
    voiceRef.current = client;
    if (localMicStreamRef.current) client.setLocalStream(localMicStreamRef.current);
    client.connect();
    return () => {
      client.close();
      if (voiceRef.current === client) voiceRef.current = null;
      for (const audio of remoteAudios.values()) {
        audio.pause();
        audio.remove();
      }
      remoteAudios.clear();
    };
    // identity entra nas deps: trocar nome/tag com a sala aberta reconecta
    // a voz já com o nome novo, em vez de anunciar o antigo.
  }, [room.code, identity.name, identity.tag]);
  const micAudioCtxRef = useRef<AudioContext | null>(null);
  const micSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const micRafRef = useRef<number | null>(null);
  const speakingRef = useRef(false);
  const micGenerationRef = useRef(0);

  const stopMic = () => {
    voiceRef.current?.setLocalStream(null);
    micGenerationRef.current += 1;
    if (micRafRef.current !== null) cancelAnimationFrame(micRafRef.current);
    micRafRef.current = null;
    micSourceRef.current?.disconnect();
    micSourceRef.current = null;
    localMicStreamRef.current?.getTracks().forEach((track) => track.stop());
    localMicStreamRef.current = null;
    if (micAudioCtxRef.current) void micAudioCtxRef.current.close().catch(() => {});
    micAudioCtxRef.current = null;
    speakingRef.current = false;
    setSpeaking(false);
    setMicLevel(0);
    setMicOn(false);
    setMicStarting(false);
    setActiveMicLabel(null);
  };

  // Encerra a captura ao sair da tela da sala (desmontar o componente).
  useEffect(() => {
    return () => {
      voiceRef.current?.setLocalStream(null);
      micGenerationRef.current += 1;
      if (micRafRef.current !== null) cancelAnimationFrame(micRafRef.current);
      micSourceRef.current?.disconnect();
      localMicStreamRef.current?.getTracks().forEach((track) => track.stop());
      if (micAudioCtxRef.current) void micAudioCtxRef.current.close().catch(() => {});
    };
  }, []);

  const startMic = async (deviceName: string) => {
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setMicError("Este navegador não libera o microfone aqui. Abra o Vyron no app ou num navegador com permissão de microfone.");
      return;
    }
    const generation = ++micGenerationRef.current;
    voiceRef.current?.setLocalStream(null);
    // Troca de dispositivo com o mic ligado: encerra a captura anterior.
    if (micRafRef.current !== null) cancelAnimationFrame(micRafRef.current);
    micRafRef.current = null;
    micSourceRef.current?.disconnect();
    micSourceRef.current = null;
    localMicStreamRef.current?.getTracks().forEach((track) => track.stop());
    localMicStreamRef.current = null;
    if (micAudioCtxRef.current) void micAudioCtxRef.current.close().catch(() => {});
    micAudioCtxRef.current = null;
    speakingRef.current = false;
    setSpeaking(false);
    setMicLevel(0);
    setMicError(null);
    setMicStarting(true);

    const baseAudio: MediaTrackConstraints = {
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
    };
    // "Padrão do Windows" = dispositivo padrão do sistema (hoje o ATK N9 PRO).
    // Um dispositivo nomeado casa pelo label do enumerateDevices.
    const wanted = deviceName === MIC_OPTIONS[0].name ? null : deviceName.toLowerCase();
    const findDeviceId = async (): Promise<string | null> => {
      if (!wanted || !navigator.mediaDevices.enumerateDevices) return null;
      try {
        const devices = await navigator.mediaDevices.enumerateDevices();
        const inputs = devices.filter((d) => d.kind === "audioinput" && d.label);
        const match =
          inputs.find((d) => d.label.toLowerCase().includes(wanted)) ??
          inputs.find((d) => wanted.includes("atk") && d.label.toLowerCase().includes("atk n9 pro"));
        return match?.deviceId ?? null;
      } catch {
        return null;
      }
    };

    try {
      let deviceId = await findDeviceId();
      let stream: MediaStream;
      if (deviceId) {
        try {
          stream = await navigator.mediaDevices.getUserMedia({ audio: { ...baseAudio, deviceId: { exact: deviceId } } });
        } catch {
          stream = await navigator.mediaDevices.getUserMedia({ audio: baseAudio });
        }
      } else {
        // Antes da permissão os labels vêm vazios: captura primeiro pra
        // destravar os nomes, depois troca pro dispositivo escolhido.
        stream = await navigator.mediaDevices.getUserMedia({ audio: baseAudio });
        deviceId = await findDeviceId();
        const currentId = stream.getAudioTracks()[0]?.getSettings().deviceId;
        if (deviceId && deviceId !== currentId) {
          try {
            const picked = await navigator.mediaDevices.getUserMedia({ audio: { ...baseAudio, deviceId: { exact: deviceId } } });
            stream.getTracks().forEach((track) => track.stop());
            stream = picked;
          } catch {
            // Mantém a captura padrão se o dispositivo escolhido falhar.
          }
        }
      }
      if (generation !== micGenerationRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      localMicStreamRef.current = stream;
      voiceRef.current?.setLocalStream(stream);
      const track = stream.getAudioTracks()[0];
      setActiveMicLabel(track?.label || null);
      track?.addEventListener("ended", () => {
        if (localMicStreamRef.current === stream) {
          stopMic();
          setMicError("O microfone foi desconectado. Confira o headset e ligue de novo.");
        }
      });

      // Medidor de nível é acessório: se o AudioContext falhar, o mic
      // continua ligado (sem medidor) em vez de cair no catch com a
      // captura viva e a tela dizendo que está desligado.
      try {
        const AudioCtx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) {
          const ctx = new AudioCtx();
          await ctx.resume().catch(() => {});
          // Desligou/trocou o mic enquanto o contexto abria: não religa
          // por cima (setMicOn abaixo) nem vaza o AudioContext.
          if (generation !== micGenerationRef.current) {
            void ctx.close().catch(() => {});
            return;
          }
          const source = ctx.createMediaStreamSource(stream);
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 1024;
          analyser.smoothingTimeConstant = 0.55;
          source.connect(analyser);
          micAudioCtxRef.current = ctx;
          micSourceRef.current = source;
          const samples = new Float32Array(analyser.fftSize);
          let lastAboveAt = 0;
          let lastLevelShown = 0;
          const tick = () => {
            if (generation !== micGenerationRef.current) return;
            analyser.getFloatTimeDomainData(samples);
            let sum = 0;
            for (let i = 0; i < samples.length; i++) sum += samples[i] * samples[i];
            const rms = Math.sqrt(sum / samples.length);
            const now = performance.now();
            if (rms > 0.02) lastAboveAt = now;
            const isSpeaking = rms > 0.012 && now - lastAboveAt < 280;
            if (isSpeaking !== speakingRef.current) {
              speakingRef.current = isSpeaking;
              setSpeaking(isSpeaking);
            }
            const shown = Math.min(1, rms * 6);
            if (Math.abs(shown - lastLevelShown) > 0.04) {
              lastLevelShown = shown;
              setMicLevel(shown);
            }
            micRafRef.current = requestAnimationFrame(tick);
          };
          micRafRef.current = requestAnimationFrame(tick);
        }
      } catch {
        // Sem medidor de nível; a captura segue valendo.
      }
      if (generation !== micGenerationRef.current) return;
      setMicOn(true);
      // Permissão dada destrava os labels: reaplica a saída escolhida.
      if (outputDevice !== OUTPUT_OPTIONS[0].name) void changeOutputDevice(outputDevice);
    } catch (error) {
      if (generation !== micGenerationRef.current) return;
      const name = error instanceof DOMException ? error.name : "";
      setMicOn(false);
      setSpeaking(false);
      speakingRef.current = false;
      if (name === "NotAllowedError" || name === "SecurityError") {
        setMicError("Permissão do microfone negada. Libere o microfone nas permissões do navegador/app e ligue de novo.");
      } else if (name === "NotFoundError" || name === "OverconstrainedError") {
        setMicError("Não encontrei esse microfone. Confira se o headset está conectado e tente de novo.");
      } else if (name === "NotReadableError" || name === "AbortError") {
        setMicError("O microfone está ocupado por outro app. Feche quem está usando e tente de novo.");
      } else {
        setMicError("Não consegui ligar o microfone. Tente de novo.");
      }
    } finally {
      if (generation === micGenerationRef.current) setMicStarting(false);
    }
  };

  const toggleMic = () => {
    if (micOn || micStarting) {
      stopMic();
      setMicError(null);
    } else {
      void startMic(micDevice);
    }
  };

  const changeMicDevice = (name: string) => {
    setMicDevice(name);
    if (micOn || micStarting) void startMic(name);
  };
  const [messages, setMessages] = useState<{ id: number; text: string; system?: boolean }[]>([]);
  // IDs por contador: Date.now() colide em mensagens no mesmo milissegundo
  // (chave duplicada no React) — ex.: sistema + usuário juntos.
  const messageIdRef = useRef(0);
  const nextMessageId = () => ++messageIdRef.current;
  const chatScrollRef = useRef<HTMLDivElement | null>(null);
  // Mensagem nova rola o chat até o fim (senão ela nasce fora da vista).
  useEffect(() => {
    const box = chatScrollRef.current;
    if (box) box.scrollTop = box.scrollHeight;
  }, [messages]);
  // Simulação (sem servidor ainda): ao convidar, o amigo fica "Chamando…"
  // no lugar vazio e entra sozinho depois de 3 segundos, com som e aviso
  // no chat. Quando houver contas/servidor, trocar por convite de verdade.
  const [invitedGuests, setInvitedGuests] = useState<{ profile: FriendProfile; status: "calling" | "joined" }[]>([]);
  // Espelho síncrono dos convidados: clique duplo no mesmo render não
  // agenda dois timers (nem dois "entrou" no chat) pro mesmo amigo.
  const invitedIdsRef = useRef(new Set<string>());
  const inviteTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => inviteTimersRef.current.forEach(clearTimeout), []);

  const playJoinSound = () => {
    try {
      const ctx = new AudioContext();
      [659.25, 880].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t = ctx.currentTime + i * 0.12;
        osc.type = "sine";
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.09, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
        osc.connect(gain).connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.32);
      });
      window.setTimeout(() => void ctx.close().catch(() => {}), 700);
    } catch {
      // Sem áudio: o aviso no chat continua.
    }
  };

  const inviteFriend = (profile: FriendProfile) => {
    setInviteOpen(false);
    if (invitedIdsRef.current.has(profile.id)) return;
    // Lotação: dono+você (ou só você) + convidados não passa do ajuste.
    const occupied = (room.role === "guest" ? 2 : 1) + invitedIdsRef.current.size;
    if (occupied >= room.settings.players) return;
    invitedIdsRef.current.add(profile.id);
    setInvitedGuests((list) => [...list, { profile, status: "calling" as const }]);
    const timer = setTimeout(() => {
      setInvitedGuests((list) =>
        list.map((g) => (g.profile.id === profile.id ? { ...g, status: "joined" as const } : g)),
      );
      playJoinSound();
      setMessages((list) => [...list, { id: nextMessageId(), text: `${profile.name} entrou`, system: true }]);
    }, 3000);
    inviteTimersRef.current.push(timer);
  };
  const [draft, setDraft] = useState("");
  const settings = room.settings;
  const isGuest = room.role === "guest";
  const host = room.host ?? { name: identity.name, tag: identity.tag };

  const patch = (partial: Partial<RoomSettings>) => {
    // Não reduz a lotação pra baixo de quem já está na sala (senão os
    // lugares passam do máximo e aparece P5 numa sala de 2).
    if (partial.players !== undefined) {
      const occupied = (isGuest ? 2 : 1) + invitedGuests.length;
      partial = { ...partial, players: Math.max(partial.players, occupied) };
    }
    onUpdate({ ...room, settings: { ...settings, ...partial } });
  };

  const copiedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (copiedTimerRef.current) clearTimeout(copiedTimerRef.current);
    },
    [],
  );

  const copyCode = async () => {
    // Só mostra "Copiado" se copiou mesmo.
    if (!(await copyText(room.code))) return;
    setCopied(true);
    if (copiedTimerRef.current) clearTimeout(copiedTimerRef.current);
    copiedTimerRef.current = setTimeout(() => setCopied(false), 1600);
  };

  const testSound = async () => {
    try {
      const ctx = new AudioContext();
      // Toca na saída escolhida em "Ouvir em", quando o navegador deixa.
      const sinkId = outputSinkIdRef.current;
      const withSink = ctx as AudioContext & { setSinkId?: (id: string) => Promise<void> };
      if (sinkId !== null && withSink.setSinkId) await withSink.setSinkId(sinkId).catch(() => {});
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = 660;
      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
      osc.connect(gain).connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.35);
      osc.onended = () => void ctx.close();
    } catch {
      // Audio unavailable in this browser.
    }
  };

  const sendMessage = () => {
    const text = draft.trim();
    if (!text) return;
    setMessages((list) => [...list, { id: nextMessageId(), text }]);
    setDraft("");
  };

  return (
    <div className="relative flex h-dvh overflow-hidden">
      <Image
        src={room.game.cover}
        alt=""
        aria-hidden="true"
        width={960}
        height={540}
        className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-45 blur-3xl"
      />
      <div className="pointer-events-none absolute inset-0 bg-black/65" aria-hidden="true" />
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_65%_60%_at_42%_38%,_color-mix(in_oklch,var(--color-primary)_30%,transparent)_0%,_color-mix(in_oklch,var(--color-primary)_12%,transparent)_48%,_transparent_82%)]"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-0 bg-[repeating-linear-gradient(135deg,_color-mix(in_oklch,var(--color-foreground)_4%,transparent)_0px,_color-mix(in_oklch,var(--color-foreground)_4%,transparent)_1px,_transparent_1px,_transparent_14px)] [mask-image:linear-gradient(to_bottom,black_0%,black_60%,transparent_95%)]"
        aria-hidden="true"
      />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-background to-transparent" aria-hidden="true" />

      <button
        type="button"
        onClick={onTutorial}
        className="absolute left-8 top-6 z-20 flex cursor-pointer items-center gap-2 rounded-full border border-border bg-background/60 py-1.5 pr-4 pl-1.5 text-sm font-bold backdrop-blur transition hover:bg-background/80"
      >
        <span className="flex size-7 items-center justify-center rounded-full bg-primary">
          <Play className="size-3 fill-current" aria-hidden="true" />
        </span>
        Tutorial <span className="text-xs font-medium text-muted-foreground">1 min</span>
      </button>

      <main className="relative z-10 flex min-w-0 flex-1 flex-col items-center px-6 pt-20 pb-5">
        <div className="flex min-h-0 w-full flex-1 flex-col items-center justify-center">
        <div className="flex max-w-full flex-wrap items-center justify-center gap-x-5 gap-y-2">
          <h1 className="min-w-0 truncate text-3xl font-black tracking-[-0.03em] text-white">{room.name}</h1>
          <div className="flex shrink-0 items-center gap-1.5 rounded-2xl border border-white/[0.07] bg-black/55 p-1.5 backdrop-blur" aria-label="Código da sala">
            {room.code.split("").map((letter, i) => (
              <span key={i} className="flex size-9 items-center justify-center rounded-lg bg-white/[0.08] text-base font-black text-white">
                {codeVisible ? letter : "•"}
              </span>
            ))}
            <button
              type="button"
              aria-label={codeVisible ? "Ocultar código" : "Mostrar código"}
              onClick={() => setCodeVisible((v) => !v)}
              className="ml-0.5 flex size-9 items-center justify-center rounded-lg text-white/55 transition hover:bg-white/[0.08] hover:text-white"
            >
              {codeVisible ? <Eye className="size-4" aria-hidden="true" /> : <EyeOff className="size-4" aria-hidden="true" />}
            </button>
            <button type="button" onClick={copyCode} className="flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-sm font-extrabold text-white/70 transition hover:bg-white/[0.08] hover:text-white">
              {copied ? <Check className="size-4 text-emerald-300" strokeWidth={3} aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
              {copied ? "Copiado" : "Copiar"}
            </button>
          </div>
        </div>

        <div className="mt-5 flex w-full max-w-[560px] items-center gap-5 rounded-[22px] border border-white/[0.07] bg-black/55 p-4 shadow-[0_24px_60px_-24px_rgb(0_0_0/0.9)] backdrop-blur">
          <Image src={room.game.cover} alt={`Capa de ${room.game.title}`} width={80} height={102} className="h-[102px] w-[80px] shrink-0 rounded-xl object-cover" />
          <div className="min-w-0">
            <p className="text-[11px] font-black uppercase tracking-[0.14em] text-white/40">Jogo da sala</p>
            <p className="mt-1.5 truncate text-[22px] font-black leading-tight tracking-[-0.02em] text-white">{room.game.title}</p>
            <div className="mt-3.5 flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => setStarted(true)}
                className="flex h-11 items-center gap-2 rounded-xl bg-primary px-6 text-base font-extrabold text-primary-foreground shadow-[0_12px_36px_-10px_var(--color-primary)] transition hover:brightness-110 active:scale-[0.98]"
              >
                <Play className="size-4 fill-current" aria-hidden="true" /> {started ? "Jogando" : "Jogar"}
              </button>
              <button
                type="button"
                disabled={room.role === "guest"}
                title={room.role === "guest" ? "Só o dono da sala troca o jogo" : undefined}
                onClick={() => setSwapOpen(true)}
                className="flex h-11 items-center gap-2 rounded-xl bg-white/[0.09] px-5 text-base font-extrabold text-white transition hover:bg-white/[0.15] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-white/[0.09]"
              >
                <ArrowLeftRight className="size-4" aria-hidden="true" /> Trocar
              </button>
            </div>
          </div>
        </div>

        <div className="mt-7 flex flex-wrap items-start justify-center gap-8 sm:gap-12">
          {room.role === "guest" && (
            <div className="flex w-[130px] flex-col items-center">
              <div className="relative">
                <div className="flex size-[96px] items-center justify-center rounded-full bg-gradient-to-br from-[#2b4a9a] to-[#141b3d] text-5xl font-black text-white ring-[3px] ring-p1 ring-offset-[3px] ring-offset-background shadow-[0_0_28px_-4px_var(--color-p1)]">
                  {host.name.charAt(0).toUpperCase()}
                </div>
                <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-p1 px-2 py-0.5 text-[10px] font-bold text-background">P1</span>
              </div>
              <p className="mt-5 text-base font-bold text-white">
                {host.name}
                <span className="font-medium text-white/45">#{host.tag}</span>
              </p>
              <p className="mt-1.5 text-sm text-white/50">Dono da sala</p>
            </div>
          )}
          <div className="flex w-[130px] flex-col items-center">
            <div className="relative">
              {speaking && (
                <span className="absolute inset-0 animate-pulse rounded-full ring-4 ring-emerald-300/40" aria-hidden="true" />
              )}
              <div className={`relative flex size-[96px] items-center justify-center overflow-hidden rounded-full text-5xl font-black text-white ring-[3px] ring-offset-[3px] ring-offset-background transition-shadow duration-150 ${speaking ? "ring-emerald-300 shadow-[0_0_0_6px_rgb(52_211_153/0.28),0_0_52px_-2px_rgb(52_211_153/0.95)]" : room.role === "guest" ? "ring-violet-400 shadow-[0_0_28px_-4px_rgb(167_139_250)]" : "ring-p1 shadow-[0_0_28px_-4px_var(--color-p1)]"} ${room.role === "guest" ? "bg-gradient-to-br from-violet-500 to-indigo-900" : "bg-gradient-to-br from-[#2b4a9a] to-[#141b3d]"}`}>
                <IdentityAvatar identity={identity} className="size-full" />
              </div>
              <ComfortBadge size="md" position="bottom-left" className="bottom-1 left-1" />
              <span className={`absolute -bottom-2 left-1/2 -translate-x-1/2 rounded-full px-2 py-0.5 text-[10px] font-bold ${room.role === "guest" ? "bg-violet-400 text-black" : "bg-p1 text-background"}`}>{room.role === "guest" ? "P2" : "P1"}</span>
              <span className={`absolute bottom-1 right-0 z-10 flex size-8 items-center justify-center rounded-full ring-2 ring-background transition-all duration-150 ${speaking ? "scale-125 bg-emerald-300 text-black shadow-[0_0_22px_rgb(52_211_153/0.95)]" : micOn ? "bg-emerald-400 text-black" : "bg-[#1c1c22] text-white/70"}`}>
                {micOn ? <Mic className="size-4" aria-hidden="true" /> : <MicOff className="size-4" aria-hidden="true" />}
              </span>
            </div>
            {room.role === "guest" ? (
              <p className="mt-5 text-base font-bold text-white">Você</p>
            ) : (
              <>
                <p className="mt-5 text-base font-bold text-white">
                  {identity.name}
                  <span className="font-medium text-white/45">#{identity.tag}</span>
                </p>
                <p className="mt-1.5 text-sm font-semibold text-white/50">Você</p>
              </>
            )}
          </div>

          {invitedGuests.map((guest, i) => {
            const playerNumber = (room.role === "guest" ? 2 : 1) + i + 1;
            return (
              <div key={guest.profile.id} className="flex w-[130px] flex-col items-center">
                <div className="relative">
                  <div className={`flex size-[96px] items-center justify-center rounded-full text-4xl font-black text-white ring-[3px] ring-offset-[3px] ring-offset-background ${playerNumber === 3 ? "bg-gradient-to-br from-emerald-500 to-teal-900" : playerNumber === 4 ? "bg-gradient-to-br from-amber-500 to-orange-900" : "bg-gradient-to-br from-violet-500 to-indigo-900"} ${guest.status === "calling" ? "animate-pulse opacity-70 ring-white/30" : playerNumber === 3 ? "ring-emerald-400 shadow-[0_0_28px_-4px_rgb(52_211_153)]" : playerNumber === 4 ? "ring-amber-400 shadow-[0_0_28px_-4px_rgb(251_191_36)]" : "ring-violet-400 shadow-[0_0_28px_-4px_rgb(167_139_250)]"}`}>
                    {guest.profile.name.charAt(0).toUpperCase()}
                  </div>
                  <span className={`absolute -bottom-2 left-1/2 -translate-x-1/2 rounded-full px-2 py-0.5 text-[10px] font-bold text-black ${playerNumber === 3 ? "bg-emerald-400" : playerNumber === 4 ? "bg-amber-400" : "bg-violet-400"}`}>P{playerNumber}</span>
                </div>
                <p className="mt-4 max-w-full truncate text-base font-bold text-white">
                  {guest.profile.name}
                  <span className="font-medium text-white/45">#{guest.profile.tag}</span>
                </p>
                <p className="mt-1 text-sm font-semibold text-white/50">{guest.status === "calling" ? "Chamando…" : "Na sala"}</p>
              </div>
            );
          })}

          {Array.from({ length: Math.max(0, settings.players - (room.role === "guest" ? 2 : 1) - invitedGuests.length) }).map((_, i) => {
            const playerNumber = (room.role === "guest" ? 2 : 1) + invitedGuests.length + i + 1;
            const slot =
              playerNumber === 3
                ? { ring: "border-emerald-400/50 text-emerald-300 group-hover:border-emerald-300", badge: "bg-emerald-400" }
                : playerNumber === 4
                  ? { ring: "border-amber-400/50 text-amber-300 group-hover:border-amber-300", badge: "bg-amber-400" }
                  : { ring: "border-violet-400/50 text-violet-300 group-hover:border-violet-300", badge: "bg-violet-400" };
            return (
              <button key={i} type="button" onClick={() => setInviteOpen(true)} className="group flex w-[130px] flex-col items-center" aria-label={`Convidar amigo para o lugar P${playerNumber}`}>
                <span className="relative">
                  <span className={`flex size-[96px] items-center justify-center rounded-full border-2 bg-black/35 backdrop-blur transition group-hover:bg-black/55 ${slot.ring}`}>
                    <Plus className="size-6" aria-hidden="true" />
                  </span>
                  <span className={`absolute -bottom-2 left-1/2 -translate-x-1/2 rounded-full px-2 py-0.5 text-[10px] font-bold text-background ${slot.badge}`}>P{playerNumber}</span>
                </span>
                <span className="mt-5 text-sm font-semibold text-white/50 transition group-hover:text-white/80">Convidar</span>
              </button>
            );
          })}
        </div>

        <p className="mt-5 flex items-center gap-2.5 text-[15px] font-semibold text-white/55">
          <span className={`size-2 rounded-full ${started ? "bg-emerald-400" : "bg-white/40"}`} aria-hidden="true" />
          {started ? "Jogo aberto — boa partida!" : "Abra um jogo pra começar"}
        </p>

        </div>

        {micError && (
          <p role="alert" className="absolute bottom-32 left-1/2 z-30 w-[min(560px,92%)] -translate-x-1/2 rounded-2xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-center text-sm font-bold leading-snug text-red-200">
            {micError}
          </p>
        )}

        <div className="relative mt-auto flex items-end gap-10 pt-4">
          {panel === "settings" && (
            <div className="absolute bottom-[calc(100%+18px)] left-1/2 z-30 w-[min(560px,92vw)] -translate-x-[72%] rounded-[22px] border border-white/10 bg-[#0b0b0f]/95 p-5 shadow-[0_36px_90px_-24px_rgb(0_0_0/0.95)] backdrop-blur">
              {isGuest && (
                <p className="mb-4 rounded-xl bg-white/[0.06] px-3.5 py-2.5 text-[13px] font-bold text-white/60">
                  Você está de convidado — só {host.name}, o dono da sala, muda os ajustes.
                </p>
              )}
              <div className="flex items-center justify-between gap-4 border-b border-white/[0.07] pb-4">
                <div>
                  <p className="text-[17px] font-black text-white">Quem entra</p>
                  <p className="mt-0.5 text-sm font-semibold text-white/45">{settings.access === "code" ? "Na lista, mas só entra com o código." : "Qualquer um entra pela lista de salas."}</p>
                </div>
                <div className="w-[248px] shrink-0">
                  <Segmented
                    disabled={isGuest}
                    ariaLabel="Quem entra"
                    value={settings.access}
                    onChange={(access) => patch({ access })}
                    options={[
                      { value: "code", label: (<><KeyRound className="size-4 shrink-0" aria-hidden="true" /> Com código</>) },
                      { value: "public", label: (<><Globe className="size-4 shrink-0" aria-hidden="true" /> Pública</>) },
                    ]}
                  />
                </div>
              </div>
              <div className="flex items-center justify-between gap-4 border-b border-white/[0.07] py-4">
                <div>
                  <p className="text-[17px] font-black text-white">Jogadores</p>
                  <p className="mt-0.5 text-sm font-semibold text-white/45">Contando com você.</p>
                </div>
                <div className="w-[196px] shrink-0">
                  <Segmented disabled={isGuest} ariaLabel="Jogadores" value={settings.players} onChange={(players) => patch({ players })} options={[2, 3, 4].map((n) => ({ value: n, label: n }))} />
                </div>
              </div>
              <div className="flex items-center justify-between gap-4 border-b border-white/[0.07] py-4">
                <div>
                  <p className="text-[17px] font-black text-white">Trancar a sala</p>
                  <p className="mt-0.5 text-sm font-semibold text-white/45">Ninguém novo entra.</p>
                </div>
                <Toggle disabled={isGuest} label="Trancar a sala" value={settings.locked} onChange={(locked) => patch({ locked })} />
              </div>
              <div className="flex items-center justify-between gap-4 border-b border-white/[0.07] py-4">
                <div>
                  <p className="text-[17px] font-black text-white">Imagem</p>
                  <p className="mt-0.5 max-w-[250px] text-sm font-semibold text-white/45">{IMAGE_NOTES[settings.image]}</p>
                </div>
                <div className="w-[220px] shrink-0">
                  <Segmented disabled={isGuest} ariaLabel="Imagem" value={settings.image} onChange={(image) => patch({ image })} options={["720p", "1080p", "4K"].map((v) => ({ value: v, label: v }))} />
                </div>
              </div>
              <div className="flex items-center justify-between gap-4 border-b border-white/[0.07] py-4">
                <div>
                  <p className="text-[17px] font-black text-white">Quadros</p>
                  <p className="mt-0.5 text-sm font-semibold text-white/45">{FPS_NOTES[settings.fps]}</p>
                </div>
                <div className="w-[196px] shrink-0">
                  <Segmented disabled={isGuest} ariaLabel="Quadros por segundo" value={settings.fps} onChange={(fps) => patch({ fps })} options={[15, 30, 60].map((n) => ({ value: n, label: n }))} />
                </div>
              </div>
              <div className="flex items-center justify-between gap-4 pt-4">
                <div>
                  <p className="text-[17px] font-black text-white">Mostrar a tela inteira</p>
                  <p className="mt-0.5 text-sm font-semibold text-white/45">Pra jogo aberto fora do launcher.</p>
                </div>
                <Toggle disabled={isGuest} label="Mostrar a tela inteira" value={settings.fullscreen} onChange={(fullscreen) => patch({ fullscreen })} />
              </div>
            </div>
          )}

          {panel === "mic" && (
            <div className="absolute bottom-[calc(100%+18px)] left-1/2 z-30 flex w-[min(420px,92vw)] -translate-x-1/2 flex-col gap-5 rounded-[22px] border border-white/10 bg-[#0b0b0f]/95 p-5 shadow-[0_36px_90px_-24px_rgb(0_0_0/0.95)] backdrop-blur">
              <DeviceSelect label="Microfone" icon={<Mic className="size-5" aria-hidden="true" />} options={MIC_OPTIONS} value={micDevice} onChange={changeMicDevice} />
              {micOn && (
                <div>
                  <div className="flex items-center justify-between gap-3 text-[13px] font-bold">
                    <span className="text-white/55">Ouvindo seu microfone</span>
                    {activeMicLabel && <span className="min-w-0 truncate text-white/40">{activeMicLabel}</span>}
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/[0.08]" aria-hidden="true">
                    <div className={`h-full rounded-full transition-[width] duration-100 ${speaking ? "bg-emerald-300" : "bg-emerald-500/70"}`} style={{ width: `${Math.round(micLevel * 100)}%` }} />
                  </div>
                </div>
              )}
              <p className="text-[12px] font-semibold leading-snug text-white/40">
                {voiceStatus === "unconfigured" &&
                  "Seu microfone já é capturado aqui. A transmissão pra sala entra quando o servidor de voz (WebRTC) estiver ligado."}
                {voiceStatus === "connecting" && (voiceDetail ?? "Conectando no servidor de voz…")}
                {voiceStatus === "connected" &&
                  (voicePeers > 0
                    ? `Voz da sala conectada · ${voicePeers} ${voicePeers === 1 ? "pessoa" : "pessoas"} na chamada.`
                    : "Voz da sala conectada · esperando alguém entrar.")}
                {voiceStatus === "error" && (voiceDetail ?? "Não consegui conectar no servidor de voz.")}
                {voiceStatus === "closed" && "Voz da sala desligada."}
              </p>
              <DeviceSelect label="Ouvir em" icon={<Speaker className="size-5" aria-hidden="true" />} options={OUTPUT_OPTIONS} value={outputDevice} onChange={(name) => void changeOutputDevice(name)} />
              <button type="button" onClick={testSound} className="flex h-11 items-center justify-center gap-2 rounded-xl bg-white/[0.07] text-sm font-extrabold text-white/75 transition hover:bg-white/[0.12] hover:text-white active:scale-[0.99]">
                <Volume2 className="size-4" aria-hidden="true" /> Tocar um som de teste
              </button>
            </div>
          )}

          <div className="flex flex-col items-center gap-2.5">
            <button
              type="button"
              aria-expanded={panel === "settings"}
              onClick={() => setPanel(panel === "settings" ? null : "settings")}
              className={`flex size-14 items-center justify-center rounded-full transition active:scale-95 ${panel === "settings" ? "bg-primary text-primary-foreground shadow-[0_12px_36px_-10px_var(--color-primary)]" : "bg-black/60 text-white backdrop-blur hover:bg-black/80"}`}
            >
              <SlidersHorizontal className="size-6" aria-hidden="true" />
            </button>
            <span className={`text-sm font-bold ${panel === "settings" ? "text-violet-300" : "text-white/60"}`}>Ajustes</span>
          </div>

          <div className="flex flex-col items-center gap-2.5">
            <div className="relative">
              <button
                type="button"
                aria-pressed={micOn}
                aria-label={micOn ? "Desligar microfone" : "Ligar microfone"}
                onClick={toggleMic}
                className={`flex size-[72px] items-center justify-center rounded-full transition active:scale-95 ${speaking ? "bg-emerald-300 text-black shadow-[0_0_0_6px_rgb(52_211_153/0.28),0_16px_52px_-8px_rgb(52_211_153/1)]" : micOn ? "bg-emerald-400 text-black shadow-[0_16px_44px_-12px_rgb(52_211_153/0.8)]" : "bg-black/70 text-white backdrop-blur hover:bg-black/85"}`}
              >
                {micStarting ? <LoaderCircle className="size-8 animate-spin" aria-hidden="true" /> : micOn ? <Mic className="size-8" aria-hidden="true" /> : <MicOff className="size-8" aria-hidden="true" />}
              </button>
              <button
                type="button"
                aria-label="Escolher microfone e saída de som"
                aria-expanded={panel === "mic"}
                onClick={() => setPanel(panel === "mic" ? null : "mic")}
                className={`absolute -bottom-1 -right-2 flex size-8 items-center justify-center rounded-full ring-2 ring-background transition active:scale-95 ${panel === "mic" ? "bg-primary text-primary-foreground" : "bg-[#1c1c22] text-white"}`}
              >
                <ChevronUp className={`size-4 transition-transform duration-200 ${panel === "mic" ? "rotate-180" : ""}`} strokeWidth={3} aria-hidden="true" />
              </button>
            </div>
            <span className={`text-sm font-bold ${micOn || micStarting ? "text-emerald-300" : "text-white/60"}`}>{micStarting ? "Ligando…" : micOn ? "Microfone ligado" : "Microfone"}</span>
          </div>

          <div className="flex flex-col items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                stopMic();
                onExit();
              }}
              aria-label="Encerrar sala"
              className="flex size-14 items-center justify-center rounded-full bg-black/60 text-red-400 backdrop-blur transition hover:bg-red-500/20 active:scale-95"
            >
              <Power className="size-6" aria-hidden="true" />
            </button>
            <span className="text-sm font-bold text-white/60">{room.role === "guest" ? "Sair" : "Encerrar"}</span>
          </div>
        </div>
      </main>

      <aside className="relative z-10 m-4 ml-0 hidden w-[350px] shrink-0 flex-col rounded-[22px] border border-white/[0.07] bg-black/55 backdrop-blur lg:flex">
        <h2 className="px-5 pt-5 text-lg font-black text-white">Chat</h2>
        <div ref={chatScrollRef} className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-5 py-4">
          {messages.length === 0 ? (
            <p className="m-auto text-sm font-semibold text-white/40">Diga oi pra sala.</p>
          ) : (
            messages.map((message) =>
              message.system ? (
                <p key={message.id} className="py-1 text-center text-[13px] font-bold text-white/50">
                  {message.text}
                </p>
              ) : (
              <div key={message.id} className="flex items-start gap-2.5">
                <IdentityAvatar identity={identity} className="size-8 bg-gradient-to-br from-[#2b4a9a] to-[#141b3d] text-xs font-black text-white" />
                <div className="min-w-0">
                  <p className="text-[13px] font-extrabold text-white">
                    {identity.name}
                    <span className="font-medium text-white/40">#{identity.tag}</span>
                  </p>
                  <p className="break-words text-sm font-medium leading-snug text-white/75">{message.text}</p>
                </div>
              </div>
              ),
            )
          )}
        </div>
        <form
          className="flex items-center gap-2 px-4 pb-3"
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
        >
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Mensagem"
            aria-label="Mensagem do chat"
            maxLength={500}
            className="h-11 min-w-0 flex-1 rounded-xl border border-white/[0.07] bg-white/[0.06] px-4 text-sm font-semibold text-white outline-none transition placeholder:text-white/40 focus:border-violet-400/60"
          />
          <button type="submit" aria-label="Enviar mensagem" className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-white/[0.07] text-white/70 transition hover:bg-primary hover:text-primary-foreground active:scale-95">
            <Send className="size-4" aria-hidden="true" />
          </button>
        </form>
        <p className="flex items-center justify-center gap-1.5 px-4 pb-4 text-center text-[11px] font-semibold text-white/35">
          <ShieldCheck className="size-3.5 shrink-0" aria-hidden="true" />
          O chat fica gravado e a equipe do Vyron pode ler.
        </p>
      </aside>

      {inviteOpen && (
        <InviteModal
          code={room.code}
          invitedIds={invitedGuests.map((g) => g.profile.id)}
          onInvite={inviteFriend}
          onClose={() => setInviteOpen(false)}
        />
      )}

      {swapOpen && (
        <SwapGameModal
          currentId={room.game.id}
          onClose={() => setSwapOpen(false)}
          onPick={(game) => {
            onUpdate({ ...room, game });
            setStarted(false);
            setSwapOpen(false);
          }}
        />
      )}
    </div>
  );
}

function SwapGameModal({
  currentId,
  onClose,
  onPick,
}: {
  currentId: string;
  onClose: () => void;
  onPick: (game: InstalledGame) => void;
}) {
  const [query, setQuery] = useState("");
  const [games, setGames] = useState<InstalledGame[]>([]);

  const dialogRef = useModalFocus({ onClose });

  useEffect(() => {
    setGames(loadInstalledGames());
  }, []);

  const visible = games.filter((g) => g.title.toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <div
      ref={dialogRef}
      tabIndex={-1}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm outline-none"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Trocar o jogo"
    >
      <div
        className="rise-in relative flex max-h-[calc(100dvh-2rem)] w-full max-w-[980px] flex-col overflow-y-auto rounded-[24px] border border-white/[0.12] bg-[#0e0e12] p-6 shadow-[0_50px_140px_-24px_rgb(0_0_0/0.95)] sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <h2 className="text-[26px] font-black tracking-[-0.03em] text-white">Trocar o jogo</h2>
          <button type="button" aria-label="Fechar" onClick={onClose} className="flex size-9 shrink-0 items-center justify-center rounded-full text-white/55 transition hover:bg-white/10 hover:text-white">
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-lg font-black tracking-[-0.02em] text-white">Qual jogo agora?</h3>
          <div className="flex h-11 w-full max-w-[300px] items-center gap-2.5 rounded-[14px] border border-violet-400/50 bg-black/55 px-4 shadow-[0_0_0_3px_rgb(167_139_250/0.12)] transition focus-within:border-violet-400/80">
            <Search className="size-[18px] shrink-0 text-white/45" strokeWidth={2.5} aria-hidden="true" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar"
              aria-label="Buscar jogo instalado"
              className="w-full bg-transparent text-base font-bold text-white outline-none placeholder:text-white/40"
            />
          </div>
        </div>

        {visible.length === 0 ? (
          <p className="mt-6 text-base font-semibold text-white/55">Nenhum jogo instalado com esse nome.</p>
        ) : (
          <div className="mt-5 flex flex-wrap gap-5">
            {visible.map((game) => {
              const active = game.id === currentId;
              return (
                <button key={game.id} type="button" aria-pressed={active} onClick={() => onPick(game)} className="group w-[140px] text-left transition-transform duration-300 hover:-translate-y-1.5 active:scale-[0.98]">
                  <span className="relative block">
                    <Image
                      src={game.cover}
                      alt={`Capa de ${game.title}`}
                      width={140}
                      height={178}
                      className={`h-[178px] w-[140px] rounded-[14px] object-cover transition-all duration-300 ${active ? "shadow-[0_24px_60px_-14px_rgb(0_0_0/0.9)] ring-[3px] ring-primary ring-offset-2 ring-offset-[#0e0e12]" : "opacity-80 ring-1 ring-white/10 group-hover:opacity-100"}`}
                    />
                    {active && (
                      <span className="absolute right-2.5 top-2.5 flex size-7 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-[0_8px_24px_-4px_rgb(0_0_0/0.8)] ring-[3px] ring-[#0e0e12]">
                        <Check className="size-4" strokeWidth={4} aria-hidden="true" />
                      </span>
                    )}
                  </span>
                  <span className={`mt-2.5 block truncate text-sm leading-tight ${active ? "font-black text-white" : "font-bold text-white/60 group-hover:text-white/90"}`}>{game.title}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function InviteModal({
  code,
  invitedIds,
  onInvite,
  onClose,
}: {
  code: string;
  invitedIds: string[];
  onInvite: (profile: FriendProfile) => void;
  onClose: () => void;
}) {
  const { friends } = useFriendsState();
  const [query, setQuery] = useState("");
  const [copied, setCopied] = useState(false);

  // autoFocus da busca continua: o hook não rouba foco de dentro.
  const dialogRef = useModalFocus({ onClose });

  // Amigos de verdade (estado de Amigos), on-line primeiro.
  const term = query.trim().toLowerCase();
  const visible = [...friends]
    .sort((a, b) => Number(b.online) - Number(a.online) || a.name.localeCompare(b.name))
    .filter((f) => !term || `${f.name}#${f.tag}`.toLowerCase().includes(term));

  const copiedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (copiedTimerRef.current) clearTimeout(copiedTimerRef.current);
    },
    [],
  );

  const copyRoomCode = async () => {
    if (!(await copyText(code))) return;
    setCopied(true);
    if (copiedTimerRef.current) clearTimeout(copiedTimerRef.current);
    copiedTimerRef.current = setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div
      ref={dialogRef}
      tabIndex={-1}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm outline-none"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Convidar"
    >
      <div
        className="rise-in relative flex max-h-[calc(100dvh-2rem)] w-full max-w-[560px] flex-col rounded-[24px] border border-white/[0.12] bg-[#0e0e12] p-6 shadow-[0_50px_140px_-24px_rgb(0_0_0/0.95)] sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <h2 className="text-[26px] font-black tracking-[-0.03em] text-white">Convidar</h2>
          <button
            type="button"
            aria-label="Fechar"
            onClick={onClose}
            className="flex size-9 shrink-0 items-center justify-center rounded-full text-white/55 transition hover:bg-white/10 hover:text-white"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-5 flex h-14 shrink-0 items-center gap-3 rounded-2xl border border-white/10 bg-black/55 px-4 transition focus-within:border-violet-400/80 focus-within:shadow-[0_0_0_3px_rgb(167_139_250/0.14)]">
          <Search className="size-5 shrink-0 text-white/45" strokeWidth={2.5} aria-hidden="true" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="nome#tag"
            aria-label="Buscar amigo pelo nome e tag"
            className="w-full bg-transparent text-base font-bold text-white outline-none placeholder:text-white/40"
          />
        </div>

        <div className="flex min-h-[180px] flex-col justify-center overflow-y-auto py-6">
          {friends.length === 0 ? (
            <div className="flex flex-col items-center gap-4 text-center">
              <p className="max-w-[420px] text-[15px] font-semibold leading-relaxed text-white/45">
                Você ainda não tem amigos pra convidar.
              </p>
              <Link
                to="/amigos"
                className="flex h-11 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-extrabold text-primary-foreground transition hover:brightness-110 active:scale-[0.98]"
              >
                <Users className="size-4" aria-hidden="true" />
                Ir para Amigos
              </Link>
            </div>
          ) : visible.length === 0 ? (
            <p className="mx-auto max-w-[420px] text-center text-[15px] font-semibold leading-relaxed text-white/45">
              Nenhum amigo com esse nome#tag.
            </p>
          ) : (
            <ul className="flex flex-col gap-2">
              {visible.map((friend) => {
                const done = invitedIds.includes(friend.id);
                return (
                  <li
                    key={friend.id}
                    className={`flex items-center gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.04] px-4 py-3 ${friend.online ? "" : "opacity-45"}`}
                  >
                    <span className="relative flex size-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-indigo-800 text-sm font-black text-white">
                      {friend.name.charAt(0).toUpperCase()}
                      <span className={`absolute -bottom-0.5 -right-0.5 size-3 rounded-full ring-2 ring-[#0e0e12] ${friend.online ? "bg-emerald-400" : "bg-zinc-500"}`} aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-base font-extrabold text-white">
                        {friend.name}
                        <span className="font-semibold text-white/40">#{friend.tag}</span>
                      </span>
                      <span className="block text-xs font-semibold text-white/40">{friend.online ? (friend.activity ?? "On-line agora") : "Off-line"}</span>
                    </span>
                    {friend.online && (
                      <button
                        type="button"
                        disabled={done}
                        onClick={() => onInvite(friend)}
                        className={`flex h-10 shrink-0 items-center gap-1.5 rounded-xl px-4 text-sm font-extrabold transition active:scale-[0.98] ${
                          done
                            ? "bg-emerald-400/15 text-emerald-300"
                            : "bg-primary text-primary-foreground hover:brightness-110"
                        }`}
                      >
                        {done && <Check className="size-4" strokeWidth={3} aria-hidden="true" />}
                        {done ? "Convidado" : "Convidar"}
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <button
          type="button"
          onClick={copyRoomCode}
          className="mx-auto flex h-11 shrink-0 items-center gap-2 rounded-xl border border-white/10 bg-white/[0.05] px-5 text-sm font-extrabold text-white/80 transition hover:bg-white/[0.1] hover:text-white active:scale-[0.98]"
        >
          {copied ? (
            <Check className="size-4 text-emerald-300" strokeWidth={3} aria-hidden="true" />
          ) : (
            <Copy className="size-4" aria-hidden="true" />
          )}
          {copied ? "Código copiado" : "Copiar o código da sala"}
        </button>
      </div>
    </div>
  );
}

const INVITE_TTL_MS = 30_000;

function InviteToast({ onAccept, onDecline }: { onAccept: () => void; onDecline: () => void }) {
  const game = exampleResidentEvil4();
  const [remaining, setRemaining] = useState(INVITE_TTL_MS);
  const [paused, setPaused] = useState(false);

  // Som de aviso ao chegar: dois tons suaves via WebAudio (sem arquivo).
  useEffect(() => {
    let ctx: AudioContext | null = null;
    try {
      const AudioCtor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtor) return;
      ctx = new AudioCtor();
      void ctx.resume().catch(() => undefined);
      const start = ctx.currentTime + 0.02;
      [659.25, 880].forEach((freq, i) => {
        if (!ctx) return;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t = start + i * 0.14;
        osc.type = "sine";
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(0.08, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.32);
        osc.connect(gain).connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.36);
      });
    } catch {
      // Sem áudio (autoplay bloqueado etc.): o aviso visual continua.
    }
    return () => {
      if (ctx) window.setTimeout(() => void ctx?.close().catch(() => undefined), 600);
    };
  }, []);

  useEffect(() => {
    if (paused) return;
    const timer = setInterval(() => setRemaining((ms) => Math.max(0, ms - 100)), 100);
    return () => clearInterval(timer);
  }, [paused]);

  useEffect(() => {
    if (remaining <= 0) onDecline();
  }, [remaining, onDecline]);

  return (
    <div
      role="alertdialog"
      aria-label="Convite de Nozes para Sala de Nozes"
      // Pausa só com mouse de verdade: no toque, o mouseenter dispara sem
      // mouseleave depois e o convite nunca expiraria.
      onMouseEnter={() => {
        if (window.matchMedia("(hover: hover)").matches) setPaused(true);
      }}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setPaused(false);
      }}
      className="invite-slide-in fixed right-6 bottom-6 z-[60] w-[min(380px,calc(100vw-3rem))] overflow-hidden rounded-[22px] border border-white/[0.12] bg-[#0e0e12]/95 shadow-[0_36px_90px_-24px_rgb(0_0_0/0.95)] backdrop-blur"
    >
      <div className="p-5 pb-4">
        <div className="flex items-start gap-3.5">
          <span className="relative flex size-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-indigo-900 text-lg font-black text-white ring-2 ring-violet-400">
            N
            <span className="absolute -bottom-0.5 -right-0.5 size-3.5 rounded-full bg-emerald-400 ring-2 ring-[#0e0e12]" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-black uppercase tracking-[0.14em] text-violet-300">Convite pra sala</p>
            <p className="mt-1 text-[16px] font-extrabold leading-snug tracking-[-0.015em] text-white">
              Nozes te convidou pra Sala de Nozes
            </p>
          </div>
          <button
            type="button"
            aria-label="Fechar convite"
            onClick={onDecline}
            className="flex size-8 shrink-0 items-center justify-center rounded-full text-white/55 transition hover:bg-white/10 hover:text-white"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-4 flex items-center gap-3.5 rounded-2xl border border-white/[0.07] bg-white/[0.04] p-3">
          <Image src={game.cover} alt={`Capa de ${game.title}`} width={44} height={56} className="h-14 w-11 shrink-0 rounded-lg object-cover" />
          <div className="min-w-0">
            <p className="truncate text-[15px] font-extrabold text-white">{game.title}</p>
            <p className="mt-0.5 flex items-center gap-1.5 text-[11px] font-black uppercase tracking-[0.12em] text-white/40">
              {game.console}
              <span aria-hidden="true" className="text-white/25">·</span>
              <span className="inline-flex items-center gap-1 normal-case tracking-normal text-emerald-300">
                <Users className="size-3.5" aria-hidden="true" />
                2 de 4 na sala
              </span>
            </p>
          </div>
        </div>

        <div className="mt-4 flex gap-2.5">
          <button
            type="button"
            onClick={onDecline}
            className="h-12 flex-[0.8] rounded-xl bg-white/[0.08] text-[15px] font-extrabold text-white/80 transition hover:bg-white/[0.14] hover:text-white active:scale-[0.98]"
          >
            Recusar
          </button>
          <button
            type="button"
            onClick={onAccept}
            className="flex h-12 flex-[1.6] items-center justify-center gap-2 rounded-xl bg-primary text-[17px] font-black tracking-[-0.01em] text-primary-foreground shadow-[0_12px_36px_-10px_var(--color-primary)] transition hover:brightness-110 active:scale-[0.98]"
          >
            <Gamepad2 className="size-5" aria-hidden="true" />
            Aceitar
          </button>
        </div>
      </div>
      <div className="h-1 bg-white/[0.07]" aria-hidden="true">
        <div
          className="h-full bg-violet-400 transition-[width] duration-100 ease-linear"
          style={{ width: `${(remaining / INVITE_TTL_MS) * 100}%` }}
        />
      </div>
    </div>
  );
}
