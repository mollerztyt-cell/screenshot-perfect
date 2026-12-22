import { createFileRoute } from "@tanstack/react-router";
import { pageHead } from "@/lib/metadata";
import { BigPicture } from "@/components/arena/big-picture/big-picture";

export const Route = createFileRoute("/big-picture")({
  component: BigPicture,
  head: () =>
    pageHead("Big Picture", "Modo tela cheia do Vyron Launcher, pra navegar com o controle."),
});
