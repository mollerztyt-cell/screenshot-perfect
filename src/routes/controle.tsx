import { createFileRoute } from "@tanstack/react-router";
import { pageHead } from "@/lib/metadata";
export const Route = createFileRoute("/controle")({
  component: ControlePage,
  head: () =>
    pageHead("Controle", "Conecte e teste os botões e analógicos do seu controle no Vyron."),
});

import { GamepadTester } from "@/components/arena/gamepad-tester";

function ControlePage() {
  return <GamepadTester />;
}
