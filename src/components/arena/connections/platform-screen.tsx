import { useEffect, useRef, useState, type CSSProperties } from "react";
import { storeIcon } from "@/lib/store-icons";
import { ArrowLeft, Check, Download, ExternalLink, LoaderCircle, Play } from "lucide-react";
import { toast } from "sonner";
import Image from "@/components/arena/image";
import { STORE_SHOWS, gameCount, storesBridge, type RealStore, type RealStoreGame, type StoreGame } from "@/components/arena/connections/store-games";
import { CoverCase, hideBroken, launchGame } from "@/components/arena/moments/moments";
import { ToastButton } from "@/components/arena/toast-button";
import { cn } from "@/lib/utils";
import "./connections.css";

export type PlatformState = "install" | "connect" | "empty";

export type PlatformInfo = {
  id: string;
  /** Nome da plataforma (Steam, Epic Games…). */
  name: string;
  /** Nome do app oficial (Ubisoft Connect, EA App…). */
  app: string;
  /** Cor do brilho, "r g b". */
  glow: string;
  /** O que falta pra loja aparecer aqui. */
  state: PlatformState;
  /** Página oficial de download do app. */
  downloadUrl: string;
  /** Página oficial de login da conta (estado "connect"). */
  loginUrl?: string;
  /** Título do estado "connect" (ex.: "Conecte sua conta da Steam"). */
  connectTitle?: string;
  /** Texto do botão do estado "connect" (ex.: "Conectar Steam"). */
  connectLabel?: string;
  /** Nota abaixo do botão no estado "connect". */
  connectNote?: string;
  /** Texto do estado "empty" (conectado, sem jogos instalados). */
  emptyText: string;
};

export const platforms: Record<string, PlatformInfo> = {
  steam: {
    id: "steam",
    name: "Steam",
    app: "Steam",
    glow: "27 140 230",
    state: "connect",
    downloadUrl: "https://store.steampowered.com/about/",
    loginUrl: "https://store.steampowered.com/login/",
    connectTitle: "Conecte sua conta da Steam",
    connectLabel: "Conectar Steam",
    connectNote:
      "O login é feito no site da Steam, e sua senha não passa pelo launcher. Seu perfil da Steam passa a aparecer no seu perfil do Vyron.",
    emptyText: "Instale um jogo pela Steam e ele aparece aqui, com capa, pronto para abrir.",
  },
  epic: {
    id: "epic",
    name: "Epic Games",
    app: "Epic Games Launcher",
    glow: "0 0 0",
    state: "connect",
    downloadUrl: "https://store.epicgames.com/pt-BR/download",
    loginUrl: "https://www.epicgames.com/id/login",
    connectTitle: "Conecte sua conta da Epic Games",
    connectLabel: "Conectar Epic Games",
    connectNote:
      "O login é feito no site da Epic Games, e sua senha não passa pelo launcher. Seu perfil da Epic passa a aparecer no seu perfil do Vyron.",
    emptyText: "Instale um jogo pela Epic Games e ele aparece aqui, com capa, pronto para abrir.",
  },
  xbox: {
    id: "xbox",
    name: "Xbox",
    app: "Xbox",
    glow: "40 190 70",
    state: "empty",
    downloadUrl: "https://www.xbox.com/pt-BR/apps/xbox-app-for-pc",
    emptyText: "Instale um jogo pelo app Xbox e ele aparece aqui, com capa, pronto para abrir.",
  },
  ea: {
    id: "ea",
    name: "EA App",
    app: "EA App",
    glow: "240 60 75",
    state: "empty",
    downloadUrl: "https://www.ea.com/pt-br/ea-app",
    emptyText: "Instale um jogo pelo EA App e ele aparece aqui, com capa, pronto para abrir.",
  },
  battle: {
    id: "battle",
    name: "Battle.net",
    app: "Battle.net",
    glow: "40 160 255",
    state: "install",
    downloadUrl: "https://www.blizzard.com/download",
    emptyText: "Instale um jogo pelo Battle.net e ele aparece aqui, com capa, pronto para abrir.",
  },
  ubisoft: {
    id: "ubisoft",
    name: "Ubisoft Connect",
    app: "Ubisoft Connect",
    glow: "50 100 255",
    state: "install",
    downloadUrl: "https://www.ubisoft.com/pt-br/ubisoft-connect/download",
    emptyText:
      "Instale um jogo pelo Ubisoft Connect e ele aparece aqui, com capa, pronto para abrir.",
  },
};

const INSTALL_STEPS = [
  { title: "Baixe e instale", text: "Direto do site oficial, no seu navegador." },
  { title: "Entre na sua conta", text: "A mesma onde estão os seus jogos." },
  { title: "Volte para cá", text: "Seus jogos aparecem sem você fazer nada." },
];

/** Simulação: no app, este tempo é o login ou a busca de verdade no PC. */
const SEARCH_MS = 1700;
const windowsOnly = "Disponível no app Windows";

/** O que a pessoa lê antes de a loja estar pronta. */
function copyOf(platform: PlatformInfo) {
  if (platform.state === "connect") {
    return {
      title: platform.connectTitle ?? `Conecte sua conta ${platform.name}`,
      text: "Todos os seus jogos aparecem aqui, com as capas, para instalar e jogar com um clique.",
      action: platform.connectLabel ?? `Conectar ${platform.name}`,
      busy: "Conectando…",
      note: platform.connectNote,
    };
  }
  if (platform.state === "install") {
    return {
      title: `Instale o ${platform.app} para jogar aqui`,
      text: "Os jogos abrem pelo app oficial. O Vyron reúne tudo aqui, com capa, e você joga com um clique.",
      action: "Já instalei",
      busy: "Procurando neste PC…",
    };
  }
  return {
    title: "Nenhum jogo instalado ainda",
    text: platform.emptyText,
    action: "Procurar jogos",
    busy: "Procurando neste PC…",
    note: "Esta tela também atualiza sozinha quando você instalar um.",
  };
}

function Waiting({ platform, onReady }: { platform: PlatformInfo; onReady: () => void }) {
  const [busy, setBusy] = useState(false);
  const { title, text, action, busy: busyLabel, note } = copyOf(platform);
  const show = STORE_SHOWS[platform.id];

  const onReadyRef = useRef(onReady);
  onReadyRef.current = onReady;
  useEffect(() => {
    if (!busy) return;
    const timer = window.setTimeout(() => onReadyRef.current(), SEARCH_MS);
    return () => window.clearTimeout(timer);
  }, [busy]);

  const install = platform.state === "install";
  return (
    <>
      <div className="cx-copy">
        <Image
          src={storeIcon(platform.id)}
          alt={platform.name}
          priority
          className="cx-logo"
        />
        <h1 className="cx-title">{title}</h1>
        <p className="cx-text">{text}</p>
        <div className="cx-actions">
          {install && (
            <a
              href={platform.downloadUrl}
              target="_blank"
              rel="noreferrer"
              data-pad-first
              className="cx-button cx-button-main"
            >
              Baixar o {platform.app}
              <ExternalLink className="size-4" aria-hidden="true" />
            </a>
          )}
          <button
            type="button"
            data-pad-first={install ? undefined : ""}
            aria-disabled={busy || undefined}
            onClick={() => setBusy(true)}
            className={cn("cx-button", install ? "cx-button-soft" : "cx-button-main")}
          >
            {busy && <LoaderCircle className="cx-spin size-4" aria-hidden="true" />}
            <span role={busy ? "status" : undefined}>{busy ? busyLabel : action}</span>
          </button>
        </div>
        {note && <p className="cx-note">{note}</p>}
        {install && (
          <ol className="cx-steps">
            {INSTALL_STEPS.map((step, index) => (
              <li key={step.title}>
                <span className="cx-step-number">{index + 1}</span>
                <span>
                  <b>{step.title}</b>
                  {step.text}
                </span>
              </li>
            ))}
          </ol>
        )}
      </div>

      {/* Lugares vazios na estante: as capas só entram quando a busca acha jogo da pessoa. */}
      <ul className="cx-shelf" data-busy={busy ? "" : undefined} aria-hidden="true">
        {show?.games.slice(0, 7).map((item, index) => (
          <li key={item.id} style={{ "--cx-i": index } as CSSProperties}>
            {busy && <Image cover src={item.cover} alt="" draggable={false} onError={hideBroken} />}
          </li>
        ))}
      </ul>
    </>
  );
}

function GameCard({
  item,
  index,
  installed,
  onPlay,
  onInstalled,
}: {
  item: StoreGame;
  index: number;
  installed: boolean;
  onPlay: () => void;
  onInstalled: () => void;
}) {
  const [installing, setInstalling] = useState(false);
  const Icon = installed ? Play : Download;
  return (
    <li className="cx-game" style={{ "--cx-i": index } as CSSProperties}>
      <button
        type="button"
        data-pad-first={index === 0 ? "" : undefined}
        aria-label={`${installed ? "Jogar" : installing ? "Instalando" : "Instalar"} ${item.title}`}
        onClick={installed ? onPlay : () => setInstalling(true)}
        data-installed={installed ? "" : undefined}
        className="cx-cover"
      >
        <CoverCase title={item.title} console="PC" />
        <Image cover fill src={item.cover} alt="" draggable={false} onError={hideBroken} />
        {/* Instalando: a cor sobe pela capa até encher. */}
        {installing && !installed && (
          <Image
            cover
            fill
            src={item.cover}
            alt=""
            onError={hideBroken}
            onAnimationEnd={onInstalled}
            className="cx-cover-fill"
          />
        )}
        <span className="cx-cover-action">
          <Icon
            className={cn("size-4", installed && "fill-current")}
            strokeWidth={installed ? 0 : 2.5}
            aria-hidden="true"
          />
          {installed ? "Jogar" : installing ? "Instalando…" : "Instalar"}
        </span>
      </button>
      <p className="cx-game-title" title={item.title}>
        {item.title}
      </p>
    </li>
  );
}

function Library({
  platform,
  installedIds,
  onInstall,
  onDisconnect,
}: {
  platform: PlatformInfo;
  installedIds: string[];
  onInstall: (gameId: string) => void;
  onDisconnect: () => void;
}) {
  const games = STORE_SHOWS[platform.id]?.games ?? [];
  const shelves = [
    { title: "Prontos para jogar", games: games.filter((item) => installedIds.includes(item.id)) },
    {
      title: "Na sua conta",
      // Loja sem conta ligada só conhece o que está instalado no PC.
      games: games.filter(
        (item) => platform.state === "connect" && !installedIds.includes(item.id),
      ),
    },
  ].filter((shelf) => shelf.games.length > 0);

  const play = (item: StoreGame) =>
    launchGame({ id: item.id, title: item.title, console: "PC", cover: item.cover });

  return (
    <>
      <div className="cx-head">
        <Image
          src={storeIcon(platform.id)}
          alt=""
          priority
          className="cx-logo cx-logo-small"
        />
        <div className="min-w-0 flex-1">
          <h1 className="cx-title cx-title-small">{platform.name}</h1>
          <p className="cx-count">
            <Check className="size-4 text-emerald-400" strokeWidth={3} aria-hidden="true" />
            {gameCount(platform.id, installedIds, platform.state === "connect")}
          </p>
        </div>
        <div className="cx-actions">
          <ToastButton
            message={windowsOnly}
            description={`Abrir o app ${platform.app} pelo Vyron chega com o app Windows.`}
            className="cx-button cx-button-soft"
          >
            Abrir o app
          </ToastButton>
          <button type="button" onClick={onDisconnect} className="cx-button cx-button-plain">
            Desconectar
          </button>
        </div>
      </div>
      <div className="cx-library">
        {shelves.map((shelf) => (
          <section key={shelf.title} aria-label={shelf.title}>
            <h2 className="cx-shelf-title">{shelf.title}</h2>
            <ul className="cx-games">
              {shelf.games.map((item) => (
                <GameCard
                  key={item.id}
                  item={item}
                  index={games.indexOf(item)}
                  installed={installedIds.includes(item.id)}
                  onPlay={() => play(item)}
                  onInstalled={() => onInstall(item.id)}
                />
              ))}
            </ul>
          </section>
        ))}
        <p className="cx-note">
          Jogos de exemplo. No app de Windows entram os{" "}
          {platform.state === "connect" ? "da sua conta" : "deste PC"}.
        </p>
      </div>
    </>
  );
}


/** Dados reais do PC (desktop). Sem isto, a tela é a simulada de antes. */
export type RealPlatform = {
  store: RealStore | undefined;
  connected: boolean;
  scanning: boolean;
  steamNote: string;
  installed: RealStoreGame[];
  account: RealStoreGame[];
  onConnect: (steamInput?: string) => Promise<boolean>;
  onDisconnect: () => void;
  onRescan: () => void;
};

function WaitingReal({ platform, real }: { platform: PlatformInfo; real: RealPlatform }) {
  const [busy, setBusy] = useState(false);
  const [steamInput, setSteamInput] = useState("");
  const show = STORE_SHOWS[platform.id];
  const installed = real.store?.installed;
  const connect = async () => {
    setBusy(true);
    const ok = await real.onConnect(steamInput || undefined);
    setBusy(false);
    if (!ok) toast(`${platform.app} não encontrado neste PC`, {
      description: "Instale pelo site oficial e toque em Já instalei.",
    });
  };
  return (
    <>
      <div className="cx-copy">
        <Image src={storeIcon(platform.id)} alt={platform.name} priority className="cx-logo" />
        <h1 className="cx-title">
          {installed
            ? platform.id === "steam"
              ? "Conecte sua conta da Steam"
              : `${platform.app} instalado neste PC`
            : `Instale o ${platform.app} para jogar aqui`}
        </h1>
        <p className="cx-text">
          {installed
            ? platform.id === "steam"
              ? "Os jogos instalados e os da sua conta aparecem aqui, com capa, pra jogar com um clique."
              : "Conectar escaneia os jogos já instalados neste PC. Sem senha: sua conta continua no app oficial."
            : "Não achei esse app neste PC. Baixe do site oficial, entre na sua conta e volte pra cá."}
        </p>
        {installed && platform.id === "steam" && (
          <input
            value={steamInput}
            onChange={(event) => setSteamInput(event.target.value)}
            placeholder="SteamID64 ou link do perfil (se já ligou no Vyron Steam, deixe vazio)"
            aria-label="SteamID64 ou link do perfil Steam"
            className="cx-input"
          />
        )}
        <div className="cx-actions">
          {!installed && (
            <a href={platform.downloadUrl} target="_blank" rel="noreferrer" data-pad-first className="cx-button cx-button-main">
              Baixar o {platform.app}
              <ExternalLink className="size-4" aria-hidden="true" />
            </a>
          )}
          <button
            type="button"
            data-pad-first={installed ? "" : undefined}
            aria-disabled={busy || real.scanning || undefined}
            onClick={() => void (installed ? connect() : (real.onRescan(), connect()))}
            className={cn("cx-button", installed ? "cx-button-main" : "cx-button-soft")}
          >
            {(busy || real.scanning) && <LoaderCircle className="cx-spin size-4" aria-hidden="true" />}
            <span>{busy || real.scanning ? "Procurando neste PC…" : installed ? `Conectar ${platform.name}` : "Já instalei"}</span>
          </button>
        </div>
        {real.steamNote && platform.id === "steam" && <p className="cx-note">{real.steamNote}</p>}
      </div>
      <ul className="cx-shelf" data-busy={busy ? "" : undefined} aria-hidden="true">
        {show?.games.slice(0, 7).map((item, index) => (
          <li key={item.id} style={{ "--cx-i": index } as CSSProperties}>
            {busy && <Image cover src={item.cover} alt="" draggable={false} onError={hideBroken} />}
          </li>
        ))}
      </ul>
    </>
  );
}

function LibraryReal({ platform, real }: { platform: PlatformInfo; real: RealPlatform }) {
  const play = async (item: RealStoreGame, installed: boolean) => {
    if (!installed) {
      window.open(`https://store.steampowered.com/app/${item.id}`, "_blank", "noreferrer");
      return;
    }
    try {
      await storesBridge()?.launchGame(platform.id, item.id);
      toast(`Abrindo ${item.title}`);
    } catch (error) {
      toast(`Não consegui abrir ${item.title}`, {
        description: error instanceof Error ? error.message : "Tente pelo app oficial.",
      });
    }
  };
  const shelves = [
    { title: "Prontos para jogar", games: real.installed, installed: true },
    { title: "Na sua conta", games: real.account, installed: false },
  ].filter((shelf) => shelf.games.length > 0);
  const total = real.installed.length + real.account.length;
  return (
    <>
      <div className="cx-head">
        <Image src={storeIcon(platform.id)} alt="" priority className="cx-logo cx-logo-small" />
        <div className="min-w-0 flex-1">
          <h1 className="cx-title cx-title-small">{platform.name}</h1>
          <p className="cx-count">
            <Check className="size-4 text-emerald-400" strokeWidth={3} aria-hidden="true" />
            {total} {total === 1 ? "jogo" : "jogos"}, {real.installed.length} instalados neste PC
          </p>
        </div>
        <div className="cx-actions">
          <button type="button" onClick={real.onRescan} className="cx-button cx-button-soft">
            {real.scanning ? "Procurando…" : "Atualizar"}
          </button>
          <button
            type="button"
            onClick={async () => {
              try { await storesBridge()?.openApp(platform.id); }
              catch (error) { toast(error instanceof Error ? error.message : "Não consegui abrir o app."); }
            }}
            className="cx-button cx-button-soft"
          >
            Abrir o app
          </button>
          <button type="button" onClick={real.onDisconnect} className="cx-button cx-button-plain">
            Desconectar
          </button>
        </div>
      </div>
      <div className="cx-library">
        {shelves.length === 0 && (
          <p className="cx-note">{platform.emptyText}</p>
        )}
        {shelves.map((shelf) => (
          <section key={shelf.title} aria-label={shelf.title}>
            <h2 className="cx-shelf-title">{shelf.title}</h2>
            <ul className="cx-games">
              {shelf.games.map((item, index) => (
                <li key={item.id} className="cx-game" style={{ "--cx-i": index } as CSSProperties}>
                  <button
                    type="button"
                    data-pad-first={index === 0 ? "" : undefined}
                    aria-label={`${shelf.installed ? "Jogar" : "Instalar"} ${item.title}`}
                    onClick={() => void play(item, shelf.installed)}
                    data-installed={shelf.installed ? "" : undefined}
                    className="cx-cover"
                  >
                    <CoverCase title={item.title} console="PC" />
                    {item.cover && <Image cover fill src={item.cover} alt="" draggable={false} onError={hideBroken} />}
                    <span className="cx-cover-action">
                      {shelf.installed
                        ? <Play className="size-4 fill-current" strokeWidth={0} aria-hidden="true" />
                        : <Download className="size-4" strokeWidth={2.5} aria-hidden="true" />}
                      {shelf.installed ? "Jogar" : "Instalar"}
                    </span>
                  </button>
                  <p className="cx-game-title" title={item.title}>{item.title}</p>
                </li>
              ))}
            </ul>
          </section>
        ))}
        {real.steamNote && platform.id === "steam" && <p className="cx-note">{real.steamNote}</p>}
      </div>
    </>
  );
}

export function PlatformScreen({
  platform,
  installedIds,
  onBack,
  onConnect,
  onDisconnect,
  onInstall,
  real,
}: {
  platform: PlatformInfo;
  /** Desktop: dados reais do PC. Ausente na web (simulação). */
  real?: RealPlatform | undefined;
  /** Jogos instalados; sem a loja conectada, undefined. */
  installedIds: string[] | undefined;
  onBack: () => void;
  onConnect: () => void;
  onDisconnect: () => void;
  onInstall: (gameId: string) => void;
}) {
  const show = STORE_SHOWS[platform.id];
  const connected = real ? real.connected : installedIds !== undefined;

  const ready = () => {
    onConnect();
    toast(platform.state === "connect" ? `${platform.name} conectada` : `${platform.name} pronto`, {
      description:
        platform.state === "connect"
          ? `Simulação: no app Windows o login abre no site ${show?.of ?? "da loja"}.`
          : "Simulação: no app Windows ele procura os jogos de verdade.",
    });
  };

  return (
    <div
      className="cx-screen"
      data-connected={connected ? "" : undefined}
      style={{ "--cx": platform.glow, "--cx-focus": show?.focus } as CSSProperties}
    >
      <div aria-hidden="true" className="cx-backdrop">
        {show && <img src={show.art} alt="" draggable={false} onError={hideBroken} />}
      </div>
      <button type="button" onClick={onBack} className="cx-back">
        <ArrowLeft className="size-4" aria-hidden="true" />
        Conexões
      </button>
      {real ? (
        real.connected ? (
          <LibraryReal platform={platform} real={real} />
        ) : (
          <WaitingReal platform={platform} real={real} />
        )
      ) : connected ? (
        <Library
          platform={platform}
          installedIds={installedIds ?? []}
          onInstall={(gameId) => {
            onInstall(gameId);
            const title = show?.games.find((item) => item.id === gameId)?.title;
            toast(`${title} instalado`, {
              description: "Simulação: no app Windows ele baixa de verdade.",
            });
          }}
          onDisconnect={onDisconnect}
        />
      ) : (
        <Waiting platform={platform} onReady={ready} />
      )}
    </div>
  );
}
