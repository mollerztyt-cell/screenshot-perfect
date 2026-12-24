import { useEffect, useState, type CSSProperties } from "react";
import { Check, Copy, UserPlus, X } from "lucide-react";
import { toast } from "sonner";
import { GameArt, hideBroken, roomArt } from "@/components/arena/multiplayer/living-room";
import { IdentityAvatar } from "@/components/arena/identity-avatar";
import type { FriendProfile } from "@/lib/friends";
import type { PresencePerson } from "@/lib/presence";
import { useProfileIdentity } from "@/lib/profile";
import { cn } from "@/lib/utils";
import { loadMotto, saveMotto, showOf, statusOf } from "./friend-data";
import "./friends.css";

const AVATAR_COLORS = [
  ["#8b5cf6", "#5b21b6"],
  ["#3b82f6", "#1e3a8a"],
  ["#10b981", "#065f46"],
  ["#f59e0b", "#9a3412"],
  ["#f43f5e", "#881337"],
  ["#06b6d4", "#155e75"],
  ["#ec4899", "#831843"],
  ["#84cc16", "#3f6212"],
] as const;

/** Bolinha com a inicial. Cada pessoa tem sempre a mesma cor. */
export function FriendAvatar({ profile, size = 44 }: { profile: FriendProfile; size?: number }) {
  let hash = 0;
  for (const letter of profile.id) hash = (hash * 37 + letter.charCodeAt(0)) >>> 0;
  const [from, to] = AVATAR_COLORS[hash % AVATAR_COLORS.length] ?? AVATAR_COLORS[0];
  return (
    <span
      aria-hidden="true"
      className="fr-avatar"
      data-online={profile.online ? "" : undefined}
      style={{ "--fr-size": `${size}px`, "--fr-from": from, "--fr-to": to } as CSSProperties}
    >
      {[...profile.name][0]?.toUpperCase()}
    </span>
  );
}

/**
 * Pilha de avatares de quem está on-line agora (Presence de verdade).
 * Sem ninguém no canal, não aparece nada — nada de gente inventada.
 */
export function OnlineAvatarStack({
  people,
  max = 6,
}: {
  people: readonly PresencePerson[];
  max?: number;
}) {
  if (people.length === 0) return null;
  const shown = people.slice(0, max);
  const extra = people.length - shown.length;
  const label =
    people.length === 1 ? `${people[0]!.name} on-line agora` : `${people.length} on-line agora`;
  return (
    <div className="fr-stack" role="img" aria-label={label} title={label}>
      {shown.map((person) => (
        <FriendAvatar
          key={person.userId}
          size={34}
          profile={{
            id: person.handle,
            name: person.name,
            tag: person.tag,
            online: true,
          }}
        />
      ))}
      {extra > 0 && <span className="fr-stack-more">+{extra}</span>}
      <span className="fr-stack-label">
        {people.length === 1 ? "1 on-line" : `${people.length} on-line`}
      </span>
    </div>
  );
}

export function FriendName({ profile }: { profile: FriendProfile }) {
  return (
    <span className="fr-name">
      {profile.name}
      <small>#{profile.tag}</small>
    </span>
  );
}

/** A arte do jogo de alguém, preenchendo o quadro. */
export function ProfileArt({ profile }: { profile: FriendProfile }) {
  const show = showOf(profile);
  if (!show) return null;
  return (
    <span
      className="fr-art"
      aria-hidden="true"
      style={{ "--fr-focus": show.focus ?? "50%" } as CSSProperties}
    >
      <GameArt art={roomArt(show.game)} />
    </span>
  );
}

const MOTTO_MAX = 60;

/** O cartão da pessoa: o nome#tag pra passar adiante e a frase dela. */
export function MyCard() {
  const me = useProfileIdentity();
  const [motto, setMotto] = useState("");
  const [copied, setCopied] = useState(false);
  const handle = `${me.name}#${me.tag}`;

  useEffect(() => setMotto(loadMotto()), []);
  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 1800);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(handle);
      setCopied(true);
    } catch {
      toast("Não deu pra copiar", { description: `Seu nome é ${handle}.` });
    }
  };

  return (
    <section className="fr-me" aria-label="Seu cartão">
      <IdentityAvatar
        identity={me}
        comfortBadge="sm"
        className="size-14 bg-[#2b3c93] text-xl font-black text-white"
      />
      <div className="min-w-0 flex-1">
        <button type="button" className="fr-handle" onClick={() => void copy()}>
          <span className="fr-name">
            {me.name}
            <small>#{me.tag}</small>
          </span>
          {copied ? (
            <Check className="size-4 text-emerald-400" strokeWidth={3} aria-hidden="true" />
          ) : (
            <Copy className="size-4" aria-hidden="true" />
          )}
          <span className="sr-only">{copied ? "Copiado" : "Copiar seu nome"}</span>
        </button>
        <label className="sr-only" htmlFor="my-motto">
          Sua frase
        </label>
        <input
          id="my-motto"
          value={motto}
          maxLength={MOTTO_MAX}
          placeholder="Escreva sua frase"
          autoComplete="off"
          onChange={(event) => setMotto(event.target.value)}
          onBlur={() => saveMotto(motto.trim())}
          onKeyDown={(event) => event.key === "Enter" && event.currentTarget.blur()}
          className="fr-motto-input"
        />
      </div>
    </section>
  );
}

export type Relation = "friend" | "incoming" | "outgoing" | "none";

export type FriendActions = {
  onTalk: (profile: FriendProfile) => void;
  onAdd: (profile: FriendProfile) => void;
  onAccept: (profile: FriendProfile) => void;
};

/** A ação certa pra cada pessoa: conversar, adicionar, aceitar ou esperar. */
function relationAction(relation: Relation, actions: FriendActions) {
  if (relation === "friend") return { label: "Conversar", run: actions.onTalk };
  if (relation === "incoming") return { label: "Aceitar pedido", run: actions.onAccept };
  if (relation === "none") return { label: "Adicionar", run: actions.onAdd };
  return { label: "Pedido enviado", run: undefined };
}

export function RelationButton({
  profile,
  relation,
  actions,
  className,
}: {
  profile: FriendProfile;
  relation: Relation;
  actions: FriendActions;
  className?: string;
}) {
  const { label, run } = relationAction(relation, actions);
  return (
    <button
      type="button"
      aria-disabled={!run || undefined}
      aria-label={`${label}: ${profile.name}`}
      onClick={() => run?.(profile)}
      className={cn("fr-button", className, !run && "fr-button-wait")}
    >
      {relation === "none" && <UserPlus className="size-4" aria-hidden="true" />}
      {label}
    </button>
  );
}

/** A tela de quem está jogando: clicar em qualquer lugar dela serve. */
function PlayingScreen({
  profile,
  relation,
  actions,
}: {
  profile: FriendProfile;
  relation: Relation;
  actions: FriendActions;
}) {
  const { label, run } = relationAction(relation, actions);
  return (
    <button
      type="button"
      aria-disabled={!run || undefined}
      aria-label={`${label}: ${profile.name}, jogando ${statusOf(profile)}`}
      onClick={() => run?.(profile)}
      className="fr-screen"
    >
      <ProfileArt profile={profile} />
      <span className="fr-screen-info">
        <FriendAvatar profile={profile} size={52} />
        <span className="min-w-0 flex-1">
          <FriendName profile={profile} />
          <span className="fr-screen-game">
            {statusOf(profile)}, {showOf(profile)?.when}
          </span>
        </span>
        <span className={cn("fr-button", !run && "fr-button-wait")}>
          {relation === "none" && <UserPlus className="size-4" aria-hidden="true" />}
          {label}
        </span>
      </span>
    </button>
  );
}

/** Quem está jogando agora, com a arte do jogo; embaixo, quem saiu há pouco. */
export function NowPlaying({
  people,
  relationOf,
  actions,
  alone,
}: {
  people: readonly FriendProfile[];
  relationOf: (profile: FriendProfile) => Relation;
  actions: FriendActions;
  /** Ainda sem nenhum amigo. */
  alone: boolean;
}) {
  const playing = people.filter((profile) => profile.online && showOf(profile));
  // Quem mandou pedido já está na coluna ao lado.
  const gone = people.filter(
    (profile) => !profile.online && showOf(profile) && relationOf(profile) !== "incoming",
  );
  return (
    <div className="fr-now">
      <div>
        <h2>Jogando agora</h2>
        <p>
          {alone
            ? "Adicione alguém pra conversar e chamar pro jogo."
            : "Seus amigos e quem você pode conhecer."}
        </p>
      </div>
      {playing.length === 0 && (
        <p className="fr-sub">Ninguém jogando agora. Quando um amigo abrir um jogo, ele aparece aqui.</p>
      )}
      <ul className="fr-screens">
        {playing.map((profile) => (
          <li key={profile.id}>
            <PlayingScreen profile={profile} relation={relationOf(profile)} actions={actions} />
          </li>
        ))}
      </ul>
      {gone.length > 0 && (
        <ul className="fr-gone" aria-label="Jogaram há pouco">
          {gone.map((profile) => (
            <li key={profile.id}>
              <span className="fr-gone-art">
                <ProfileArt profile={profile} />
              </span>
              <FriendAvatar profile={profile} size={44} />
              <span className="min-w-0 flex-1">
                <FriendName profile={profile} />
                <span className="fr-sub">{statusOf(profile)}</span>
              </span>
              <RelationButton
                profile={profile}
                relation={relationOf(profile)}
                actions={actions}
                className="fr-button-soft"
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Pedido que chegou: aceitar ou recusar. */
export function RequestCard({
  profile,
  onAccept,
  onDecline,
}: {
  profile: FriendProfile;
  onAccept: () => void;
  onDecline: () => void;
}) {
  return (
    <li className="fr-request">
      <ProfileArt profile={profile} />
      <div className="fr-request-who">
        <FriendAvatar profile={profile} size={48} />
        <span className="min-w-0 flex-1">
          <FriendName profile={profile} />
          <span className="fr-sub">Quer ser seu amigo</span>
        </span>
      </div>
      <div className="fr-request-actions">
        <button
          type="button"
          data-pad-first
          onClick={onAccept}
          aria-label={`Aceitar pedido de ${profile.name}`}
          className="fr-button"
        >
          Aceitar
        </button>
        <button
          type="button"
          onClick={onDecline}
          aria-label={`Recusar pedido de ${profile.name}`}
          className="fr-button fr-button-soft"
        >
          Recusar
        </button>
      </div>
    </li>
  );
}

/** Um amigo na lista, com a capa do que ele está jogando. */
export function FriendRow({
  profile,
  active,
  typing,
  unread,
  last,
  onOpen,
}: {
  profile: FriendProfile;
  active: boolean;
  typing: boolean;
  unread: number;
  last: string | undefined;
  onOpen: () => void;
}) {
  const show = showOf(profile);
  return (
    <li>
      <button
        type="button"
        aria-current={active ? "true" : undefined}
        onClick={onOpen}
        className="fr-row"
        data-online={profile.online ? "" : undefined}
      >
        <FriendAvatar profile={profile} />
        <span className="min-w-0 flex-1">
          <FriendName profile={profile} />
          <span className={cn("fr-sub", (typing || unread > 0) && "fr-sub-new")}>
            {typing ? "digitando…" : unread > 0 ? last : statusOf(profile)}
          </span>
        </span>
        {unread > 0 ? (
          <span className="fr-unread" aria-label={`${unread} não lidas`}>
            {unread}
          </span>
        ) : (
          profile.online &&
          show?.game.cover && (
            <img
              src={show.game.cover}
              alt=""
              className="fr-row-cover"
              draggable={false}
              onError={hideBroken}
            />
          )
        )}
      </button>
    </li>
  );
}

export function SentRow({ profile, onCancel }: { profile: FriendProfile; onCancel: () => void }) {
  return (
    <li className="fr-sent">
      <FriendAvatar profile={profile} size={36} />
      <span className="min-w-0 flex-1">
        <FriendName profile={profile} />
        <span className="fr-sub">Esperando resposta</span>
      </span>
      <button
        type="button"
        aria-label={`Cancelar pedido para ${profile.name}`}
        onClick={onCancel}
        className="fr-icon"
      >
        <X className="size-4" aria-hidden="true" />
      </button>
    </li>
  );
}
