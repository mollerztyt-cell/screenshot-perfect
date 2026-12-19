import { createFileRoute } from "@tanstack/react-router";
import { pageHead } from "@/lib/metadata";
export const Route = createFileRoute("/emuladores")({
  component: EmuladoresPage,
  head: () =>
    pageHead("Emuladores", "Instale emuladores e ajuste gráficos e consoles no Vyron Launcher."),
});

import { EmulatorBrowser } from "@/components/arena/emulator-browser";

function EmuladoresPage() {
  return <EmulatorBrowser />;
}
