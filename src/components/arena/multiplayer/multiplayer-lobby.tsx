import { useEffect, useState } from "react";
import { ArrowRight, Bell, Gem, Lock, Play, RefreshCw } from "lucide-react";
import { loadInstalledGames } from "@/lib/installed-games";
import { cn } from "@/lib/utils";
import { GameArt, roomArt, type RoomArt } from "./living-room";

export type LobbyRoom = {
  id: string;
  name?: string;
  host: string;
  tag: string;
  game: string;
  cover: string;
  players: number;
  max: number;
  private: boolean;
};

const CODE_LENGTH = 6;

/**
 * Entrada do Multiplayer: abrir a sua sala, entrar com código ou escolher
 * uma sala aberta. Os lugares e os amigos só aparecem dentro da sala.
 */
export function MultiplayerLobby<Room extends LobbyRoom>({
  rooms,
  refreshing,
  onRefresh,
  onOpenRoom,
  onJoin,
  code,
  codeError,
  onCodeChange,
  onSubmitCode,
  onTutorial,
  onSimulateInvite,
}: {
  rooms: Room[];
  refreshing: boolean;
  onRefresh: () => void;
  onOpenRoom: () => void;
  onJoin: (room: Room) => void;
  code: string;
  codeError: boolean;
  onCodeChange: (code: string) => void;
  onSubmitCode: () => void;
  onTutorial: () => void;
  onSimulateInvite: () => void;
}) {
  // Só depois de montar: a lista de jogos mora no navegador.
  const [lastArt, setLastArt] = useState<RoomArt | null>(null);
  useEffect(() => {
    const last = loadInstalledGames()
      .slice()
      .sort((a, b) => (b.lastPlayedAt ?? "").localeCompare(a.lastPlayedAt ?? ""))[0];
    const art = last && roomArt(last);
    if (art?.wide) setLastArt(art);
  }, []);

  return (
    <div className="mp-lobby">
      <header className="mp-lobby-head">
        <div>
          <h1 className="mp-title">Multiplayer</h1>
          <p className="mp-lead">Seu sofá, com os amigos de qualquer lugar.</p>
        </div>
        <div className="flex items-center gap-3">
          <button type="button" onClick={onSimulateInvite} className="mp-pill mp-pill-quiet">
            <Bell className="size-3.5" aria-hidden="true" />
            Simular convite
          </button>
          <button type="button" onClick={onTutorial} className="mp-pill">
            <span className="flex size-7 items-center justify-center rounded-full bg-primary">
              <Play className="size-3 fill-current" aria-hidden="true" />
            </span>
            Tutorial <span className="text-xs font-medium text-white/60">1 min</span>
          </button>
        </div>
      </header>

      <div className="mp-start">
        <section className="mp-panel">
          {lastArt && (
            <div className="mp-panel-art" aria-hidden="true">
              <GameArt art={lastArt} />
            </div>
          )}
          <h2 className="mp-panel-title">Abra sua sala</h2>
          <p className="mp-panel-text">
            Até 3 amigos jogam no seu PC, cada um com o controle dele.
          </p>
          <button type="button" data-pad-first onClick={onOpenRoom} className="mp-cta">
            Abrir sala
            <span className="mp-cta-tag">
              <Gem className="size-3" aria-hidden="true" />
              Comfort
            </span>
          </button>
        </section>

        <form
          className="mp-panel mp-code"
          data-error={codeError || undefined}
          onSubmit={(event) => {
            event.preventDefault();
            onSubmitCode();
          }}
        >
          <label htmlFor="room-code" className="mp-code-title">
            Tem um código?
          </label>
          <div className="mp-slots">
            {Array.from({ length: CODE_LENGTH }, (_, i) => (
              <span
                key={i}
                aria-hidden="true"
                className="mp-slot"
                data-filled={code[i] ? "" : undefined}
                data-next={i === Math.min(code.length, CODE_LENGTH - 1) ? "" : undefined}
              >
                {code[i]}
              </span>
            ))}
            <input
              id="room-code"
              value={code}
              onChange={(event) =>
                onCodeChange(
                  event.target.value
                    .toUpperCase()
                    .replace(/[^A-Z]/g, "")
                    .slice(0, CODE_LENGTH),
                )
              }
              maxLength={CODE_LENGTH}
              autoComplete="off"
              spellCheck={false}
              aria-invalid={codeError}
              className="mp-code-input"
            />
          </div>
          <button
            type="submit"
            className={cn("mp-cta mp-code-go", code.length < CODE_LENGTH && "mp-cta-quiet")}
          >
            Entrar com código
            <ArrowRight className="size-4" aria-hidden="true" />
          </button>
          {codeError && (
            <p role="alert" className="mp-code-error">
              O código tem 6 letras.
            </p>
          )}
        </form>
      </div>

      <section>
        <h2 className="mp-rooms-title">
          Salas abertas
          <button
            type="button"
            aria-label="Atualizar salas"
            aria-busy={refreshing}
            onClick={onRefresh}
            className="flex size-8 items-center justify-center rounded-full text-white/60 transition hover:bg-white/10 hover:text-white"
          >
            <RefreshCw className={cn("size-4", refreshing && "mp-spin")} aria-hidden="true" />
          </button>
        </h2>
        {rooms.length === 0 ? (
          <p className="mt-4 text-sm text-white/60">Nenhuma sala aberta agora.</p>
        ) : (
          <ul className="mp-rooms">
            {rooms.map((room) => {
              const full = room.players >= room.max;
              const name = room.name ?? `Sala de ${room.host}`;
              return (
                <li key={room.id} className="mp-room-card" data-full={full || undefined}>
                  <div className="mp-room-art" aria-hidden="true">
                    <GameArt art={roomArt({ title: room.game, cover: room.cover })} />
                  </div>
                  <div className="min-w-0">
                    <p className="mp-room-name">{name}</p>
                    <p className="mp-room-game">{room.game}</p>
                    <p className="mp-room-info">
                      {room.private ? (
                        <Lock className="size-3.5 shrink-0" aria-hidden="true" />
                      ) : (
                        <span
                          className="size-2 shrink-0 rounded-full bg-sky-400"
                          aria-hidden="true"
                        />
                      )}
                      {room.private ? "Privada" : "Pública"} · {room.players} de {room.max}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={full}
                    aria-label={full ? `${name}, cheia` : `Entrar na ${name}`}
                    onClick={() => onJoin(room)}
                    className="mp-cta"
                  >
                    {full ? "Cheia" : "Entrar"}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
