import { useEffect, useRef, useState } from "react";
import { Check, Heart, LoaderCircle, Play, Plus, RotateCcw } from "lucide-react";
import Image from "@/components/arena/image";
import { GameArt, hideBroken } from "@/components/arena/multiplayer/living-room";
import type { ProfileIdentity } from "@/lib/profile";
import { VYRON_STEAM_PRICE } from "@/lib/vyron-steam";
import { daysAgo, hoursLabel, type SteamGame } from "./steam-games";

export type SteamSettings = { sounds: boolean; light: boolean };

/** A arte do jogo em destaque atrás de tudo, trocando sem piscar. */
export function Backdrop({ game }: { game: SteamGame | undefined }) {
  const count = useRef(0);
  const [stack, setStack] = useState<{ key: number; game: SteamGame }[]>([]);
  useEffect(() => {
    if (!game) return;
    count.current += 1;
    const next = { key: count.current, game };
    // A de baixo fica até a nova terminar de aparecer.
    setStack((current) => [...current.slice(-1), next]);
  }, [game]);
  return (
    <div className="sg-back" aria-hidden="true">
      {stack.map((layer) => (
        <div key={layer.key}>
          <GameArt art={layer.game.art} />
        </div>
      ))}
    </div>
  );
}

export function HomePage({
  game,
  recent,
  heading = "Jogados por último",
  onFeature,
  onPlay,
  onOpen,
}: {
  game: SteamGame;
  /** Adicionados primeiro, depois os jogados por último. */
  recent: readonly SteamGame[];
  heading?: string;
  onFeature: (game: SteamGame) => void;
  onPlay: (game: SteamGame) => void;
  onOpen: (game: SteamGame) => void;
}) {
  /** Já estava em destaque quando o clique começou: aí o clique abre. */
  const wasOn = useRef(false);
  return (
    <div className="sg-home">
      <div key={game.id} className="sg-home-text">
        <h1>{game.title}</h1>
        {game.line ? <p>{game.line}</p> : null}
        <p className="sg-home-facts">
          {game.sessions.length > 0
            ? `Última vez ${daysAgo(game.sessions[0])}, ${hoursLabel(game.hours)} no total`
            : game.hours > 0
              ? `${hoursLabel(game.hours)} no total`
              : "Nunca aberto · pronto pra jogar"}
        </p>
      </div>
      <div className="sg-actions">
        <button
          type="button"
          data-pad-first=""
          className="sg-button sg-button-main"
          onClick={() => onPlay(game)}
        >
          <Play className="size-5 fill-current" aria-hidden="true" />
          {game.sessions.length > 0 || game.hours > 0 ? "Continuar" : "Jogar"}
        </button>
        <button type="button" className="sg-button" onClick={() => onOpen(game)}>
          Ver o jogo
        </button>
      </div>
      <h2>{heading}</h2>
      <ul
        className="sg-rail"
        onKeyDown={(event) => {
          // Embaixo não tem mais nada: a seta não pode pular pro menu.
          if (event.key === "ArrowDown") event.preventDefault();
        }}
      >
        {recent.map((item) => (
          <li key={item.id}>
            <button
              type="button"
              aria-label={item.title}
              aria-pressed={item.id === game.id}
              onPointerDown={() => {
                wasOn.current = item.id === game.id;
              }}
              onClick={(event) =>
                event.detail === 0 || wasOn.current ? onOpen(item) : onFeature(item)
              }
              onFocus={() => onFeature(item)}
            >
              <span>{item.title}</span>
              <Image
                cover
                containWide
                priority
                src={item.cover}
                fallbacks={item.coverFallbacks}
                alt=""
                draggable={false}
                onError={hideBroken}
              />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Jogos em que o pacote só se aplica depois de instalar. */
const APPLY_AFTER_INSTALL = new Set([
  3768760,
  752590,
  33230,
  3751950,
  48190,
  208480,
  3035570,
  812140,
  582160,
  201870,
  311560,
  3159330,
  368500,
  289650,
  2208920,
  2840770,
  2358720,
  42700,
  202970,
  311210,
  209160,
  3321460,
  371660,
  1506830,
  12100,
  1547000,
  3240220,
  1546990,
  990080,
  1426210,
  2215200,
  234140,
  1971870,
  1222680,
  2638890,
  4115450,
  3357650,
  1144200,
  2668510,
  1174180,
  3764200,
  3489700,
  2172010,
  447040,
]);

/** Jogos online: botão "ativar online" ao lado do Adicionar. */
const ACTIVATE_ONLINE = new Set([
  108600,
  739630,
  1020790,
  1144200,
  1243830,
  1245620,
  1272080,
  1326470,
  1372110,
  1374490,
  1392860,
  1426210,
  2129530,
  2424420,
  2679100,
  2827200,
  2868840,
  3097560,
  3376250,
  3722330,
  3949040,
  4001890,
  4121170,
  4450620,
  4656000,
  4704690,
]);

/** Jogo que a pessoa não tem: Adicionar põe na biblioteca local. */
export function StoreList({
  games,
  wishes,
  inLibrary = [],
  onWish,
  onAdd,
}: {
  games: readonly SteamGame[];
  wishes: readonly string[];
  /** Ids que já estão na biblioteca: o botão fica "Adicionado" pra sempre. */
  inLibrary?: readonly string[];
  onWish: (game: SteamGame) => void;
  onAdd: (game: SteamGame) => void;
}) {
  const [applied, setApplied] = useState<readonly number[]>([]);
  const [applying, setApplying] = useState<readonly number[]>([]);
  const [online, setOnline] = useState<readonly number[]>([]);
  const [activating, setActivating] = useState<readonly number[]>([]);
  // O botão muda na hora do clique; o jogo só sai da lista depois de
  // mostrar "Adicionado", senão o card some sem dar retorno nenhum.
  const [adding, setAdding] = useState<readonly string[]>([]);
  const [justAdded, setJustAdded] = useState<readonly string[]>([]);
  // Quem já está na biblioteca continua "Adicionado" ao trocar de aba e
  // voltar: o estado vem da biblioteca, não só deste card montado.
  const isAdded = (game: SteamGame) =>
    justAdded.includes(game.id) || inLibrary.includes(game.id);
  const add = (game: SteamGame) => {
    if (adding.includes(game.id) || isAdded(game)) return;
    setAdding((current) => [...current, game.id]);
    window.setTimeout(() => {
      setAdding((current) => current.filter((id) => id !== game.id));
      setJustAdded((current) => [...current, game.id]);
      window.setTimeout(() => onAdd(game), 900);
    }, 500);
  };
  useEffect(() => {
    try {
      const saved: unknown = JSON.parse(
        window.localStorage.getItem("vyron.steam.applied.v1") ?? "[]",
      );
      if (Array.isArray(saved)) {
        setApplied(saved.filter((app): app is number => typeof app === "number"));
      }
    } catch {}
    try {
      const savedOnline: unknown = JSON.parse(
        window.localStorage.getItem("vyron.steam.online.v1") ?? "[]",
      );
      if (Array.isArray(savedOnline)) {
        setOnline(savedOnline.filter((app): app is number => typeof app === "number"));
      }
    } catch {}
  }, []);
  const activateOnline = (game: SteamGame) => {
    if (activating.includes(game.app)) return;
    if (online.includes(game.app)) {
      const next = online.filter((app) => app !== game.app);
      setOnline(next);
      try { window.localStorage.setItem("vyron.steam.online.v1", JSON.stringify(next)); } catch {}
      return;
    }
    setActivating((current) => [...current, game.app]);
    window.setTimeout(() => {
      setActivating((current) => current.filter((app) => app !== game.app));
      setOnline((current) => {
        const next = current.includes(game.app) ? current : [...current, game.app];
        try { window.localStorage.setItem("vyron.steam.online.v1", JSON.stringify(next)); } catch {}
        return next;
      });
    }, 900);
  };
  const apply = (game: SteamGame) => {
    if (applying.includes(game.app)) return;
    if (applied.includes(game.app)) {
      const next = applied.filter((app) => app !== game.app);
      setApplied(next);
      try { window.localStorage.setItem("vyron.steam.applied.v1", JSON.stringify(next)); } catch {}
      return;
    }
    setApplying((current) => [...current, game.app]);
    window.setTimeout(() => {
      setApplying((current) => current.filter((app) => app !== game.app));
      setApplied((current) => {
        const next = current.includes(game.app) ? current : [...current, game.app];
        try { window.localStorage.setItem("vyron.steam.applied.v1", JSON.stringify(next)); } catch {}
        return next;
      });
    }, 900);
  };
  return (
    <ul className="sg-shop">
      {games.map((game, index) => (
        <li key={game.id}>
          <div aria-hidden="true">
            <GameArt art={game.art} />
          </div>
          <h3>{game.title}</h3>
          <div className="sg-actions">
            <button
              type="button"
              className="sg-button sg-button-main"
              data-pad-first={index === 0 ? "" : undefined}
              data-adding={adding.includes(game.id) ? "" : undefined}
              data-added={isAdded(game) ? "" : undefined}
              disabled={adding.includes(game.id) || isAdded(game)}
              aria-live="polite"
              aria-label={
                isAdded(game)
                  ? `${game.title} adicionado à biblioteca`
                  : adding.includes(game.id)
                    ? `Adicionando ${game.title} à biblioteca`
                    : `Adicionar ${game.title} à biblioteca`
              }
              onClick={() => add(game)}
            >
              {isAdded(game) ? (
                <Check className="size-4" aria-hidden="true" />
              ) : adding.includes(game.id) ? (
                <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <Plus className="size-4" aria-hidden="true" />
              )}
              {isAdded(game)
                ? "Adicionado"
                : adding.includes(game.id)
                  ? "Adicionando…"
                  : "Adicionar"}
            </button>
            {APPLY_AFTER_INSTALL.has(game.app) && (
              <button
                type="button"
                className="sg-apply-badge"
                data-applied={applied.includes(game.app) ? "" : undefined}
                aria-pressed={applied.includes(game.app)}
                aria-label={
                  applied.includes(game.app)
                    ? `${game.title}: aplicado. Aperte pra desfazer`
                    : `Aplicar ${game.title} após instalar`
                }
                disabled={applying.includes(game.app)}
                onClick={() => apply(game)}
              >
                {applied.includes(game.app) && <Check className="size-4" aria-hidden="true" />}
                {applying.includes(game.app)
                  ? "Aplicando…"
                  : applied.includes(game.app)
                    ? "Aplicado"
                    : "aplique após instalar"}
              </button>
            )}
            {ACTIVATE_ONLINE.has(game.app) && (
              <button
                type="button"
                className="sg-apply-badge sg-online-badge"
                data-applied={online.includes(game.app) ? "" : undefined}
                aria-pressed={online.includes(game.app)}
                aria-label={
                  online.includes(game.app)
                    ? `${game.title}: online ativado. Aperte pra desativar`
                    : `Ativar online de ${game.title}`
                }
                disabled={activating.includes(game.app)}
                onClick={() => activateOnline(game)}
              >
                {online.includes(game.app) && <Check className="size-4" aria-hidden="true" />}
                {activating.includes(game.app)
                  ? "Ativando…"
                  : online.includes(game.app)
                    ? "Online ativado"
                    : "ativar online"}
              </button>
            )}
            <button
              type="button"
              className="sg-round sg-love"
              aria-label={`Quero este: ${game.title}`}
              aria-pressed={wishes.includes(game.id)}
              onClick={() => onWish(game)}
            >
              <Heart className="size-5" aria-hidden="true" />
            </button>
          </div>
        </li>
      ))}
    </ul>
  );
}

export function AccountPage({
  me,
  games,
  removed,
  connected = false,
}: {
  me: ProfileIdentity;
  games: readonly SteamGame[];
  removed: number;
  connected?: boolean;
}) {
  const hours = games.reduce((sum, game) => sum + game.hours, 0);
  const complete = games.filter((game) => game.total > 1 && game.got === game.total).length;
  return (
    <div className="sg-page">
      <div className="sg-me">
        <i aria-hidden="true">
          {me.avatar ? <img src={me.avatar} alt="" onError={hideBroken} /> : me.initial}
        </i>
        <div>
          <h2>{me.name}</h2>
          <p>Vyron Steam ativo. {VYRON_STEAM_PRICE} pagos uma vez, sem mensalidade.</p>
        </div>
      </div>
      <dl className="sg-numbers">
        <div>
          <dd>{games.length}</dd>
          <dt>jogos na biblioteca</dt>
        </div>
        <div>
          <dd>{hours.toLocaleString("pt-BR")}</dd>
          <dt>horas jogadas</dt>
        </div>
        <div>
          <dd>{complete}</dd>
          <dt>com todas as conquistas</dt>
        </div>
        <div>
          <dd>{removed}</dd>
          <dt>{removed === 1 ? "removido" : "removidos"}</dt>
        </div>
      </dl>
      <p className="sg-fine">
        {connected
          ? "Jogos e horas da sua conta da Steam. Steam é marca da Valve, sem ligação com o Vyron."
          : "Biblioteca de exemplo. Cole seu SteamID na Biblioteca e aqui entram os jogos da sua conta da Steam, com as suas horas. Steam é marca da Valve, sem ligação com o Vyron."}
      </p>
    </div>
  );
}

export function SettingsPage({
  settings,
  onChange,
  removed,
  onRestoreAll,
}: {
  settings: SteamSettings;
  onChange: (key: keyof SteamSettings, value: boolean) => void;
  removed: number;
  onRestoreAll: () => void;
}) {
  const rows: [keyof SteamSettings, string, string][] = [
    ["sounds", "Sons", "O vidro quebrando ao remover, os cliques e o sorteio."],
    ["light", "Luz do jogo", "A tela acende com a arte e a cor do jogo em destaque."],
  ];
  return (
    <div className="sg-page">
      {rows.map(([key, title, text], index) => (
        <label key={key} className="sg-setting">
          <span>
            <b>{title}</b>
            <small>{text}</small>
          </span>
          <input
            type="checkbox"
            role="switch"
            data-pad-first={index === 0 ? "" : undefined}
            checked={settings[key]}
            onChange={(event) => onChange(key, event.target.checked)}
          />
        </label>
      ))}
      <div className="sg-setting">
        <span>
          <b>Jogos removidos</b>
          <small>
            {removed === 0
              ? "Nenhum. Tudo o que você tem na Steam está na biblioteca."
              : `${removed} fora da biblioteca. Eles continuam na sua conta da Steam.`}
          </small>
        </span>
        {removed > 0 && (
          <button type="button" className="sg-button" onClick={onRestoreAll}>
            <RotateCcw className="size-4" aria-hidden="true" />
            Devolver todos
          </button>
        )}
      </div>
    </div>
  );
}

const TIPS: readonly (readonly [string, string])[] = [
  [
    "Pra achar um jogo",
    "Comece a digitar, em qualquer aba. Iniciais também valem: “rdr” acha Red Dead Redemption.",
  ],
  [
    "Pra remover um jogo",
    "Passe o mouse na capa e clique na lixeira. Ele sai só daqui: continua na sua conta da Steam.",
  ],
  [
    "Pra trazer de volta",
    "Aperte Ctrl+Z ou clique em Desfazer. Depois disso, ele fica em Removidos, na Biblioteca.",
  ],
  [
    "Pra arrumar vários de uma vez",
    "Clique em Organizar, marque as capas e escolha entre favoritar e remover.",
  ],
  [
    "Pra quando não souber o que jogar",
    "Clique em Sortear. Vale o filtro que estiver ligado: em Nunca abri, só sai jogo novo.",
  ],
];

export function HelpPage() {
  return (
    <dl className="sg-page sg-tips">
      {TIPS.map(([title, text]) => (
        <div key={title}>
          <dt>{title}</dt>
          <dd>{text}</dd>
        </div>
      ))}
    </dl>
  );
}
