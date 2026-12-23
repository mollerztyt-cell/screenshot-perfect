import { createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  STORE_ORDER,
  StoreShowroom,
  type StoreProductId,
} from "@/components/arena/store/store-showroom";
import { pageHead } from "@/lib/metadata";

const isProduct = (value: unknown): value is StoreProductId =>
  STORE_ORDER.some((id) => id === value);

export const Route = createFileRoute("/loja")({
  validateSearch: (search: Record<string, unknown>): { produto?: StoreProductId } =>
    isProduct(search["produto"]) ? { produto: search["produto"] } : {},
  component: LojaPage,
  head: () =>
    pageHead("Loja", "Conheça Comfort, Vyron Steam, Mobile, Expansões e licenças adicionais do Vyron."),
});

function LojaPage() {
  // O produto na tela mora no endereço: link de outra tela já abre nele.
  const { produto = "comfort" } = Route.useSearch();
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
