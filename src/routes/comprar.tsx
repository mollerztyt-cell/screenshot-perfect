import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useAccess } from "@/components/arena/access/access";
import { isPlan } from "@/components/arena/access/plans";
import { isOffer, type OfferId } from "@/components/arena/checkout/checkout-api";
import { CheckoutPage } from "@/components/arena/checkout/checkout-page";
import { pageHead } from "@/lib/metadata";

type Search = {
  produto?: OfferId;
  src?: string;
  demo?: boolean;
  /** Já marca o "junto" (Mobile + Comfort da Loja). */
  junto?: boolean;
  /** Vyron pra outra pessoa. */
  presente?: boolean;
};

const on = (value: unknown) => value === true || String(value) === "1";

/** /comprar, /comprar?produto=infinity, /comprar?src=nome-do-afiliado */
export const Route = createFileRoute("/comprar")({
  validateSearch: (search: Record<string, unknown>): Search => {
    const source = String(search["src"] ?? search["utm_source"] ?? "").toLowerCase();
    return {
      ...(isOffer(search["produto"]) ? { produto: search["produto"] } : {}),
      ...(/^[a-z0-9_-]{1,64}$/.test(source) ? { src: source } : {}),
      ...(on(search["demo"]) ? { demo: true } : {}),
      ...(on(search["junto"]) ? { junto: true } : {}),
      ...(on(search["presente"]) ? { presente: true } : {}),
    };
  },
  component: BuyPage,
  head: () => pageHead("Comprar", "Compre o Vyron no Pix e entre na hora."),
});

function BuyPage() {
  const search = Route.useSearch();
  const { src = "", demo = false, junto = false, presente = false } = search;
  // Link antigo ou escrito errado cai no Legacy em vez de quebrar.
  const produto = isOffer(search.produto) ? search.produto : undefined;
  const navigate = useNavigate();
  const { ready, vyron, infinity } = useAccess();
  // Quem entrou aqui com o Legacy paga só a diferença. Vale a primeira
  // resposta: pagar muda o plano da conta, e o recibo não pode trocar.
  const [hadLegacy, setHadLegacy] = useState<boolean | null>(null);
  useEffect(() => {
    if (ready) setHadLegacy((known) => known ?? (vyron && !infinity));
  }, [ready, vyron, infinity]);

  let product: OfferId = produto ?? "legacy";
  if (presente) product = isPlan(produto) ? produto : "legacy";
  else if (hadLegacy && (!produto || produto === "infinity")) product = "infinity-upgrade";
  return (
    <CheckoutPage
      product={product}
      source={src}
      demo={demo}
      combo={junto}
      gift={presente}
      onPlan={(next) =>
        void navigate({
          to: "/comprar",
          search: { ...search, produto: next },
          replace: true,
          resetScroll: false,
        })
      }
    />
  );
}
