import { createFileRoute, Link } from "@tanstack/react-router";
import { pageHead } from "@/lib/metadata";
export const Route = createFileRoute("/amigos")({
  component: AmigosPage,
  head: () =>
    pageHead("Amigos", "Encontre amigos pelo perfil e acompanhe suas conversas no Vyron."),
});

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowUp,
  Check,
  Gamepad2,
  Search,
  ShieldCheck,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  EXAMPLE_PROFILES,
  acceptOutgoingRequest,
  acceptRequest,
  appendMessage,
  cancelRequest,
  declineRequest,
  sendRequest,
  unfriend,
  updateFriends,
  useFriendsState,
  type FriendProfile,
} from "@/lib/friends";
import { cn } from "@/lib/utils";

const AVATAR_GRADIENTS = [
  "from-violet-500 to-fuchsia-900",
  "from-blue-500 to-indigo-900",
  "from-emerald-500 to-teal-900",
  "from-amber-500 to-orange-900",
  "from-rose-500 to-red-900",
];

function gradientFor(id: string): string {
  let hash = 0;
  for (const ch of id) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return AVATAR_GRADIENTS[hash % AVATAR_GRADIENTS.length];
}

function Avatar({
  profile,
  className = "size-10 text-sm",
}: {
  profile: FriendProfile;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "relative grid shrink-0 place-items-center rounded-full bg-gradient-to-br font-black text-white",
        gradientFor(profile.id),
        className,
      )}
      aria-hidden="true"
    >
      {[...profile.name][0]?.toUpperCase()}
      <span
        className={cn(
          "absolute right-0 bottom-0 size-[30%] min-h-2.5 min-w-2.5 rounded-full ring-2 ring-[#0b0b10]",
          profile.online ? "bg-emerald-400" : "bg-zinc-500",
        )}
      />
    </span>
  );
}

function statusText(profile: FriendProfile): string {
  return profile.online ? profile.activity || "On-line agora" : "Off-line";
}

function NameTag({ profile, className }: { profile: FriendProfile; className?: string }) {
  return (
    <span className={cn("min-w-0 truncate font-extrabold tracking-tight", className)}>
      {profile.name}
      <span className="font-semibold text-muted-foreground">#{profile.tag}</span>
    </span>
  );
}

// Timers da simulação fora do componente: sair da tela (ou remontar) não
// pode matar o aceite e deixar o pedido preso em "Aguardando resposta"
// pra sempre. Um timer por perfil — reenviar reinicia a contagem em vez
// de o timer velho aceitar o pedido novo antes da hora.
const simulatedAcceptTimers = new Map<string, ReturnType<typeof setTimeout>>();

function scheduleSimulatedAccept(profile: FriendProfile) {
  const previous = simulatedAcceptTimers.get(profile.id);
  if (previous) clearTimeout(previous);
  const timer = setTimeout(() => {
    simulatedAcceptTimers.delete(profile.id);
    let accepted = false;
    updateFriends((s) => {
      const next = acceptOutgoingRequest(s, profile.id);
      accepted = next !== s;
      // Não rouba a conversa aberta: quem está conversando (talvez
      // digitando) continua onde estava; o toast avisa do aceite.
      return accepted && s.selectedId && s.selectedId !== profile.id
        ? { ...next, selectedId: s.selectedId }
        : next;
    });
    if (accepted) toast(`${profile.name} aceitou seu pedido de amizade`);
  }, 3000);
  simulatedAcceptTimers.set(profile.id, timer);
}

function AmigosPage() {
  const state = useFriendsState();
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  // Rascunho por amigo: trocar de conversa não apaga o que estava digitado.
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [confirmUnfriend, setConfirmUnfriend] = useState(false);
  const messagesScrollRef = useRef<HTMLDivElement>(null);

  const selected = state.friends.find((f) => f.id === state.selectedId) ?? null;
  const onlineCount = state.friends.filter((f) => f.online).length;
  const messages = selected ? (state.messages[selected.id] ?? []) : [];
  const draft = selected ? (drafts[selected.id] ?? "") : "";
  const setDraft = (text: string) => {
    if (!selected) return;
    setDrafts((d) => ({ ...d, [selected.id]: text }));
  };

  // Pedido pra perfil de exemplo on-line que já estava pendente ao abrir
  // a tela (reload dentro dos 3s, por exemplo) retoma a simulação em vez
  // de ficar aguardando resposta pra sempre. Só agenda quem ainda não
  // tem timer, pra não reiniciar a contagem de quem acabou de enviar.
  useEffect(() => {
    for (const profile of state.outgoing) {
      if (profile.online && !simulatedAcceptTimers.has(profile.id)) {
        scheduleSimulatedAccept(profile);
      }
    }
  }, [state.outgoing]);

  useEffect(() => {
    setConfirmUnfriend(false);
  }, [state.selectedId]);

  useEffect(() => {
    // Rola só a lista de mensagens, sem arrastar a página junto.
    const el = messagesScrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages.length, state.selectedId]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return EXAMPLE_PROFILES.filter((p) =>
      `${p.name}#${p.tag}`.toLowerCase().includes(q),
    );
  }, [query]);

  const relationOf = (profile: FriendProfile) => {
    if (state.friends.some((f) => f.id === profile.id)) return "friend" as const;
    if (state.incoming.some((p) => p.id === profile.id)) return "incoming" as const;
    if (state.outgoing.some((p) => p.id === profile.id)) return "outgoing" as const;
    return "none" as const;
  };

  const send = (profile: FriendProfile) => {
    let sent = false;
    updateFriends((s) => {
      const next = sendRequest(s, profile);
      sent = next !== s;
      return next;
    });
    // Clique duplo / pedido que já existia: sem toast nem timer duplicado.
    if (!sent) return;
    toast(`Pedido enviado para ${profile.name}#${profile.tag}`);
    // Simulação: perfil de exemplo on-line (Nozes, Gacs) aceita sozinho
    // depois de 3 segundos, pra dar pra testar convite e conversa sem
    // contas de verdade. Se cancelar o pedido antes, nada acontece.
    if (profile.online) scheduleSimulatedAccept(profile);
  };

  const accept = (profile: FriendProfile) => {
    let accepted = false;
    updateFriends((s) => {
      const next = acceptRequest(s, profile.id);
      accepted = next !== s;
      return next;
    });
    if (accepted) toast(`Você e ${profile.name} agora são amigos`);
    setSearchOpen(false);
  };

  const sendMessage = () => {
    if (!selected || !draft.trim()) return;
    updateFriends((s) => appendMessage(s, selected.id, draft));
    setDraft("");
  };

  return (
    <div className="flex min-h-full flex-col px-6 pt-8 pb-6 lg:h-dvh lg:px-10">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[42px] leading-none font-extrabold tracking-[-0.03em]">Amigos</h1>
          <p className="mt-2 text-sm font-medium text-muted-foreground">
            {state.friends.length === 0
              ? "Adicione amigos pelo perfil deles."
              : `${state.friends.length} ${state.friends.length === 1 ? "amigo" : "amigos"} · ${onlineCount} on-line`}
          </p>
        </div>
        <div
          className="relative mt-1 w-full max-w-[340px]"
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget)) setSearchOpen(false);
          }}
        >
          <label htmlFor="profile-search" className="sr-only">
            Procurar perfil
          </label>
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            id="profile-search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSearchOpen(true);
            }}
            onFocus={() => setSearchOpen(true)}
            onKeyDown={(e) => {
              if (e.key === "Escape") setSearchOpen(false);
            }}
            placeholder="Procurar perfil"
            className="h-11 w-full rounded-xl border border-white/10 bg-white/[0.04] pr-3 pl-10 text-sm font-semibold placeholder:text-muted-foreground focus:border-violet-400/60 focus:ring-2 focus:ring-violet-500/25 focus:outline-none"
          />
          {searchOpen && query.trim() ? (
            <section
              aria-label="Resultados da busca"
              className="absolute top-full right-0 left-0 z-20 mt-2 overflow-hidden rounded-2xl border border-white/10 bg-[#121218] shadow-2xl shadow-black/60"
            >
              {results.length === 0 ? (
                <p className="p-4 text-sm text-muted-foreground">
                  Nenhum perfil encontrado para “{query.trim()}”. Confira o nome#tag.
                </p>
              ) : (
                <ul className="divide-y divide-white/[0.06]">
                  {results.map((profile) => {
                    const relation = relationOf(profile);
                    return (
                      <li key={profile.id} className="flex items-center gap-3 p-3">
                        <Avatar profile={profile} />
                        <span className="min-w-0 flex-1">
                          <NameTag profile={profile} className="block text-sm" />
                          <span className="block text-xs text-muted-foreground">
                            {statusText(profile)}
                          </span>
                        </span>
                        {relation === "friend" ? (
                          <button
                            type="button"
                            onClick={() => {
                              updateFriends((s) => ({ ...s, selectedId: profile.id }));
                              setQuery("");
                              setSearchOpen(false);
                            }}
                            className="shrink-0 rounded-lg bg-white/10 px-3 py-2 text-xs font-bold hover:bg-white/15"
                          >
                            Conversar
                          </button>
                        ) : relation === "incoming" ? (
                          <button
                            type="button"
                            onClick={() => accept(profile)}
                            className="shrink-0 rounded-lg bg-violet-600 px-3 py-2 text-xs font-bold text-white hover:bg-violet-500"
                          >
                            Aceitar pedido
                          </button>
                        ) : relation === "outgoing" ? (
                          // Só status: cancelar é no X da lista "Pedidos
                          // enviados", não num clique escondido aqui.
                          <button
                            type="button"
                            disabled
                            className="flex shrink-0 cursor-default items-center gap-1 rounded-lg bg-white/10 px-3 py-2 text-xs font-bold text-muted-foreground"
                          >
                            <Check className="size-3.5" aria-hidden="true" />
                            Pedido enviado
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => send(profile)}
                            className="flex shrink-0 items-center gap-1.5 rounded-lg bg-violet-600 px-3 py-2 text-xs font-bold text-white hover:bg-violet-500"
                          >
                            <UserPlus className="size-3.5" aria-hidden="true" />
                            Adicionar amigo
                          </button>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          ) : null}
        </div>
      </header>

      <div className="mt-7 flex min-h-0 flex-1 flex-col gap-6 lg:flex-row">
        <aside className="w-full shrink-0 lg:w-[330px] lg:overflow-y-auto lg:pr-1">
          {state.incoming.length > 0 ? (
            <section aria-label="Pedidos de amizade">
              <p className="mb-3 flex items-center gap-2 px-1 text-sm font-bold text-muted-foreground">
                Pedidos
                <span className="grid min-h-5 min-w-5 place-items-center rounded-full bg-red-500 px-1 text-[11px] font-black text-white">
                  {state.incoming.length}
                </span>
              </p>
              <ul className="space-y-2">
                {state.incoming.map((profile) => (
                  <li
                    key={profile.id}
                    className="flex items-center gap-3 rounded-2xl border border-white/[0.06] bg-white/[0.045] p-3"
                  >
                    <Avatar profile={profile} className="size-11 text-base" />
                    <span className="min-w-0 flex-1">
                      <NameTag profile={profile} className="block text-[15px]" />
                      <span className="block text-xs text-muted-foreground">
                        Quer ser seu amigo
                      </span>
                    </span>
                    <button
                      type="button"
                      aria-label={`Aceitar pedido de ${profile.name}`}
                      onClick={() => accept(profile)}
                      className="grid size-10 shrink-0 place-items-center rounded-xl bg-violet-600 text-white transition hover:bg-violet-500"
                    >
                      <Check className="size-5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Recusar pedido de ${profile.name}`}
                      onClick={() => updateFriends((s) => declineRequest(s, profile.id))}
                      className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/[0.07] text-muted-foreground transition hover:bg-white/[0.12] hover:text-foreground"
                    >
                      <X className="size-5" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <section aria-label="Lista de amigos" className={state.incoming.length ? "mt-6" : ""}>
            <p className="mb-3 px-1 text-sm font-bold text-muted-foreground">
              Amigos <span className="text-foreground">{state.friends.length}</span>
            </p>
            {state.friends.length === 0 ? (
              <div className="flex flex-col items-center gap-3 rounded-2xl border border-white/[0.06] bg-white/[0.035] px-5 py-7 text-center">
                <UserPlus className="size-5 text-muted-foreground" aria-hidden="true" />
                <p className="text-sm leading-relaxed text-muted-foreground">
                  Procure alguém pelo nome#tag lá em cima e clique em{" "}
                  <b className="text-foreground">Adicionar amigo</b>.
                </p>
              </div>
            ) : (
              <ul className="space-y-1.5">
                {state.friends.map((profile) => {
                  const active = profile.id === state.selectedId;
                  const last = state.messages[profile.id]?.at(-1);
                  return (
                    <li key={profile.id}>
                      <button
                        type="button"
                        aria-current={active ? "true" : undefined}
                        onClick={() => {
                          if (profile.id !== state.selectedId) {
                            updateFriends((s) => ({ ...s, selectedId: profile.id }));
                          }
                        }}
                        className={cn(
                          "flex w-full items-center gap-3 rounded-2xl p-3 text-left transition",
                          active
                            ? "bg-white/[0.09] ring-1 ring-white/10"
                            : "hover:bg-white/[0.05]",
                        )}
                      >
                        <Avatar profile={profile} className="size-11 text-base" />
                        <span className="min-w-0 flex-1">
                          <NameTag profile={profile} className="block text-[15px]" />
                          <span className="block truncate text-xs text-muted-foreground">
                            {last ? last.text : statusText(profile)}
                          </span>
                        </span>
                        {profile.online ? (
                          <span className="shrink-0 text-[11px] font-bold text-emerald-400">
                            On-line
                          </span>
                        ) : null}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}

            {state.outgoing.length > 0 ? (
              <div className="mt-6">
                <p className="mb-3 px-1 text-sm font-bold text-muted-foreground">
                  Pedidos enviados{" "}
                  <span className="text-foreground">{state.outgoing.length}</span>
                </p>
                <ul className="space-y-1.5">
                  {state.outgoing.map((profile) => (
                    <li
                      key={profile.id}
                      className="flex items-center gap-3 rounded-2xl p-3 opacity-70"
                    >
                      <Avatar profile={profile} className="size-10 text-sm" />
                      <span className="min-w-0 flex-1">
                        <NameTag profile={profile} className="block text-sm" />
                        <span className="block text-xs text-muted-foreground">
                          Aguardando resposta
                        </span>
                      </span>
                      <button
                        type="button"
                        aria-label={`Cancelar pedido para ${profile.name}`}
                        onClick={() => updateFriends((s) => cancelRequest(s, profile.id))}
                        className="grid size-8 shrink-0 place-items-center rounded-lg bg-white/[0.07] text-muted-foreground hover:bg-white/[0.12] hover:text-foreground"
                      >
                        <X className="size-4" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </section>
        </aside>

        <section
          aria-label="Conversa"
          className="flex min-h-[520px] min-w-0 flex-1 flex-col overflow-hidden rounded-3xl border border-white/[0.07] bg-white/[0.025] lg:min-h-0"
        >
          {!selected ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
              <Users className="size-6 text-muted-foreground" aria-hidden="true" />
              <p className="text-sm text-muted-foreground">
                Suas conversas com amigos aparecem aqui.
              </p>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-3 border-b border-white/[0.07] px-5 py-4">
                <Avatar profile={selected} className="size-11 text-base" />
                <span className="min-w-0 flex-1">
                  <NameTag profile={selected} className="block text-[17px]" />
                  <span className="block text-xs text-muted-foreground">
                    {statusText(selected)}
                  </span>
                </span>
                <Link
                  to="/multiplayer"
                  className="flex shrink-0 items-center gap-1.5 rounded-lg bg-violet-600 px-3.5 py-2.5 text-xs font-bold text-white transition hover:bg-violet-500"
                >
                  <Gamepad2 className="size-4" aria-hidden="true" />
                  Chamar pra jogar
                </Link>
                {confirmUnfriend ? (
                  <span className="flex shrink-0 items-center gap-2">
                    <span className="hidden text-xs font-semibold text-muted-foreground sm:block">
                      Desfazer mesmo?
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        updateFriends((s) => unfriend(s, selected.id));
                        setDrafts((d) => {
                          const next = { ...d };
                          delete next[selected.id];
                          return next;
                        });
                        toast(`Amizade com ${selected.name} desfeita`);
                      }}
                      className="rounded-lg bg-red-500/90 px-3 py-2 text-xs font-bold text-white hover:bg-red-500"
                    >
                      Desfazer
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmUnfriend(false)}
                      className="rounded-lg bg-white/[0.08] px-3 py-2 text-xs font-bold hover:bg-white/[0.13]"
                    >
                      Cancelar
                    </button>
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmUnfriend(true)}
                    className="shrink-0 rounded-lg bg-white/[0.07] px-3.5 py-2.5 text-xs font-bold text-muted-foreground transition hover:bg-white/[0.12] hover:text-foreground"
                  >
                    Desfazer amizade
                  </button>
                )}
              </div>

              <div ref={messagesScrollRef} className="min-h-0 flex-1 overflow-y-auto px-5 py-6">
                {messages.length === 0 ? (
                  <div className="flex h-full flex-col items-center justify-center text-center">
                    <Avatar profile={selected} className="size-16 text-2xl" />
                    <p className="mt-5 text-lg font-extrabold tracking-tight">
                      Vocês agora são amigos
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Mande a primeira mensagem.
                    </p>
                  </div>
                ) : (
                  <ul className="mx-auto flex max-w-3xl flex-col gap-2">
                    {messages.map((message) => (
                      <li
                        key={message.id}
                        className={cn(
                          "max-w-[75%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed break-words whitespace-pre-wrap",
                          message.from === "me"
                            ? "self-end rounded-br-md bg-violet-600 text-white"
                            : "self-start rounded-bl-md bg-white/[0.08]",
                        )}
                      >
                        {message.text}
                        <span
                          className={cn(
                            "mt-1 block text-right text-[10px] tabular-nums",
                            message.from === "me" ? "text-white/60" : "text-muted-foreground",
                          )}
                        >
                          {new Date(message.at).toLocaleTimeString("pt-BR", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="px-4 pb-4">
                <div className="flex items-center gap-2 rounded-2xl border border-white/[0.08] bg-white/[0.05] p-1.5 focus-within:border-violet-400/50">
                  <label htmlFor="friend-message" className="sr-only">
                    Mensagem pra {selected.name}
                  </label>
                  <input
                    id="friend-message"
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    onKeyDown={(e) => {
                      // Enter confirmando composição (IME) não envia.
                      if (e.key === "Enter" && !e.nativeEvent.isComposing) sendMessage();
                    }}
                    placeholder={`Mensagem pra ${selected.name}`}
                    className="h-11 min-w-0 flex-1 bg-transparent px-3 text-sm font-medium placeholder:text-muted-foreground focus:outline-none"
                  />
                  <button
                    type="button"
                    aria-label="Enviar mensagem"
                    disabled={!draft.trim()}
                    onClick={sendMessage}
                    className="grid size-10 shrink-0 place-items-center rounded-xl bg-violet-600 text-white transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-35"
                  >
                    <ArrowUp className="size-5" aria-hidden="true" />
                  </button>
                </div>
                <p className="mt-2.5 flex items-center justify-center gap-1.5 text-center text-[11px] text-muted-foreground/80">
                  <ShieldCheck className="size-3.5 shrink-0" aria-hidden="true" />
                  A equipe do Vyron pode ler as conversas para manter a comunidade segura.
                </p>
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
