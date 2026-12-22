import { createFileRoute } from "@tanstack/react-router";
import { pageHead } from "@/lib/metadata";
export const Route = createFileRoute("/emuladores")({
  validateSearch: (search: Record<string, unknown>): { demo?: 1 } =>
    search["demo"] === 1 || search["demo"] === "1" ? { demo: 1 } : {},
  component: EmuladoresPage,
  head: () =>
    pageHead("Emuladores", "Instale emuladores e ajuste gráficos e consoles no Vyron Launcher."),
});

import { EmulatorBrowser } from "@/components/arena/emulator-browser";

function EmuladoresPage() {
  const { demo } = Route.useSearch();
  return <EmulatorBrowser demo={demo === 1} />;
}
