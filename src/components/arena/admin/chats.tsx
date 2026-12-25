import { useCallback, useEffect, useState } from "react";
import { RefreshCw, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { decodeMessageBody, useFriendsState } from "@/lib/friends";
import { supabaseRest } from "@/lib/supabase";
import { ConfirmButton, Empty, errorText, plain, when } from "./admin-shared";

type MessageRow = {
  id: string;
  conversation_id: string;
  sender_id: string;
  body: string;
  created_at: string;
};
type MemberRow = { conversation_id: string; user_id: string };
type NameRow = { id: string; display_name: string | null; email: string | null };

type Line = { id: string; from: string; text: string; at: number };
type Talk = { id: string; people: string; lines: Line[] };

export function Chats({ remote, record }: { remote: boolean; record: (what: string) => void }) {
  return remote ? <RemoteChats record={record} /> : <LocalChats />;
}

function RemoteChats({ record }: { record: (what: string) => void }) {
  const [talks, setTalks] = useState<Talk[]>([]);
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  const load = useCallback(async () => {
    try {
      const [messages, members, people] = await Promise.all([
        supabaseRest<MessageRow[]>("messages?select=*&order=created_at.desc&limit=500"),
        supabaseRest<MemberRow[]>("conversation_members?select=conversation_id,user_id"),
        supabaseRest<NameRow[]>("profiles?select=id,display_name,email"),
      ]);
      const names = new Map(
        people.map((person) => [person.id, person.display_name || person.email || "Sem nome"]),
      );
      const name = (id: string) => names.get(id) ?? "Conta apagada";
      const groups = new Map<string, Line[]>();
      for (const row of messages) {
        const lines = groups.get(row.conversation_id) ?? [];
        lines.unshift({
          id: row.id,
          from: name(row.sender_id),
          text: decodeMessageBody(row.body).text,
          at: new Date(row.created_at).getTime(),
        });
        groups.set(row.conversation_id, lines);
      }
      setTalks(
        [...groups].map(([id, lines]) => {
          const inside = members
            .filter((member) => member.conversation_id === id)
            .map((member) => name(member.user_id));
          const people = inside.length > 0 ? inside : [...new Set(lines.map((line) => line.from))];
          return { id, people: new Intl.ListFormat("pt-BR").format(people), lines };
        }),
      );
      setState("ready");
    } catch (error) {
      setState((now) => (now === "ready" ? now : "failed"));
      toast.error(errorText(error, "Não consegui ler os chats."));
    }
  }, []);
  useEffect(() => void load(), [load]);

  const erase = async (line: Line) => {
    try {
      await supabaseRest(`messages?id=eq.${line.id}`, {
        method: "DELETE",
        prefer: "return=minimal",
      });
      record(`Mensagem de ${line.from} apagada`);
      toast.success("Mensagem apagada.");
      await load();
    } catch (error) {
      toast.error(errorText(error, "Não consegui apagar."));
    }
  };
  if (state === "loading") return <p className="pn-none">Lendo as conversas…</p>;
  if (state === "failed")
    return (
      <Empty title="Não consegui ler as conversas">
        <button type="button" className="pn-button" onClick={() => void load()}>
          Tentar de novo
        </button>
      </Empty>
    );
  return <Talks talks={talks} onErase={erase} onReload={() => void load()} />;
}

function LocalChats() {
  const friends = useFriendsState();
  const talks: Talk[] = Object.entries(friends.messages)
    .filter(([, list]) => list.length > 0)
    .map(([id, list]) => {
      const name = friends.friends.find((friend) => friend.id === id)?.name ?? id;
      return {
        id,
        people: name,
        lines: list.map((message) => ({
          id: message.id,
          from: message.from === "me" ? "Você" : name,
          text: message.text,
          at: message.at,
        })),
      };
    });
  return <Talks talks={talks} />;
}

/** A lista mostra só quem conversou: o texto aparece ao abrir. */
function Talks({
  talks,
  onErase,
  onReload,
}: {
  talks: readonly Talk[];
  onErase?: (line: Line) => Promise<void>;
  onReload?: () => void;
}) {
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<string | null>(null);
  const term = plain(query);
  const visible = talks
    .filter(
      (talk) =>
        plain(talk.people).includes(term) ||
        talk.lines.some((line) => plain(line.text).includes(term)),
    )
    .sort((a, b) => (b.lines.at(-1)?.at ?? 0) - (a.lines.at(-1)?.at ?? 0));
  const talk = visible.find((item) => item.id === picked);

  if (talks.length === 0)
    return (
      <Empty title="Nenhuma conversa ainda">
        <p>
          {onReload
            ? "Quando as pessoas começarem a conversar, elas aparecem aqui."
            : "Sem o Supabase, só entram as conversas deste aparelho. Não tem nenhuma."}
        </p>
      </Empty>
    );
  return (
    <div className="pn-split">
      <aside className="pn-list">
        <div className="pn-list-top">
          <label className="pn-search">
            <Search className="size-5" aria-hidden="true" />
            <input
              value={query}
              aria-label="Buscar pessoa ou palavra"
              placeholder="Buscar pessoa ou palavra"
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
          {onReload && (
            <button type="button" className="pn-icon" aria-label="Atualizar" onClick={onReload}>
              <RefreshCw className="size-4" aria-hidden="true" />
            </button>
          )}
        </div>
        <ul>
          {visible.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                aria-current={item.id === talk?.id ? "true" : undefined}
                onClick={() => setPicked(item.id)}
              >
                <i aria-hidden="true">{item.people.charAt(0).toUpperCase()}</i>
                <span>
                  <b>{item.people}</b>
                  <small>
                    {item.lines.length} {item.lines.length === 1 ? "mensagem" : "mensagens"},{" "}
                    {when(item.lines.at(-1)?.at ?? 0)}
                  </small>
                </span>
              </button>
            </li>
          ))}
        </ul>
        {visible.length === 0 && <p className="pn-none">Nada com “{query.trim()}”.</p>}
      </aside>
      {talk ? (
        <section className="pn-detail">
          <header>
            <h2>{talk.people}</h2>
          </header>
          <ol className="pn-talk">
            {talk.lines.map((line) => (
              <li key={line.id} data-hit={term && plain(line.text).includes(term) ? "" : undefined}>
                <div>
                  <small>
                    <b>{line.from}</b> {when(line.at)}
                  </small>
                  <p>{line.text}</p>
                </div>
                {onErase && (
                  <ConfirmButton
                    className="pn-link pn-danger"
                    sure="Apagar mesmo?"
                    label={`Apagar mensagem de ${line.from}`}
                    onConfirm={() => void onErase(line)}
                  >
                    <Trash2 className="size-4" aria-hidden="true" />
                  </ConfirmButton>
                )}
              </li>
            ))}
          </ol>
        </section>
      ) : (
        <Empty title="Abra uma conversa">
          <p>
            A tela de Amigos avisa as pessoas de que a equipe pode ler as conversas. Leia só quando
            precisar resolver alguma coisa.
          </p>
        </Empty>
      )}
    </div>
  );
}
