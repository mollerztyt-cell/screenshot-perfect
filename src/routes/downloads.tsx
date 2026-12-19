import { createFileRoute } from "@tanstack/react-router";
import { pageHead } from "@/lib/metadata";
export const Route = createFileRoute("/downloads")({
  component: DownloadsPage,
  head: () => pageHead("Downloads", "Acompanhe os downloads dos seus jogos no Vyron Launcher."),
});

import { Inbox } from "lucide-react";
import { EmptyState } from "@/components/arena/empty-state";

function DownloadsPage() {
  return (
    <div className="px-6 lg:px-8">
      <h1 className="sr-only">Downloads</h1>
      <EmptyState
        icon={Inbox}
        title="Nada baixando"
        description="Escolha um jogo em Consoles ou na Loja e ele aparece aqui."
      />
    </div>
  );
}
