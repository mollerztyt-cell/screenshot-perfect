import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowUp, BellRing, Gamepad2, ShieldCheck, UserMinus, X } from "lucide-react";
import Image from "@/components/arena/image";
import { hideBroken } from "@/components/arena/multiplayer/living-room";
import type { FriendProfile } from "@/lib/friends";
import { loadInstalledGames, type InstalledGame } from "@/lib/installed-games";
import { cn } from "@/lib/utils";
import {
  addMessage,
  friendSound,
  invitedGame,
  showOf,
  simulateAnswer,
  statusOf,
  type ChatMessage,
} from "./friend-data";
import { FriendAvatar, FriendName, ProfileArt } from "./friend-parts";

const TRAY_MAX = 6;
/** O MSN também não deixava chamar a atenção sem parar. */
const NUDGE_REST_MS = 5000;
const SHAKE_MS = 620;

/** A pessoa está usando o controle agora. */
const onPad = () => document.documentElement.hasAttribute("data-pad");

const clock = (at: number) =>
  new Date(at).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });

export function FriendChat({
  profile,
  messages,
  typing,
  draft,
  onDraft,
  onClose,
  onUnfriend,
}: {
  profile: FriendProfile;
  messages: readonly ChatMessage[];
  typing: boolean;
  draft: string;
  onDraft: (text: string) => void;
  onClose: () => void;
  onUnfriend: () => void;
}) {
  const show = showOf(profile);
  const [confirming, setConfirming] = useState(false);
  const [tray, setTray] = useState<InstalledGame[] | null>(null);
  const [resting, setResting] = useState(false);
  const [shaking, setShaking] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inviteRef = useRef<HTMLButtonElement>(null);
  const trayRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // Rola só a conversa, sem arrastar a página junto.
    const list = scrollRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [messages.length, typing, tray]);

  // Pelo controle, o foco entra na conversa e nas capas do convite.
  useEffect(() => {
    if (onPad()) inviteRef.current?.focus({ preventScroll: true });
  }, []);
  const trayOpen = tray !== null;
  useEffect(() => {
    if (!trayOpen || !onPad()) return;
    trayRef.current?.querySelector<HTMLElement>("button, a")?.focus({ preventScroll: true });
  }, [trayOpen]);

  // Chamar a atenção treme a conversa: a de quem manda e a de quem recebe.
  const nudges = messages.filter((message) => message.kind === "nudge").length;
  const seenNudges = useRef(nudges);
  useEffect(() => {
    if (nudges <= seenNudges.current) {
      seenNudges.current = nudges;
      return;
    }
    seenNudges.current = nudges;
    friendSound("nudge");
    setShaking(true);
    const timer = window.setTimeout(() => setShaking(false), SHAKE_MS);
    return () => window.clearTimeout(timer);
  }, [nudges]);

  useEffect(() => {
    if (!resting) return;
    const timer = window.setTimeout(() => setResting(false), NUDGE_REST_MS);
    return () => window.clearTimeout(timer);
  }, [resting]);

  const sendText = () => {
    const text = draft.trim();
    if (!text) return;
    const messageId = addMessage(profile.id, { from: "me", text });
    onDraft("");
    simulateAnswer(profile, { kind: "text", text, messageId });
  };

  const nudge = () => {
    if (resting) return;
    setResting(true);
    const text = `Você acabou de chamar a atenção de ${profile.name}`;
    const messageId = addMessage(profile.id, { from: "me", kind: "nudge", text });
    simulateAnswer(profile, { kind: "nudge", text, messageId });
  };

  const invite = (game: InstalledGame) => {
    setTray(null);
    const text = `Bora jogar ${game.title}?`;
    const messageId = addMessage(profile.id, {
      from: "me",
      kind: "invite",
      text,
      game: { id: game.id, title: game.title, console: game.console, cover: game.cover },
    });
    simulateAnswer(profile, { kind: "invite", text, messageId });
    (onPad() ? inviteRef : inputRef).current?.focus({ preventScroll: true });
  };

  const toggleTray = () => {
    if (tray) return setTray(null);
    const games = loadInstalledGames()
      .slice()
      .sort((a, b) => (b.lastPlayedAt ?? "").localeCompare(a.lastPlayedAt ?? ""));
    setTray(games.slice(0, TRAY_MAX));
  };

  return (
    <section
      className={cn("fr-chat", shaking && "fr-shake")}
      aria-label={`Conversa com ${profile.name}`}
    >
      <header className="fr-chat-head" data-online={profile.online ? "" : undefined}>
        <ProfileArt profile={profile} />
        <div className="fr-chat-tools">
          {confirming ? (
            <>
              <span className="fr-confirm">Desfazer amizade?</span>
              <button type="button" onClick={onUnfriend} className="fr-button fr-button-danger">
                Desfazer
              </button>
              <button
                type="button"
                onClick={() => setConfirming(false)}
                className="fr-button fr-button-soft"
              >
                Cancelar
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                aria-label="Desfazer amizade"
                title="Desfazer amizade"
                onClick={() => setConfirming(true)}
                className="fr-icon"
              >
                <UserMinus className="size-[18px]" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="Fechar conversa"
                title="Fechar conversa"
                onClick={onClose}
                className="fr-icon"
              >
                <X className="size-5" aria-hidden="true" />
              </button>
            </>
          )}
        </div>
        <div className="fr-chat-who">
          <FriendAvatar profile={profile} size={68} />
          <div className="min-w-0 flex-1">
            <h2>
              <FriendName profile={profile} />
            </h2>
            <p>
              {profile.online ? (
                <>
                  Jogando <b>{statusOf(profile)}</b> {show?.when}
                </>
              ) : (
                statusOf(profile)
              )}
            </p>
            {show && <p className="fr-quote">“{show.motto}”</p>}
          </div>
          <button
            ref={inviteRef}
            type="button"
            aria-expanded={trayOpen}
            onClick={toggleTray}
            className="fr-button fr-button-big"
          >
            <Gamepad2 className="size-[18px]" aria-hidden="true" />
            Chamar pra jogar
          </button>
        </div>
      </header>

      <div ref={scrollRef} className="fr-talk">
        {messages.length === 0 && (
          <p className="fr-talk-empty">
            Você e {profile.name} agora são amigos. Mande um oi ou chame pro jogo.
          </p>
        )}
        <ul>
          {messages.map((message, index) => {
            const mine = message.from === "me";
            const game = invitedGame(message);
            const next = messages[index + 1];
            // A hora sai só na última de uma sequência da mesma pessoa.
            const ends =
              !next || next.from !== message.from || clock(next.at) !== clock(message.at);
            if (message.kind === "nudge") {
              return (
                <li key={message.id} className="fr-nudge">
                  <BellRing className="size-4" aria-hidden="true" />
                  {mine ? message.text : `${profile.name} acabou de chamar a sua atenção`}
                </li>
              );
            }
            return (
              <li key={message.id} className="fr-line" data-mine={mine ? "" : undefined}>
                {game ? (
                  <div className="fr-invite">
                    <Image cover src={game.cover} alt="" onError={hideBroken} />
                    <div className="min-w-0">
                      <span className="fr-sub">Convite pra jogar</span>
                      <h3>{game.title}</h3>
                      <span className="fr-sub">{game.console}</span>
                      {message.accepted ? (
                        <Link to="/multiplayer" className="fr-button">
                          Abrir a sala
                        </Link>
                      ) : (
                        <p className="fr-invite-wait">
                          {profile.online
                            ? `Esperando ${profile.name}…`
                            : `${profile.name} vê quando entrar`}
                        </p>
                      )}
                    </div>
                  </div>
                ) : (
                  <p className="fr-bubble">{message.text}</p>
                )}
                {ends && <time className="fr-time">{clock(message.at)}</time>}
              </li>
            );
          })}
          {typing && (
            <li className="fr-line">
              <p className="fr-bubble fr-typing" role="status">
                <span className="sr-only">{profile.name} está digitando</span>
                <i />
                <i />
                <i />
              </p>
            </li>
          )}
        </ul>
      </div>

      {tray && (
        <div ref={trayRef} className="fr-tray" role="group" aria-label="Escolher o jogo do convite">
          <p>Chamar pra qual?</p>
          {tray.length === 0 ? (
            <Link to="/consoles" className="fr-button fr-button-soft">
              Instalar um jogo primeiro
            </Link>
          ) : (
            <ul>
              {tray.map((game) => (
                <li key={game.id}>
                  <button
                    type="button"
                    onClick={() => invite(game)}
                    aria-label={`Chamar pra ${game.title}`}
                  >
                    <Image cover src={game.cover} alt="" onError={hideBroken} draggable={false} />
                    <span>{game.title}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div className="fr-write">
        <div className="fr-field">
          <label htmlFor="friend-message" className="sr-only">
            Mensagem pra {profile.name}
          </label>
          <input
            ref={inputRef}
            id="friend-message"
            value={draft}
            onChange={(event) => onDraft(event.target.value)}
            onKeyDown={(event) => {
              // Enter confirmando acento/composição não envia.
              if (event.key === "Enter" && !event.nativeEvent.isComposing) sendText();
            }}
            autoComplete="off"
            placeholder={`Mensagem pra ${profile.name}`}
          />
          <button
            type="button"
            onClick={nudge}
            aria-disabled={resting || undefined}
            title="Chamar a atenção"
            className="fr-nudge-button"
          >
            <BellRing className="size-4" aria-hidden="true" />
            <span>Chamar a atenção</span>
          </button>
          <button
            type="button"
            aria-label="Enviar mensagem"
            aria-disabled={!draft.trim() || undefined}
            onClick={sendText}
            className="fr-send"
          >
            <ArrowUp className="size-5" aria-hidden="true" />
          </button>
        </div>
        <p className="fr-safe">
          <ShieldCheck className="size-3.5 shrink-0" aria-hidden="true" />A equipe do Vyron pode ler
          as conversas para manter a comunidade segura.
        </p>
      </div>
    </section>
  );
}
