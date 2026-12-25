import { COMFORT_PRICE } from "./comfort";
import { VYRON_STEAM_PRICE } from "./vyron-steam";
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
    // O preço de cada plano (Legacy e Infinity) vem do checkout.
    id: "vyron",
    title: "Vyron",
    description:
      "Emuladores, capas, amigos e o Big Picture pra jogar do sofá, tudo no mesmo lugar.",
    priceLabel: "Uma vez só, sem mensalidade.",
    price: "R$ 47,90",
    image: "/images/vyron-logo.svg",
    priceClass: "text-primary",
    buttonClass: "bg-primary text-primary-foreground",
  },
  {
    id: "comfort",
    title: "Comfort",
    badge: "Recomendado",
    description:
      "Ultra nos emuladores, multiplayer, perfis de controle e prioridade no suporte.",
    priceLabel: "Uma vez só · sem mensalidade",
    price: COMFORT_PRICE,
    image: "/images/vyron-comfort.webp",
    priceClass: "text-primary",
    buttonClass: "bg-primary text-primary-foreground",
  },
  {
    id: "vyron-steam",
    title: "Vyron Steam",
    badge: "NOVO",
    description: "Os jogos do seu Vyron dentro da sua Steam, com um clique.",
    priceLabel: "Uma vez só · sem mensalidade",
    price: VYRON_STEAM_PRICE,
    image:
      "https://images.launchbox-app.com/bb31d8db-eba5-4d54-b0d4-1b15bb6c2c44.jpg",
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
    price: "R$ 47,90",
    image: vyronGiftCardV2,
    priceClass: "text-foreground",
    buttonClass: "bg-foreground text-background",
  },
];

// Combo fora da lista de propósito: ele não é um cartão da Loja,
// só aparece como opção na janela de compra do Mobile.
export const mobileComfortCombo = { title: "Combo Mobile + Comfort", price: "R$ 89,90" };

export function priceToCents(price: string): number {
  // pt-BR: "." separa milhar e "," separa centavos ("R$ 1.299,90").
  // Sem vírgula, "R$ 49" é 4900 centavos (não 49) e "R$ 49,9" é 4990.
  const match = price.replace(/\s/g, "").match(/\d[\d.,]*/);
  if (!match) return 0;
  let normalized = match[0];
  if (normalized.includes(",")) {
    normalized = normalized.replace(/\./g, "").replace(",", ".");
  } else if (/^\d{1,3}(\.\d{3})+$/.test(normalized)) {
    normalized = normalized.replace(/\./g, "");
  }
  const value = Number.parseFloat(normalized);
  return Number.isFinite(value) ? Math.max(0, Math.round(value * 100)) : 0;
}

export function formatPriceCents(cents: number): string {
  const safe = Number.isFinite(cents) ? Math.max(0, Math.round(cents)) : 0;
  return (safe / 100)
    .toLocaleString("pt-BR", { style: "currency", currency: "BRL" })
    .replace(/\u00a0/g, " ");
}

/** Soma Mobile + Comfort comprados separados (preço riscado do combo). */
export function mobileComfortSeparatePrice(): string {
  const mobile = storeProducts.find((product) => product.id === "mobile")!.price;
  const comfort = storeProducts.find((product) => product.id === "comfort")!.price;
  return formatPriceCents(priceToCents(mobile) + priceToCents(comfort));
}

/**
 * O combo só é oferecido pra quem ainda não tem nenhum dos dois — e só
 * enquanto ele for de fato mais barato que comprar separado (se os preços
 * mudarem e o desconto sumir, o riscado não pode ficar menor que o combo).
 */
export function shouldOfferMobileComfortCombo(hasMobile: boolean, hasComfort: boolean): boolean {
  if (hasMobile || hasComfort) return false;
  return priceToCents(mobileComfortCombo.price) < priceToCents(mobileComfortSeparatePrice());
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
