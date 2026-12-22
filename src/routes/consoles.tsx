import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { pageHead } from "@/lib/metadata";
export const Route = createFileRoute("/consoles")({
  // Vindo do Início: ?console=PS4&jogo=<id> abre a biblioteca já no
  // detalhe daquele jogo (mesmo caminho da busca de jogos daqui).
  validateSearch: (search: Record<string, unknown>): { console?: string; jogo?: string } => ({
    console: typeof search.console === "string" && search.console ? search.console : undefined,
    jogo: typeof search.jogo === "string" && search.jogo ? search.jogo : undefined,
  }),
  component: ConsolesPage,
  head: () =>
    pageHead("Consoles", "Explore sua biblioteca de jogos por console no Vyron Launcher."),
});

import { ConsoleGrid } from "@/components/arena/console-grid";
import { useRef } from "react";
import { useConsoleWheel } from "@/hooks/use-console-wheel";

function ConsolesPage() {
  const { console: initialConsole, jogo: initialGameId } = Route.useSearch();
  const navigate = useNavigate();
  const pageRef = useRef<HTMLDivElement>(null);
  useConsoleWheel(pageRef);

  return (
    <div ref={pageRef} className="px-6 pt-8 pb-16 lg:px-12 xl:px-20 2xl:px-28">
      <h1 className="mb-6 text-4xl font-black tracking-tight">Consoles</h1>
      <ConsoleGrid
        initialConsole={initialConsole}
        initialGameId={initialGameId}
        onLibraryClose={() =>
          navigate({ to: "/consoles", search: {}, replace: true })
        }
      />
    </div>
  );
}
