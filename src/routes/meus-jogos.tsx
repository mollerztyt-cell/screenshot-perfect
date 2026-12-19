import { createFileRoute } from "@tanstack/react-router";
import { pageHead } from "@/lib/metadata";
export const Route = createFileRoute("/meus-jogos")({
  component: MeusJogosPage,
  head: () =>
    pageHead("Meus jogos", "Acesse seus jogos instalados e continue jogando no Vyron Launcher."),
});

import { EmptyState } from "@/components/arena/empty-state";

function MeusJogosPage() {
  return (
    <div className="px-6 pt-10 lg:px-40">
      <h1 className="text-3xl font-bold">Meus jogos</h1>
      <EmptyState
        title="Nenhum jogo instalado ainda"
        description="Escolha um console, baixe um jogo e ele aparece aqui, pronto pra jogar com um clique."
        action={{ href: "/consoles", label: "Ir para Consoles" }}
      />
    </div>
  );
}
