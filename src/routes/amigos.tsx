import { createFileRoute } from "@tanstack/react-router";
import { pageHead } from "@/lib/metadata";
export const Route = createFileRoute("/amigos")({
  component: AmigosPage,
  head: () =>
    pageHead("Amigos", "Encontre amigos pelo perfil e acompanhe suas conversas no Vyron."),
});

import { useEffect, useMemo, useState } from "react";
import { Check, Search, UserPlus, Users } from "lucide-react";

// Perfis de exemplo enquanto não há contas de verdade (Supabase depois).
const EXAMPLE_PROFILES = [
  { tag: "Nozes#4666", online: true },
  { tag: "Gacs#3124", online: true },
  { tag: "Rafa#2048", online: false },
];

const REQUESTS_KEY = "vyron.friendRequests";

function AmigosPage() {
  const [query, setQuery] = useState("");
  const [requested, setRequested] = useState<string[]>([]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(REQUESTS_KEY);
      if (raw) setRequested(JSON.parse(raw) as string[]);
    } catch {
      /* storage indisponível */
    }
  }, []);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return EXAMPLE_PROFILES.filter((p) => p.tag.toLowerCase().includes(q));
  }, [query]);

  const toggleRequest = (tag: string) => {
    const next = requested.includes(tag)
      ? requested.filter((t) => t !== tag)
      : [...requested, tag];
    setRequested(next);
    try {
      window.localStorage.setItem(REQUESTS_KEY, JSON.stringify(next));
    } catch {
      /* storage indisponível */
    }
  };

  return (
    <div className="flex min-h-full flex-col px-6 pt-10 pb-6 lg:px-10">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-4xl font-bold">Amigos</h1>
          <p className="mt-2 text-sm text-muted-foreground">Adicione amigos pelo perfil deles.</p>
        </div>
        <div className="relative mt-6 w-full max-w-xs">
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
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Procurar perfil (nome#tag)"
            className="h-11 w-full rounded-xl border border-border bg-background pl-10 pr-3 text-sm font-semibold placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
      </header>

      {query.trim() ? (
        <section aria-label="Resultados da busca" className="mt-6 max-w-xl">
          {results.length === 0 ? (
            <p className="rounded-2xl bg-card/60 p-5 text-sm text-muted-foreground">
              Nenhum perfil encontrado para “{query.trim()}”. Confira o nome#tag.
            </p>
          ) : (
            <ul className="space-y-2">
              {results.map((p) => {
                const sent = requested.includes(p.tag);
                return (
                  <li
                    key={p.tag}
                    className="flex items-center gap-3 rounded-2xl bg-card/60 p-4"
                  >
                    <span className="relative grid size-11 shrink-0 place-items-center rounded-full bg-gradient-to-br from-violet-600 to-indigo-800 font-black text-white">
                      {p.tag.charAt(0)}
                      <span
                        aria-hidden="true"
                        className={`absolute right-0 bottom-0 size-3 rounded-full ring-2 ring-card ${p.online ? "bg-emerald-400" : "bg-zinc-500"}`}
                      />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-bold">{p.tag}</span>
                      <span className="block text-xs text-muted-foreground">
                        {p.online ? "On-line agora" : "Off-line"}
                      </span>
                    </span>
                    <button
                      type="button"
                      aria-pressed={sent}
                      onClick={() => toggleRequest(p.tag)}
                      className={`flex shrink-0 items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-bold transition ${
                        sent
                          ? "bg-white/10 text-muted-foreground hover:bg-white/15"
                          : "bg-primary text-primary-foreground hover:brightness-110"
                      }`}
                    >
                      {sent ? <Check className="size-4" /> : <UserPlus className="size-4" />}
                      {sent ? "Pedido enviado" : "Adicionar amigo"}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      ) : null}

      <div className="mt-6 flex flex-1 flex-col gap-6 lg:flex-row">
        <aside className="w-full lg:w-80">
          <p className="mb-3 px-1 text-sm font-semibold text-muted-foreground">
            Amigos <span className="text-foreground">0</span>
          </p>
          <div className="flex flex-col items-center gap-3 rounded-2xl bg-card/60 p-5 text-center">
            <UserPlus className="size-5 text-muted-foreground" aria-hidden="true" />
            <p className="text-sm leading-relaxed text-muted-foreground">
              Procure alguém pelo nome#tag lá em cima, abra o perfil e toque em{" "}
              <b className="text-foreground">Adicionar amigo</b>.
            </p>
          </div>
        </aside>
        <section
          aria-label="Conversas"
          className="flex min-h-96 flex-1 flex-col items-center justify-center gap-3 rounded-3xl bg-card/40"
        >
          <Users className="size-6 text-muted-foreground" aria-hidden="true" />
          <p className="text-sm text-muted-foreground">Suas conversas com amigos aparecem aqui.</p>
        </section>
      </div>
    </div>
  );
}
