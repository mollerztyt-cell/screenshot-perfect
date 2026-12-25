import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { pageHead } from "@/lib/metadata";
export const Route = createFileRoute("/conexoes")({
  component: ConexoesPage,
  // ?comfort=1 força o Comfort pra testar as telas das plataformas;
  // ?plataforma=steam|epic|xbox|ea|battle|ubisoft já abre naquela tela.
  validateSearch: (search: Record<string, unknown>): { comfort?: 1; plataforma?: string } => {
    // Só ids reais: sem o hasOwn, "constructor"/"__proto__"/"toString"
    // passavam pelo lookup em `platforms` e abriam uma tela quebrada.
    const plataforma =
      typeof search["plataforma"] === "string"
        ? search["plataforma"].trim().toLowerCase()
        : undefined;
    return {
      ...(import.meta.env.DEV && (search["comfort"] === 1 || search["comfort"] === "1")
        ? { comfort: 1 as const }
        : {}),
      ...(plataforma && Object.hasOwn(platforms, plataforma) ? { plataforma } : {}),
    };
  },
  head: () =>
    pageHead("Conexões", "Conecte Steam, Epic Games, Xbox e outras lojas à sua biblioteca Vyron."),
});

import { ComfortUpsellModal } from "@/components/arena/comfort-upsell-modal";
import { PlatformScreen, platforms } from "@/components/arena/connections/platform-screen";
import { STORE_SHOWS, useConnections, useRealStores } from "@/components/arena/connections/store-games";
import { StoreUpsellHeader, StoreWall } from "@/components/arena/connections/store-wall";
import { COMFORT_PRICE, useComfort } from "@/lib/comfort";

function ConexoesPage() {
  const { comfort, plataforma } = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  // Liberado com a compra (simulada por ora) ou ?comfort=1 pra testar.
  // Hook sempre chamado: com `comfort === 1 || useComfort()` ele era
  // pulado, e tirar o ?comfort=1 sem remontar quebrava a ordem dos hooks.
  const comfortOwned = useComfort();
  const hasComfort = comfort === 1 || comfortOwned;
  const { connections, connect, disconnect, install } = useConnections();
  const realStores = useRealStores();
  const [locked, setLocked] = useState<string | null>(null);

  // A URL manda: voltar/avançar do navegador ou um link com outra
  // ?plataforma= troca a tela aberta.
  const platform = hasComfort && plataforma ? platforms[plataforma] : undefined;

  if (platform) {
    return (
      <PlatformScreen
        key={platform.id}
        platform={platform}
        installedIds={connections[platform.id]}
        onBack={() =>
          void navigate({
            search: (prev) => (prev.comfort ? { comfort: prev.comfort } : {}),
            replace: true,
          })
        }
        onConnect={() => connect(platform.id)}
        onDisconnect={() => disconnect(platform.id)}
        onInstall={(gameId) => install(platform.id, gameId)}
        real={
          realStores.desktop
            ? {
                store: realStores.stores?.[platform.id],
                connected: realStores.connected.includes(platform.id),
                scanning: realStores.scanning,
                steamNote: realStores.steamNote,
                ...realStores.gamesOf(platform.id),
                onConnect: (steamInput) => realStores.connectReal(platform.id, steamInput),
                onDisconnect: () => realStores.disconnectReal(platform.id),
                onRescan: () => void realStores.scan(),
              }
            : undefined
        }
      />
    );
  }

  const total = Object.keys(platforms).length;
  const connected = realStores.desktop
    ? realStores.connected.length
    : Object.keys(connections).length;
  const lockedPlatform = locked ? platforms[locked] : undefined;

  return (
    <div className="cx-page">
      <header className="cx-header">
        <div>
          <h1 className="text-[42px] leading-none font-extrabold tracking-[-0.03em]">Conexões</h1>
          <p className="mt-2.5 text-sm font-medium text-muted-foreground">
            Os jogos que você tem ou instalou em cada loja, num lugar só.
          </p>
        </div>
        {hasComfort ? (
          <p className="text-sm font-medium text-muted-foreground">
            <b className="font-bold text-foreground tabular-nums">{connected}</b> de {total}{" "}
            conectadas
          </p>
        ) : (
          <Link to="/loja" search={{ produto: "comfort" }} className="cx-comfort">
            Vem com o Vyron Comfort <b>{COMFORT_PRICE}</b>
          </Link>
        )}
      </header>

      <StoreWall
        platforms={platforms}
        connections={connections}
        hasComfort={hasComfort}
        real={
          realStores.desktop
            ? { stores: realStores.stores, connected: realStores.connected }
            : undefined
        }
        onOpen={(id) => {
          if (!hasComfort) setLocked(id);
          // Grava na URL pra recarregar/voltar do navegador baterem com a tela.
          else void navigate({ search: (prev) => ({ ...prev, plataforma: id }) });
        }}
      />

      {lockedPlatform && (
        <ComfortUpsellModal
          title={`Os jogos ${STORE_SHOWS[lockedPlatform.id]?.of} dentro do Vyron`}
          description="Todas as suas lojas de PC numa tela só, com as capas, pra abrir qualquer jogo com um clique."
          hideItem="Steam, Epic, EA, Ubisoft, Battle.net e Xbox no launcher"
          onClose={() => setLocked(null)}
          header={<StoreUpsellHeader platform={lockedPlatform} />}
        />
      )}
    </div>
  );
}
