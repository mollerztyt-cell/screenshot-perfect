import { createFileRoute } from "@tanstack/react-router";
import { pageHead } from "@/lib/metadata";
export const Route = createFileRoute("/amigos")({
  component: AmigosPage,
  head: () =>
    pageHead("Amigos", "Encontre amigos pelo perfil e acompanhe suas conversas no Vyron."),
});

import { Search, UserPlus, Users } from "lucide-react";

function AmigosPage() {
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
            placeholder="Procurar perfil"
            className="h-11 w-full rounded-xl border border-border bg-background pl-10 pr-3 text-sm font-semibold placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
      </header>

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
