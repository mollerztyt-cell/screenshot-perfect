import { createFileRoute } from "@tanstack/react-router";
import { pageHead } from "@/lib/metadata";
export const Route = createFileRoute("/amigos")({
  component: AmigosPage,
  head: () =>
    pageHead("Amigos", "Encontre amigos pelo perfil e acompanhe suas conversas no Vyron."),
});

import { useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import { toast } from "sonner";
import { FriendChat } from "@/components/arena/friends/friend-chat";
import {
  everyone,
  loadRead,
  resumeAccepts,
  saveRead,
  simulateAccept,
  statusOf,
  useTyping,
  type ChatMessage,
} from "@/components/arena/friends/friend-data";
import {
  FriendAvatar,
  FriendName,
  FriendRow,
  MyCard,
  NowPlaying,
  OnlineAvatarStack,
  RelationButton,
  RequestCard,
  SentRow,
  type FriendActions,
  type Relation,
} from "@/components/arena/friends/friend-parts";
import {
  EXAMPLE_PROFILES,
  acceptFriendRequestRemote,
  acceptRequest,
  cancelRequest,
  declineRequest,
  isRemoteFriends,
  removeFriendRelationRemote,
  searchFriendProfiles,
  selectFriendRemote,
  sendFriendRequestRemote,
  sendRequest,
  unfriend,
  updateFriends,
  useFriendsState,
  type FriendProfile,
} from "@/lib/friends";
import { useVyronPresence } from "@/lib/presence";

function AmigosPage() {
  const state = useFriendsState();
  const typing = useTyping();
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  // Rascunho por amigo: trocar de conversa não apaga o que estava digitado.
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [read, setRead] = useState<Record<string, number>>({});

  const presence = useVyronPresence();
  const remote = isRemoteFriends();
  // On-line de verdade: só quem está no canal de presença agora.
  // O campo salvo localmente não vale como verdade (sem simulação).
  const onlineIds = new Set(presence.people.map((person) => person.userId));
  const withPresence = (list: FriendProfile[]) =>
    list.map((profile) => ({
      ...profile,
      online:
        presence.onlineHandles.has(`${profile.name}#${profile.tag}`.toLowerCase()) ||
        (profile.userId ? onlineIds.has(profile.userId) : false),
    }));
  const friends = withPresence(state.friends);
  const incoming = withPresence(state.incoming);
  const outgoing = withPresence(state.outgoing);
  const selected = friends.find((friend) => friend.id === state.selectedId) ?? null;
  const messagesOf = (id: string) => (state.messages[id] ?? []) as readonly ChatMessage[];
  const playing = friends.filter((friend) => friend.online).length;
  const onlineFriends = presence.people.filter((person) =>
    friends.some((friend) => friend.userId === person.userId || friend.id === person.handle),
  );
  const sorted = useMemo(
    () => [...friends].sort((a, b) => Number(b.online) - Number(a.online)),
    [friends],
  );

  useEffect(() => setRead(loadRead()), []);
  useEffect(() => resumeAccepts(outgoing), [outgoing]);

  // Conversa aberta conta como lida, inclusive o que chegar com ela aberta.
  const openId = selected?.id;
  const lastAt = openId ? messagesOf(openId).at(-1)?.at : undefined;
  useEffect(() => {
    if (!openId || lastAt === undefined) return;
    setRead((current) => {
      if ((current[openId] ?? 0) >= lastAt) return current;
      const next = { ...loadRead(), ...current, [openId]: lastAt };
      saveRead(next);
      return next;
    });
  }, [openId, lastAt]);

  const unreadOf = (id: string) =>
    id === openId
      ? 0
      : messagesOf(id).filter((item) => item.from === "friend" && item.at > (read[id] ?? 0)).length;

  const [remoteResults, setRemoteResults] = useState<FriendProfile[]>([]);
  const [searching, setSearching] = useState(false);
  useEffect(() => {
    const text = query.trim();
    if (!remote || !text) {
      setRemoteResults([]);
      setSearching(false);
      return;
    }
    setSearching(true);
    const timer = window.setTimeout(() => {
      searchFriendProfiles(text)
        .then(setRemoteResults)
        .catch(() => setRemoteResults([]))
        .finally(() => setSearching(false));
    }, 300);
    return () => window.clearTimeout(timer);
  }, [query, remote]);

  const results = useMemo(() => {
    const text = query.trim().toLowerCase();
    if (!text) return [];
    const found = remote
      ? remoteResults
      : EXAMPLE_PROFILES.filter((profile) =>
          `${profile.name}#${profile.tag}`.toLowerCase().includes(text),
        );
    return withPresence(found);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, remote, remoteResults, presence]);

  const relationOf = (profile: FriendProfile): Relation => {
    const inside = (list: readonly FriendProfile[]) => list.some((item) => item.id === profile.id);
    if (inside(friends)) return "friend";
    if (inside(incoming)) return "incoming";
    return inside(outgoing) ? "outgoing" : "none";
  };

  const open = (id: string | null) => {
    if (remote) return selectFriendRemote(id);
    updateFriends((current) =>
      current.selectedId === id ? current : { ...current, selectedId: id },
    );
  };
  const fail = () => toast("Não deu agora. Tenta de novo.");
  const closeSearch = () => {
    setQuery("");
    setSearchOpen(false);
  };

  const actions: FriendActions = {
    onTalk: (profile) => {
      open(profile.id);
      closeSearch();
    },
    onAdd: (profile) => {
      if (remote) {
        void sendFriendRequestRemote(profile)
          .then(() => toast(`Pedido enviado pra ${profile.name}`))
          .catch(fail);
        return;
      }
      let sent = false;
      updateFriends((current) => {
        const next = sendRequest(current, profile);
        sent = next !== current;
        return next;
      });
      // Clique duplo ou pedido que já existia: sem aviso repetido.
      if (!sent) return;
      toast(`Pedido enviado pra ${profile.name}`);
      simulateAccept(profile);
    },
    onAccept: (profile) => {
      if (remote) void acceptFriendRequestRemote(profile.id).catch(fail);
      else updateFriends((current) => acceptRequest(current, profile.id));
      closeSearch();
    },
  };

  return (
    <div className="fr-page" data-chat={selected ? "" : undefined}>
      <header className="fr-header">
        <div>
          <h1 className="text-[42px] leading-none font-extrabold tracking-[-0.03em]">Amigos</h1>
          <p className="mt-2.5 text-sm font-medium text-muted-foreground">
            {friends.length === 0
              ? "Passe seu nome pra galera e jogue junto."
              : playing === 0
                ? "Nenhum amigo on-line agora."
                : `${playing} ${playing === 1 ? "amigo on-line" : "amigos on-line"} agora.`}
          </p>
          <OnlineAvatarStack people={onlineFriends} />
        </div>
        <div
          className="fr-search"
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) setSearchOpen(false);
          }}
        >
          <label htmlFor="profile-search" className="sr-only">
            Procurar por nome ou tag
          </label>
          <Search className="size-4" aria-hidden="true" />
          <input
            id="profile-search"
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setSearchOpen(true);
            }}
            onFocus={() => setSearchOpen(true)}
            onKeyDown={(event) => event.key === "Escape" && closeSearch()}
            autoComplete="off"
            placeholder="Procurar por nome#tag"
          />
          {searchOpen && query.trim() && (
            <section aria-label="Resultados da busca" className="fr-results">
              {results.length === 0 ? (
                <p>{searching ? "Procurando…" : `Ninguém com “${query.trim()}”. Confira o nome e a tag.`}</p>
              ) : (
                <ul>
                  {results.map((profile) => (
                    <li key={profile.id}>
                      <FriendAvatar profile={profile} size={40} />
                      <span className="min-w-0 flex-1">
                        <FriendName profile={profile} />
                        <span className="fr-sub">{statusOf(profile)}</span>
                      </span>
                      <RelationButton
                        profile={profile}
                        relation={relationOf(profile)}
                        actions={actions}
                      />
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}
        </div>
      </header>

      <div className="fr-body">
        <aside className="fr-side">
          <MyCard />

          {incoming.length > 0 && (
            <section aria-label="Pedidos de amizade">
              <h2 className="fr-side-title">
                {incoming.length === 1 ? "1 pedido" : `${incoming.length} pedidos`}
              </h2>
              <ul className="grid gap-2">
                {incoming.map((profile) => (
                  <RequestCard
                    key={profile.id}
                    profile={profile}
                    onAccept={() => actions.onAccept(profile)}
                    onDecline={() =>
                      remote
                        ? void removeFriendRelationRemote(profile.id).catch(fail)
                        : updateFriends((current) => declineRequest(current, profile.id))
                    }
                  />
                ))}
              </ul>
            </section>
          )}

          {friends.length > 0 && (
            <section aria-label="Seus amigos">
              <h2 className="fr-side-title">Seus amigos</h2>
              <ul>
                {sorted.map((profile) => (
                  <FriendRow
                    key={profile.id}
                    profile={profile}
                    active={profile.id === openId}
                    typing={typing.has(profile.id)}
                    unread={unreadOf(profile.id)}
                    last={messagesOf(profile.id).at(-1)?.text}
                    onOpen={() => open(profile.id === openId ? null : profile.id)}
                  />
                ))}
              </ul>
            </section>
          )}

          {outgoing.length > 0 && (
            <section aria-label="Pedidos enviados">
              <h2 className="fr-side-title">Pedidos enviados</h2>
              <ul>
                {outgoing.map((profile) => (
                  <SentRow
                    key={profile.id}
                    profile={profile}
                    onCancel={() =>
                      remote
                        ? void removeFriendRelationRemote(profile.id).catch(fail)
                        : updateFriends((current) => cancelRequest(current, profile.id))
                    }
                  />
                ))}
              </ul>
            </section>
          )}
        </aside>

        {selected ? (
          <FriendChat
            key={selected.id}
            profile={selected}
            messages={messagesOf(selected.id)}
            typing={typing.has(selected.id)}
            draft={drafts[selected.id] ?? ""}
            onDraft={(text) => setDrafts((current) => ({ ...current, [selected.id]: text }))}
            onClose={() => open(null)}
            onUnfriend={() => {
              if (remote) void removeFriendRelationRemote(selected.id).catch(fail);
              else updateFriends((current) => unfriend(current, selected.id));
              setDrafts((current) => ({ ...current, [selected.id]: "" }));
              toast(`Amizade com ${selected.name} desfeita`);
            }}
          />
        ) : (
          <NowPlaying
            people={everyone(friends)}
            relationOf={relationOf}
            actions={actions}
            alone={friends.length === 0}
          />
        )}
      </div>
    </div>
  );
}
