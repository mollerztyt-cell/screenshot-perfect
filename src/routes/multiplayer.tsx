import { createFileRoute, Link } from "@tanstack/react-router";
import { pageHead } from "@/lib/metadata";
export const Route = createFileRoute("/multiplayer")({
  component: MultiplayerPage,
  // ?comfort=1 força o Comfort pra testar o modal de abrir sala.
  validateSearch: (search: Record<string, unknown>): { comfort?: 1 } =>
    import.meta.env.DEV && (search.comfort === 1 || search.comfort === "1") ? { comfort: 1 } : {},
  head: () =>
    pageHead("Multiplayer", "Abra uma sala ou entre com um código para jogar com seus amigos."),
});

import { useEffect, useRef, useState } from "react";
import Image from "@/components/arena/image";
import { ComfortUpsellModal } from "@/components/arena/comfort-upsell-modal";
import { ArrowLeftRight, Check, ChevronDown, ChevronUp, Copy, Eye, EyeOff, Gamepad2, Gem, Globe, KeyRound, LoaderCircle, Mic, MicOff, Play, Plus, Power, Search, Send, ShieldCheck, SlidersHorizontal, Speaker, User, Users, Volume2, X } from "lucide-react";
import { LivingRoom, Seat, roomArt, seatColor } from "@/components/arena/multiplayer/living-room";
import { MultiplayerLobby } from "@/components/arena/multiplayer/multiplayer-lobby";
import { currentUser, rooms } from "@/lib/data";
import { useAdminContent, videoUrl } from "@/lib/admin-content";
import { loadInstalledGames, type InstalledGame } from "@/lib/installed-games";
import { MultiplayerRoomClient, normalizeRoomCode, probeRoom, type RoomPeer, type RoomStatus } from "@/lib/multiplayer-room";
import { useComfort } from "@/lib/comfort";
import { ComfortBadge, IdentityAvatar } from "@/components/arena/identity-avatar";
import { useProfileIdentity } from "@/lib/profile";
import { useFriendsState, type FriendProfile } from "@/lib/friends";
import { useModalFocus } from "@/lib/use-modal-focus";

type LocalRoom = (typeof rooms)[number] & { name?: string };

type VigemBridge = {
  status: () => Promise<{ installed: boolean; supported: boolean }>;
  installDriver: () => Promise<unknown>;
  startRoom: (roomId: string) => Promise<{ token: string }>;
  padState: (token: string, pad: unknown) => Promise<unknown>;
  stopRoom: () => Promise<unknown>;
};
const vigemBridge = () =>
  (window as unknown as { vyronDesktop?: { vigem?: VigemBridge } }).vyronDesktop?.vigem;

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
  /** Quem já estava na sala quando você entrou, contando o dono. */
  taken?: number;
};

/** Seu lugar no sofá: dono é o P1; convidado senta no primeiro vazio. */
function seatNumber(room: ActiveRoom): number {
  return room.role === "guest" ? (room.taken ?? 1) + 1 : 1;
}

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
  const adminTutorialSrc = videoUrl(useAdminContent(), "tutorial-multiplayer");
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
  const enterRoom = (room: ActiveRoom) => {
    setActiveRoom(room);
  };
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
    enterRoom({
      id: room.id,
      name: room.name ?? `Sala de ${room.host}`,
      game: { id: `${room.id}-game`, title: room.game, console: "", cover: room.cover },
      code: makeCode(),
      settings: { access: room.private ? "code" : "public", players: room.max, image: "4K", fps: 60, locked: false, fullscreen: false },
      role: "guest",
      host: { name: room.host, tag: room.tag },
      taken: room.players,
    });
  };

  const [joining, setJoining] = useState(false);
  const joinByCode = async () => {
    const code = normalizeRoomCode(joinCode);
    if (code.length < 4 || joining) { setCodeError(true); return; }
    setJoining(true);
    const hostPeer = await probeRoom(code).catch(() => null);
    setJoining(false);
    if (!hostPeer) { setCodeError(true); return; }
    const [hostName, hostTag] = hostPeer.name.split("#");
    enterRoom({
      id: `sala-${code}`,
      name: `Sala de ${hostName}`,
      game: { id: "sala-jogo", title: "Jogo do dono da sala", console: "", cover: "" },
      code,
      settings: { access: "code", players: 4, image: "1080p", fps: 60, locked: false, fullscreen: false },
      role: "guest",
      host: { name: hostName, tag: hostTag ?? "" },
      taken: 1,
    });
  };
  const [tutorialSrc, setTutorialSrc] = useState<string | null>(null);

  const [tutorialError, setTutorialError] = useState(false);

  const openTutorial = async () => {
    setTutorialOpen(true);
    if (adminTutorialSrc) {
      setTutorialSrc(adminTutorialSrc);
      setTutorialError(false);
      return;
    }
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

  const tutorial = tutorialOpen && (
    <TutorialModal src={tutorialSrc} error={tutorialError} onClose={() => setTutorialOpen(false)} onRetry={openTutorial} />
  );

  return (
    <>
      {activeRoom ? (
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
      ) : (
        <MultiplayerLobby
          rooms={roomList}
          refreshing={refreshing}
          onRefresh={refreshRooms}
          onOpenRoom={() => (hasComfort ? setCreateOpen(true) : setComfortOpen(true))}
          onJoin={joinListedRoom}
          code={joinCode}
          codeError={codeError}
          onCodeChange={(code) => {
            setJoinCode(code);
            setCodeError(false);
          }}
          onSubmitCode={joinByCode}
          onTutorial={openTutorial}
        />
      )}


      {tutorial}

      {createOpen && (
        <CreateRoomModal
          onClose={() => setCreateOpen(false)}
          onCreate={(room, active) => {
            setRoomList((list) => [room, ...list]);
            setCreateOpen(false);
            enterRoom(active);
          }}
        />
      )}

      {comfortOpen && (
        <ComfortUpsellModal
          title="Abrir sala é do Vyron Comfort"
          description="Até 3 amigos jogam no seu PC pela internet, cada um com o controle dele. Entrar na sala dos outros continua de graça."
          hideItem="Salas de Multiplayer pros amigos jogarem no seu PC"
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
                    className="flex size-[72px] items-center justify-center rounded-full border-2 bg-black/25"
                    style={{ borderColor: `${seatColor(player)}99`, color: seatColor(player) }}
                  >
                    <Plus className="size-6" />
                  </div>
                ))}
              </div>
            </div>
          }
        />
      )}
    </>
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
  const voiceRef = useRef<MultiplayerRoomClient | null>(null);
  const remoteAudioRef = useRef(new Map<string, HTMLAudioElement>());
  const [voiceStatus, setVoiceStatus] = useState<RoomStatus>("connecting");
  const [roomPeers, setRoomPeers] = useState<RoomPeer[]>([]);
  const [remoteVideo, setRemoteVideo] = useState<MediaStream | null>(null);
  const [sharing, setSharing] = useState(false);
  const screenStreamRef = useRef<MediaStream | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const [voicePeers, setVoicePeers] = useState(0);
  const [voiceDetail, setVoiceDetail] = useState<string | null>(null);
  const [vigem, setVigem] = useState<{ installed: boolean; supported: boolean } | null>(null);
  const [vigemBusy, setVigemBusy] = useState(false);
  const vigemTokenRef = useRef<string | null>(null);
  const vigemStartingRef = useRef<Promise<void> | null>(null);

  const startVigemRoom = () => {
    if (room.role === "guest" || vigemTokenRef.current) return Promise.resolve();
    if (!vigemStartingRef.current) {
      vigemStartingRef.current = (async () => {
        const bridge = vigemBridge();
        if (!bridge) return;
        const status = await bridge.status().catch(() => null);
        if (status) setVigem(status);
        if (!status?.installed) return;
        const started = await bridge.startRoom(room.code);
        vigemTokenRef.current = started.token;
      })().catch((error) => {
        setMicError(error instanceof Error ? error.message : "Controle virtual não ligou.");
      }).finally(() => { vigemStartingRef.current = null; });
    }
    return vigemStartingRef.current;
  };

  // Dono: confere driver e já sobe controle virtual ao abrir sala.
  useEffect(() => {
    if (room.role === "guest") return;
    void startVigemRoom();
    return () => {
      vigemTokenRef.current = null;
      void vigemBridge()?.stopRoom().catch(() => {});
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [room.code, room.role]);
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
    const client = new MultiplayerRoomClient({
      code: room.code,
      name: `${identity.name}#${identity.tag}`,
      role: room.role === "guest" ? "guest" : "host",
      onStatus: (status, detail) => { setVoiceStatus(status); setVoiceDetail(detail ?? null); },
      onPeers: (peers) => {
        setRoomPeers(peers); setVoicePeers(peers.length);
        if (room.role !== "guest") client.sendRoomInfo({ name: room.name, game: room.game.title });
      },
      onRoomInfo: (info) => {
        if (room.role === "guest") onUpdate({ ...room, name: info.name || room.name, game: { ...room.game, title: info.game } });
      },
      onChat: (_from, name, text) => setMessages((list) => [...list, { id: nextMessageId(), text, author: name }]),
      onGamepad: (_peerId, state) => {
        const token = vigemTokenRef.current;
        if (token) void vigemBridge()?.padState(token, state).catch(() => {});
      },
      onRemoteStream: (peerId, stream) => {
        if (!stream) {
          const existing = remoteAudios.get(peerId);
          existing?.pause(); existing?.remove(); remoteAudios.delete(peerId);
          setRemoteVideo(null);
          return;
        }
        if (stream.getVideoTracks().length > 0) setRemoteVideo(stream);
        if (stream.getAudioTracks().length > 0) {
          const audio = remoteAudios.get(peerId) ?? document.createElement("audio");
          audio.autoplay = true; audio.srcObject = stream; applySink(audio);
          if (!remoteAudios.has(peerId)) { audio.style.display = "none"; document.body.appendChild(audio); remoteAudios.set(peerId, audio); }
          void audio.play().catch(() => {});
        }
      },
    });
    voiceRef.current = client;
    if (localMicStreamRef.current) client.setMicStream(localMicStreamRef.current);
    if (screenStreamRef.current) client.setScreenStream(screenStreamRef.current);
    void client.connect();
    return () => {
      client.close();
      if (voiceRef.current === client) voiceRef.current = null;
      for (const audio of remoteAudios.values()) { audio.pause(); audio.remove(); }
      remoteAudios.clear();
    };
  }, [room.code, room.role, identity.name, identity.tag]);

  // Convidado manda o controle pro PC do dono (datachannel, ~30x/s).
  useEffect(() => {
    if (room.role !== "guest") return;
    let last = "";
    const timer = window.setInterval(() => {
      const pad = Array.from(navigator.getGamepads?.() ?? []).find(Boolean);
      if (!pad) return;
      const state = { buttons: pad.buttons.map((b) => b.value), axes: [...pad.axes] };
      const key = JSON.stringify(state);
      if (key !== last) { last = key; voiceRef.current?.sendGamepad(state); }
    }, 33);
    return () => window.clearInterval(timer);
  }, [room.role]);

  useEffect(() => {
    if (remoteVideoRef.current) remoteVideoRef.current.srcObject = remoteVideo;
  }, [remoteVideo]);

  const toggleShare = async () => {
    if (sharing) {
      screenStreamRef.current?.getTracks().forEach((t) => t.stop());
      screenStreamRef.current = null;
      voiceRef.current?.setScreenStream(null);
      setSharing(false);
      return;
    }
    try {
      void startVigemRoom();
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 60 }, audio: false });
      screenStreamRef.current = stream;
      voiceRef.current?.setScreenStream(stream);
      setSharing(true);
      stream.getVideoTracks()[0]?.addEventListener("ended", () => {
        screenStreamRef.current = null;
        voiceRef.current?.setScreenStream(null);
        setSharing(false);
      });
    } catch {
      setMicError("Não consegui compartilhar a tela. Libere a captura de tela e tente de novo.");
    }
  };

  const micAudioCtxRef = useRef<AudioContext | null>(null);
  const micSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const micRafRef = useRef<number | null>(null);
  const speakingRef = useRef(false);
  const micGenerationRef = useRef(0);

  const stopMic = () => {
    voiceRef.current?.setMicStream(null);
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
      voiceRef.current?.setMicStream(null);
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
    voiceRef.current?.setMicStream(null);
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
      voiceRef.current?.setMicStream(stream);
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
  const [messages, setMessages] = useState<{ id: number; text: string; system?: boolean; author?: string }[]>([]);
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

  const yourSeat = seatNumber(room);
  const inviteFriend = (profile: FriendProfile) => {
    setInviteOpen(false);
    if (invitedIdsRef.current.has(profile.id)) return;
    // Lotação: dono+você (ou só você) + convidados não passa do ajuste.
    const occupied = yourSeat + invitedIdsRef.current.size;
    if (occupied >= room.settings.players) return;
    invitedIdsRef.current.add(profile.id);
    setInvitedGuests((list) => [...list, { profile, status: "calling" as const }]);
    // Sem simulação: o convite fica aguardando a pessoa de verdade.
  };
  const [draft, setDraft] = useState("");
  const settings = room.settings;
  const isGuest = room.role === "guest";
  // No controle, a sala começa no Jogar.
  useEffect(() => {
    if (!document.documentElement.hasAttribute("data-pad")) return;
    document.querySelector<HTMLElement>(".mp-room [data-pad-first]")?.focus({ preventScroll: true });
  }, []);
  const host = room.host ?? { name: identity.name, tag: identity.tag };

  const patch = (partial: Partial<RoomSettings>) => {
    // Não reduz a lotação pra baixo de quem já está na sala (senão os
    // lugares passam do máximo e aparece P5 numa sala de 2).
    if (partial.players !== undefined) {
      const occupied = yourSeat + invitedGuests.length;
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
    voiceRef.current?.sendChat(text);
    setDraft("");
  };

  return (
    <div className="relative flex h-dvh min-h-[600px] overflow-hidden">
      <main className="relative min-w-0 flex-1">
        {remoteVideo && (
          <video ref={remoteVideoRef} autoPlay playsInline className="absolute inset-0 z-20 h-full w-full bg-black object-contain" />
        )}
        <LivingRoom
          art={roomArt(room.game)}
          channel={room.game.id}
          top={
            <div className="mp-inside-top">
              <button type="button" onClick={onTutorial} className="mp-pill" aria-label="Tutorial, 1 minuto">
                <span className="flex size-7 items-center justify-center rounded-full bg-primary">
                  <Play className="size-3 fill-current" aria-hidden="true" />
                </span>
                <span className="mp-pill-text">
                  Tutorial <span className="text-xs font-medium text-white/60">1 min</span>
                </span>
              </button>
              <div className="mp-inside-name flex min-w-0 flex-1 items-center justify-center gap-4">
                <h1 className="min-w-0 truncate text-[26px] font-black tracking-[-0.03em] text-white">{room.name}</h1>
                <div className="flex shrink-0 items-center gap-1 rounded-2xl bg-black/60 p-1.5 ring-1 ring-white/10" aria-label="Código da sala">
                  {room.code.split("").map((letter, i) => (
                    <span key={i} className="flex h-9 w-8 items-center justify-center rounded-lg bg-white/[0.1] text-base font-black text-white">
                      {codeVisible ? letter : "•"}
                    </span>
                  ))}
                  <button
                    type="button"
                    aria-label={codeVisible ? "Ocultar código" : "Mostrar código"}
                    onClick={() => setCodeVisible((v) => !v)}
                    className="ml-0.5 flex size-9 items-center justify-center rounded-lg text-white/60 transition hover:bg-white/[0.1] hover:text-white"
                  >
                    {codeVisible ? <Eye className="size-4" aria-hidden="true" /> : <EyeOff className="size-4" aria-hidden="true" />}
                  </button>
                  <button type="button" onClick={copyCode} className="flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-sm font-extrabold text-white/75 transition hover:bg-white/[0.1] hover:text-white">
                    {copied ? <Check className="size-4 text-emerald-300" strokeWidth={3} aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
                    {copied ? "Copiado" : "Copiar"}
                  </button>
                </div>
              </div>
            </div>
          }
          tv={
            <>
              <div className="min-w-0">
                <h2 className="mp-osd-title">{room.game.title}</h2>
                <p className="mp-osd-text" role="status">
                  <span className={`size-2 shrink-0 rounded-full ${started ? "bg-emerald-400" : "bg-white/45"}`} aria-hidden="true" />
                  {started ? "Jogo aberto, boa partida!" : "Aperte Jogar pra começar"}
                </p>
              </div>
              <div className="flex shrink-0 gap-2.5">
                {room.role !== "guest" && vigem?.supported && !vigem.installed && (
                  <button
                    type="button"
                    disabled={vigemBusy}
                    onClick={async () => {
                      setVigemBusy(true);
                      try {
                        await vigemBridge()?.installDriver();
                        setMicError("Instalador do driver aberto. Instale, volte e aperte Compartilhar tela.");
                        const status = await vigemBridge()?.status().catch(() => null);
                        if (status) setVigem(status);
                      } catch (error) {
                        setMicError(error instanceof Error ? error.message : "Driver não baixou.");
                      } finally { setVigemBusy(false); }
                    }}
                    className="mp-cta mp-cta-quiet"
                  >
                    <Gamepad2 className="size-4" aria-hidden="true" /> {vigemBusy ? "Baixando driver…" : "Instalar driver do controle"}
                  </button>
                )}
                {room.role !== "guest" && (
                <button type="button" onClick={() => void toggleShare()} className="mp-cta mp-cta-quiet">
                  {sharing ? "Parar tela" : "Compartilhar tela"}
                </button>
              )}
              <button
                  type="button"
                  disabled={room.role === "guest"}
                  title={room.role === "guest" ? "Só o dono da sala troca o jogo" : undefined}
                  onClick={() => setSwapOpen(true)}
                  className="mp-cta mp-cta-quiet"
                >
                  <ArrowLeftRight className="size-4" aria-hidden="true" /> Trocar
                </button>
                <button type="button" data-pad-first onClick={() => setStarted(true)} className="mp-cta">
                  <Play className="size-4 fill-current" aria-hidden="true" /> {started ? "Jogando" : "Jogar"}
                </button>
              </div>
            </>
          }
          seats={
            <>
              {isGuest && (
                <Seat
                  player={1}
                  state="here"
                  head={host.name.charAt(0).toUpperCase()}
                  name={<>{host.name}<span className="font-medium text-white/45">#{host.tag}</span></>}
                  note="Dono da sala"
                />
              )}
              {/* Quem já estava na sala; o nome vem do servidor depois. */}
              {Array.from({ length: Math.max(0, yourSeat - 2) }).map((_, i) => (
                <Seat key={`ja-${i}`} player={i + 2} state="taken" head={<User className="size-[46%]" />} name={`Jogador ${i + 2}`} note="Na sala" />
              ))}
              <Seat
                player={yourSeat}
                state="here"
                speaking={speaking}
                head={<IdentityAvatar identity={identity} className="size-full" />}
                name={isGuest ? "Você" : <>{identity.name}<span className="font-medium text-white/45">#{identity.tag}</span></>}
                note={isGuest ? undefined : "Você"}
                extra={
                  <>
                    <ComfortBadge size="md" position="bottom-left" className="bottom-0 -left-1" />
                    <span className={`absolute -right-1 bottom-0 z-10 flex size-8 items-center justify-center rounded-full ring-2 ring-[#0d0a13] transition-all duration-150 ${speaking ? "scale-125 bg-emerald-300 text-black shadow-[0_0_22px_rgb(52_211_153/0.95)]" : micOn ? "bg-emerald-400 text-black" : "bg-[#1c1c22] text-white/75"}`}>
                      {micOn ? <Mic className="size-4" aria-hidden="true" /> : <MicOff className="size-4" aria-hidden="true" />}
                    </span>
                  </>
                }
              />
              {invitedGuests.map((guest, i) => (
                <Seat
                  // Troca de chave quando entra: a pessoa "senta" de novo no sofá.
                  key={`${guest.profile.id}-${guest.status}`}
                  player={yourSeat + i + 1}
                  state={guest.status === "calling" ? "calling" : "here"}
                  head={guest.profile.name.charAt(0).toUpperCase()}
                  name={<>{guest.profile.name}<span className="font-medium text-white/45">#{guest.profile.tag}</span></>}
                  note={guest.status === "calling" ? "Chamando…" : "Na sala"}
                />
              ))}
              {Array.from({ length: Math.max(0, settings.players - yourSeat - invitedGuests.length) }).map((_, i) => {
                const player = yourSeat + invitedGuests.length + i + 1;
                return (
                  <Seat
                    key={`vazio-${player}`}
                    player={player}
                    state="free"
                    head={<Plus className="size-[34%]" aria-hidden="true" />}
                    name="Convidar"
                    onSelect={() => setInviteOpen(true)}
                    label={`Convidar amigo para o lugar P${player}`}
                  />
                );
              })}
            </>
          }
          below={
              <div className="relative flex items-end gap-10">
                {panel === "settings" && (
                  <div className="absolute bottom-[calc(100%+18px)] left-1/2 z-30 w-[min(560px,92vw)] -translate-x-1/2 rounded-[22px] border border-white/10 bg-[#0b0b0f]/95 p-5 shadow-[0_36px_90px_-24px_rgb(0_0_0/0.95)] backdrop-blur">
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
                      {voiceStatus === "connecting" && "Conectando na sala…"}
                      {voiceStatus === "connected" &&
                        (voicePeers > 0
                          ? `Sala conectada · ${voicePeers} ${voicePeers === 1 ? "pessoa" : "pessoas"} com você.`
                          : "Sala conectada · esperando alguém entrar com o código.")}
                      {voiceStatus === "error" && (voiceDetail ?? "Não consegui conectar na sala.")}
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
                      vigemTokenRef.current = null;
                      void vigemBridge()?.stopRoom().catch(() => {});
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
          }
        />

        {micError && (
          <p role="alert" className="absolute bottom-32 left-1/2 z-30 w-[min(560px,92%)] -translate-x-1/2 rounded-2xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-center text-sm font-bold leading-snug text-red-200">
            {micError}
          </p>
        )}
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
                    {message.author ? message.author.split("#")[0] : identity.name}
                    <span className="font-medium text-white/40">#{message.author ? (message.author.split("#")[1] ?? "") : identity.tag}</span>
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
