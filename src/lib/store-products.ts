import vyronGiftCardV2 from "./store-art/vyron-gift-card-v2";
import vyronMobileV2 from "./store-art/vyron-mobile-v2";

// Lista única de produtos/preços da Loja — outras telas leem daqui
// para o preço nunca ficar diferente entre uma tela e outra.
export const storeProducts: Array<{
  id: string;
  title: string;
  badge?: string;
  description: string;
  priceLabel: string;
  price: string;
  image: string;
  priceClass: string;
  buttonClass: string;
}> = [
  {
    id: "expansoes",
    title: "Expansões",
    description: "Stars Pack e Expand: 22.309 jogos a mais na sua biblioteca.",
    priceLabel: "Uma vez só · sem mensalidade",
    price: "R$ 129,90",
    image: "/images/vyron-expansions.webp",
    priceClass: "text-[#f5c518]",
    buttonClass: "bg-[#f5c518] text-background",
  },
  {
    id: "comfort",
    title: "Comfort",
    badge: "Recomendado",
    description:
      "Ultra nos emuladores, multiplayer, perfis de controle e prioridade no suporte.",
    priceLabel: "Uma vez só · sem mensalidade",
    price: "R$ 49,90",
    image: "/images/vyron-comfort.webp",
    priceClass: "text-primary",
    buttonClass: "bg-primary text-primary-foreground",
  },
  {
    id: "mobile",
    title: "Mobile",
    description: "Seus jogos do PC no Android, por transmissão do seu PC.",
    priceLabel: "Uma vez só · sem mensalidade",
    price: "R$ 49,90",
    image: vyronMobileV2,
    priceClass: "text-foreground",
    buttonClass: "bg-foreground text-background",
  },
  {
    id: "licenca",
    title: "Licença Adicional",
    description: "Uma licença do Vyron para presentear um amigo ou alguém da família.",
    priceLabel: "Cada uma",
    price: "R$ 69,90",
    image: vyronGiftCardV2,
    priceClass: "text-foreground",
    buttonClass: "bg-foreground text-background",
  },
];

// Combo fora da lista de propósito: ele não é um quinto cartão da Loja,
// só aparece como opção na janela de compra do Mobile.
export const mobileComfortCombo = { title: "Combo Mobile + Comfort", price: "R$ 89,90" };

export function priceToCents(price: string): number {
  const digits = price.replace(/[^\d]/g, "");
  return digits ? Number.parseInt(digits, 10) : 0;
}

export function formatPriceCents(cents: number): string {
  return (cents / 100)
    .toLocaleString("pt-BR", { style: "currency", currency: "BRL" })
    .replace(/\u00a0/g, " ");
}

/** Soma Mobile + Comfort comprados separados (preço riscado do combo). */
export function mobileComfortSeparatePrice(): string {
  const mobile = storeProducts.find((product) => product.id === "mobile")!.price;
  const comfort = storeProducts.find((product) => product.id === "comfort")!.price;
  return formatPriceCents(priceToCents(mobile) + priceToCents(comfort));
}

/** O combo só é oferecido pra quem ainda não tem nenhum dos dois. */
export function shouldOfferMobileComfortCombo(hasMobile: boolean, hasComfort: boolean): boolean {
  return !hasMobile && !hasComfort;
}

/** Pra onde o botão da tela Celular leva na Loja (null = já tem os dois). */
export function celularStoreProduct(
  hasMobile: boolean,
  hasComfort: boolean,
): "mobile" | "comfort" | null {
  if (hasMobile && hasComfort) return null;
  if (hasMobile) return "comfort";
  return "mobile";
}
