import { createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  STORE_ORDER,
  StoreShowroom,
  type StoreProductId,
} from "@/components/arena/store/store-showroom";
import { useAccess } from "@/components/arena/access/access";
import { pageHead } from "@/lib/metadata";

const isProduct = (value: unknown): value is StoreProductId =>
  STORE_ORDER.some((id) => id === value);

export const Route = createFileRoute("/loja")({
  validateSearch: (search: Record<string, unknown>): { produto?: StoreProductId } =>
    isProduct(search["produto"]) ? { produto: search["produto"] } : {},
  component: LojaPage,
  head: () =>
    pageHead("Loja", "Vyron Legacy e Infinity, Vyron Steam, Comfort, Mobile e licenças pra presentear."),
});

function LojaPage() {
  // O produto na tela mora no endereço: link de outra tela já abre nele.
  const { infinity } = useAccess();
  const { produto: asked } = Route.useSearch();
  // Sem produto no link (ou com um que saiu da Loja), quem ainda não tem o
  // Vyron completo começa por ele.
  const produto = isProduct(asked) ? asked : infinity ? "comfort" : "vyron";
  const navigate = useNavigate();
  return (
    <StoreShowroom
      selected={produto}
      onSelect={(id) =>
        void navigate({ to: "/loja", search: { produto: id }, replace: true, resetScroll: false })
      }
    />
  );
}
