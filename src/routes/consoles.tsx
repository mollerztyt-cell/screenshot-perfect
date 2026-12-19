import { createFileRoute } from "@tanstack/react-router";
import { pageHead } from "@/lib/metadata";
export const Route = createFileRoute("/consoles")({
  component: ConsolesPage,
  head: () =>
    pageHead("Consoles", "Explore sua biblioteca de jogos por console no Vyron Launcher."),
});

import { ConsoleGrid } from "@/components/arena/console-grid";

function ConsolesPage() {
  return (
    <div className="px-6 pt-8 pb-16 lg:px-12 xl:px-20 2xl:px-28">
      <h1 className="sr-only">Consoles</h1>
      <ConsoleGrid />
    </div>
  );
}
