import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Play } from "lucide-react";
import { toast } from "sonner";
import Image from "@/components/arena/image";
import { IdentityAvatar } from "@/components/arena/identity-avatar";
import { ConsolePickerDialog } from "@/components/arena/home/first-console";
import { greetingForDate, saveProfileConsole, useProfileIdentity } from "@/lib/profile";
import { consoles } from "@/lib/data";
import {
  INSTALLED_GAMES_STORAGE_KEY,
  loadInstalledGames,
  saveInstalledGames,
  type InstalledGame,
} from "@/lib/installed-games";
import {
  HOME_HEART_CONSOLE_EVENT,
  HOME_INSTALLED_GAMES_EVENT,
  continueGame,
  heartConsolePersisted,
  relativePlayedLabel,
  saveMediaKind,
  sinceConsoleLabel,
  type SaveMediaKind,
} from "@/lib/home";

/**
 * Faixa do perfil sobre o banner: avatar grande com selos, saudação pelo
 * horário, nome (sem #tag aqui; ele fica na barra lateral, no Perfil e
 * em Amigos), selo "Começou no <console>" embaixo do nome e, ao lado, o
 * cartão do save (lado direito livre pra arte do banner).
 */
export function ProfileStrip() {
  const identity = useProfileIdentity();
  const [now, setNow] = useState(() => new Date());
  const [games, setGames] = useState<InstalledGame[]>([]);
  const [pickerOpen, setPickerOpen] = useState(false);
  // Escolha que não coube no storage vale nesta visita (ver home.ts).
  const [localConsole, setLocalConsole] = useState("");
  const heartConsole = identity.console || localConsole;
  const heartColor = heartConsole
    ? (consoles.find((c) => c.name === heartConsole)?.color ?? "#8b5cf6")
    : null;

  useEffect(() => {
    const reload = () => setGames(loadInstalledGames());
    reload();
    // Outra aba jogou/baixou, ou a fileira mexeu nos instalados:
    // o cartão do save não fica com o jogo velho até recarregar.
    const onStorage = (event: StorageEvent) => {
      if (event.key === INSTALLED_GAMES_STORAGE_KEY) reload();
    };
    const onHeartConsole = (event: Event) => {
      const name = (event as CustomEvent<string>).detail;
      if (typeof name === "string") setLocalConsole(name);
    };
    window.addEventListener(HOME_INSTALLED_GAMES_EVENT, reload);
    window.addEventListener(HOME_HEART_CONSOLE_EVENT, onHeartConsole);
    window.addEventListener("storage", onStorage);
    const id = setInterval(() => setNow(new Date()), 20_000);
    return () => {
      window.removeEventListener(HOME_INSTALLED_GAMES_EVENT, reload);
      window.removeEventListener(HOME_HEART_CONSOLE_EVENT, onHeartConsole);
      window.removeEventListener("storage", onStorage);
      clearInterval(id);
    };
  }, []);

  const chooseConsole = (name: string) => {
    saveProfileConsole(name);
    if (!heartConsolePersisted(name)) {
      setLocalConsole(name);
      window.dispatchEvent(new CustomEvent(HOME_HEART_CONSOLE_EVENT, { detail: name }));
    }
  };

  const current = continueGame(games);

  const play = (game: InstalledGame) => {
    const next = games.map((g) =>
      g.id === game.id ? { ...g, lastPlayedAt: new Date().toISOString() } : g,
    );
    setGames(next);
    saveInstalledGames(next);
    // A aba Memory card lê a mesma lista: avisa pra ela não mostrar
    // ordem/tempo velhos depois do clique em Jogar.
    window.dispatchEvent(new Event(HOME_INSTALLED_GAMES_EVENT));
    toast.info(`${game.title} abre pelo app Windows do Vyron`, {
      description: "Nesta versão web o jogo ainda não inicia daqui.",
    });
  };

  return (
    <div className="relative flex flex-col gap-6 xl:flex-row xl:items-end xl:gap-10">
      <div className="relative flex min-w-0 items-end gap-5">
        <Link to="/perfil" aria-label="Abrir meu perfil" className="relative shrink-0">
          <IdentityAvatar
            identity={identity}
            comfortBadge="lg"
            className="size-32 bg-gradient-to-br from-[#2a3f8f] to-[#1a2350] text-6xl font-black shadow-[0_0_0_4px_#010102,0_0_0_7px_var(--primary),0_0_36px_-6px_var(--primary)]"
          />
        </Link>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-muted-foreground">{greetingForDate(now)}</p>
          <p className="whitespace-nowrap text-5xl font-extrabold tracking-[-0.045em] lg:text-6xl">
            {identity.name}
          </p>
          {heartConsole ? (
            <button
              type="button"
              onClick={() => setPickerOpen(true)}
              aria-label="Trocar meu primeiro console"
              className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/35 px-3 py-1 text-xs font-bold tracking-normal text-white/90 backdrop-blur-sm transition-colors duration-200 hover:border-primary/70 focus-visible:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none"
            >
              <span
                aria-hidden="true"
                className="size-2 rounded-full"
                style={{ backgroundColor: heartColor ?? "#8b5cf6" }}
              />
              {sinceConsoleLabel(heartConsole)}
            </button>
          ) : null}
          <ConsolePickerDialog
            open={pickerOpen}
            onOpenChange={setPickerOpen}
            onChoose={chooseConsole}
          />
        </div>
      </div>

      {current ? (
        <div className="group relative flex w-full min-w-0 items-center gap-4 overflow-hidden rounded-[22px] border border-white/10 bg-card/80 p-3.5 shadow-2xl backdrop-blur xl:w-[clamp(420px,34vw,520px)] xl:shrink-0">
          <Image
            src={current.cover}
            alt=""
            aria-hidden="true"
            fill
            className="scale-125 object-cover opacity-40 blur-[34px] saturate-150"
          />
          <div aria-hidden="true" className="absolute inset-0 bg-black/25" />
          {/* Capa com a mídia guardada atrás: no hover/foco ela desliza pra fora. */}
          <div className="relative h-[102px] w-[112px] shrink-0" aria-hidden="true">
            <SaveMedia kind={saveMediaKind(current.console)} />
            <Image
              src={current.cover}
              alt=""
              width={68}
              height={102}
              className="absolute left-0 top-0 z-10 aspect-[2/3] h-[102px] w-[68px] rounded-lg object-cover shadow-xl"
            />
          </div>
          <div className="relative min-w-0 flex-1">
            <p className="text-xs font-bold uppercase tracking-wider text-violet-200/90">
              Seu último save
            </p>
            <p className="truncate text-xl font-bold">{current.title}</p>
            <p className="truncate text-xs text-muted-foreground">
              {current.console} · {relativePlayedLabel(current.lastPlayedAt, now.getTime())}
              {current.playMinutes ? ` · ${current.playMinutes} min jogados` : ""}
            </p>
            <p className="mt-1 text-xs text-white/60">Guardado no memory card</p>
          </div>

          <button
            type="button"
            onClick={() => play(current)}
            aria-label={`Continuar jogando ${current.title}`}
            className="relative flex h-[54px] shrink-0 items-center gap-2 rounded-[14px] bg-primary px-[26px] text-base font-bold text-primary-foreground shadow-lg shadow-primary/30 transition-[filter] duration-200 hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none"
          >
            <Play className="size-4 fill-current" aria-hidden="true" />
            Jogar
          </button>
        </div>
      ) : (
        <div className="relative flex w-full min-w-0 items-center gap-4 rounded-[22px] border border-white/10 bg-card/80 p-5 shadow-2xl backdrop-blur xl:w-[clamp(420px,34vw,520px)] xl:shrink-0">
          <div className="min-w-0 flex-1">
            <p className="font-bold">Nenhum jogo jogado ainda</p>
            <p className="text-sm text-muted-foreground">
              Escolha um console e o último jogo aparece aqui pra continuar.
            </p>
          </div>
          <Link
            to="/consoles"
            className="shrink-0 rounded-xl bg-primary px-5 py-3 text-sm font-bold text-primary-foreground shadow-lg shadow-primary/30 transition hover:brightness-110"
          >
            Ver consoles
          </Link>
        </div>
      )}
    </div>
  );
}

/**
 * Mídia genérica do save (desenho original, sem logo de fabricante):
 * disco nos consoles de CD/DVD, cartucho nos de cartucho. Fica guardada
 * atrás da capa e desliza pra fora no hover e no foco do cartão.
 */
function SaveMedia({ kind }: { kind: SaveMediaKind }) {
  const slide =
    "transition-transform duration-300 ease-out motion-reduce:transition-none motion-safe:group-hover:translate-x-[44px] motion-safe:group-focus-within:translate-x-[44px]";
  if (kind === "disco") {
    return (
      <svg
        viewBox="0 0 100 100"
        className={`absolute left-[2px] top-[5px] size-[92px] drop-shadow-xl motion-safe:group-hover:rotate-[24deg] motion-safe:group-focus-within:rotate-[24deg] ${slide}`}
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="save-disc" cx="38%" cy="34%" r="80%">
            <stop offset="0%" stopColor="#f4f4f5" />
            <stop offset="45%" stopColor="#c7c9d9" />
            <stop offset="78%" stopColor="#8b8fa8" />
            <stop offset="100%" stopColor="#5b5f78" />
          </radialGradient>
        </defs>
        <circle cx="50" cy="50" r="48" fill="url(#save-disc)" />
        <circle cx="50" cy="50" r="48" fill="none" stroke="rgb(255 255 255 / 0.35)" strokeWidth="1.5" />
        <circle cx="50" cy="50" r="34" fill="none" stroke="rgb(90 80 180 / 0.28)" strokeWidth="7" />
        <circle cx="50" cy="50" r="20" fill="none" stroke="rgb(255 255 255 / 0.4)" strokeWidth="1.5" />
        <circle cx="50" cy="50" r="11" fill="#17141f" />
        <circle cx="50" cy="50" r="11" fill="none" stroke="rgb(255 255 255 / 0.55)" strokeWidth="2" />
        <path d="M22 30a36 36 0 0 1 22-13" fill="none" stroke="rgb(255 255 255 / 0.65)" strokeWidth="4" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 72 96"
      className={`absolute left-[3px] top-[6px] h-[90px] w-[68px] drop-shadow-xl motion-safe:group-hover:-rotate-3 motion-safe:group-focus-within:-rotate-3 ${slide}`}
      aria-hidden="true"
    >
      <rect x="3" y="3" width="66" height="90" rx="7" fill="#2a2735" stroke="rgb(255 255 255 / 0.22)" strokeWidth="1.5" />
      <rect x="10" y="10" width="52" height="42" rx="4" fill="#4c3a78" />
      <rect x="10" y="10" width="52" height="42" rx="4" fill="none" stroke="rgb(255 255 255 / 0.18)" />
      <path d="M18 42c7-12 13-18 18-18s11 6 18 18" fill="none" stroke="#c4b5fd" strokeWidth="3" strokeLinecap="round" />
      <circle cx="50" cy="20" r="4" fill="#e9d5ff" />
      {[62, 69, 76].map((y) => (
        <rect key={y} x="12" y={y} width="48" height="3.5" rx="1.75" fill="rgb(255 255 255 / 0.16)" />
      ))}
      <rect x="24" y="84" width="24" height="6" rx="2" fill="#17141f" />
    </svg>
  );
}
