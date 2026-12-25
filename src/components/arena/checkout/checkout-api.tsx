import { SUPABASE_ANON_KEY, SUPABASE_URL, supabaseConfigured, supabaseRest } from "@/lib/supabase";

/**
 * Conversa com a função vyron-checkout no Supabase. A chave do Mercado
 * Pago fica lá: aqui no site ela nunca aparece.
 */

export type OfferId =
  "legacy" | "infinity" | "infinity-upgrade" | "comfort" | "mobile" | "vyron-steam";

export type Offer = {
  id: OfferId;
  title: string;
  /** Centavos. O preço que vale é o do banco; este aparece até ele chegar. */
  price: number;
  extra: { title: string; text: string; price: number } | null;
  headline: string;
  points: string[];
};

const COMFORT_TEXT = "Ultra nos emuladores, salas pra jogar com amigos e perfis de controle.";

export const OFFERS: Record<OfferId, Offer> = {
  legacy: {
    id: "legacy",
    title: "Vyron Legacy",
    price: 4790,
    extra: { title: "Comfort", text: COMFORT_TEXT, price: 4990 },
    headline: "Todos os seus jogos num lugar só",
    points: [
      "Do Atari ao PS3 e Xbox 360 na mesma tela",
      "Big Picture pra jogar do sofá, com o controle",
      "Seu e-mail é o login: pagou, entrou",
    ],
  },
  infinity: {
    id: "infinity",
    title: "Vyron Infinity",
    price: 9790,
    extra: { title: "Comfort", text: COMFORT_TEXT, price: 4990 },
    headline: "Todos os seus jogos num lugar só",
    points: [
      "Tudo do Legacy, do Atari ao PS3",
      "Mais Switch, Wii U, 3DS, PS4, PS5, Xbox One e PC",
      "Big Picture pra jogar do sofá, com o controle",
      "Seu e-mail é o login: pagou, entrou",
    ],
  },
  // Quem já tem o Legacy paga só a diferença.
  "infinity-upgrade": {
    id: "infinity-upgrade",
    title: "Vyron Infinity",
    price: 5000,
    extra: null,
    headline: "Do Legacy pro Infinity",
    points: [
      "Você paga só a diferença",
      "Entram Switch, Wii U, 3DS, PS4, PS5, Xbox One e PC",
      "Seu Legacy continua igual",
    ],
  },
  comfort: {
    id: "comfort",
    title: "Comfort",
    price: 4990,
    extra: null,
    headline: "Seus jogos como você lembra deles",
    points: [
      "Imagem do Médio ao Ultra em cada emulador",
      "Salas pros amigos jogarem no seu PC",
      "Até 5 perfis por controle",
      "Troca de PC grátis todo mês",
    ],
  },
  mobile: {
    id: "mobile",
    title: "Mobile",
    price: 4990,
    // Os dois juntos saem pelo preço do Combo da Loja (R$ 89,90).
    extra: { title: "Comfort", text: "O Mobile só funciona junto com ele.", price: 4000 },
    headline: "Começa no PC, continua no sofá",
    points: ["Os jogos do seu PC no seu Android", "Precisa do Comfort pra funcionar"],
  },
  "vyron-steam": {
    id: "vyron-steam",
    title: "Vyron Steam",
    price: 5990,
    extra: null,
    headline: "Seus jogos dentro da sua Steam",
    points: [
      "Um clique e o jogo aparece na sua biblioteca",
      "Tire quando quiser",
      "Funciona sozinho, não precisa do Vyron",
    ],
  },
};

export const isOffer = (value: unknown): value is OfferId =>
  typeof value === "string" && Object.hasOwn(OFFERS, value);

export const money = (cents: number) =>
  `R$\u00a0${(cents / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`;

/** Preço do banco por cima do que veio no site. */
export async function readOffer(id: OfferId): Promise<Offer> {
  const base = OFFERS[id];
  const rows = await supabaseRest<{ preco: number; extra_preco: number | null }[]>(
    `checkout_ofertas?select=preco,extra_preco&id=eq.${id}`,
    { auth: false },
  );
  const row = rows[0];
  return row ? withPrices(base, row.preco, row.extra_preco) : base;
}

const withPrices = (base: Offer, price: number, extra: number | null): Offer => ({
  ...base,
  price,
  extra: base.extra && extra !== null ? { ...base.extra, price: extra } : null,
});

export type Order = {
  id: string;
  offer: OfferId;
  extra: boolean;
  email: string;
  total: number;
  /** Pix copia e cola. */
  code: string;
  /** Quando vence, em milissegundos. */
  expires: number;
};

export type OrderStatus = "aguardando" | "pago" | "vencido" | "devolvido";

/** O preço mudou entre abrir a página e clicar: mostra o novo antes de cobrar. */
export class PriceChanged extends Error {
  offer: Offer;
  constructor(offer: Offer) {
    super("O preço mudou. Confira antes de continuar.");
    this.offer = offer;
  }
}

/** Quis um extra com um e-mail que não tem o Vyron. */
export class NoVyron extends Error {
  constructor() {
    super("Esse e-mail ainda não tem o Vyron.");
  }
}

async function call(body: Record<string, unknown>): Promise<Record<string, unknown>> {
  if (!supabaseConfigured) throw new Error("O pagamento ainda não está ligado.");
  let res: Response;
  try {
    res = await fetch(`${SUPABASE_URL}/functions/v1/vyron-checkout`, {
      method: "POST",
      headers: { apikey: SUPABASE_ANON_KEY, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error("Sem conexão. Confira sua internet e tente de novo.");
  }
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    if (data["erro"] === "preco") {
      const offer = OFFERS[body["oferta"] as OfferId];
      const extra = typeof data["extra_preco"] === "number" ? data["extra_preco"] : null;
      throw new PriceChanged(withPrices(offer, Number(data["preco"]), extra));
    }
    if (data["erro"] === "sem-vyron") throw new NoVyron();
    throw new Error(
      typeof data["mensagem"] === "string"
        ? data["mensagem"]
        : "Não consegui gerar o Pix agora. Tente de novo em instantes.",
    );
  }
  return data;
}

export async function createOrder(input: {
  offer: OfferId;
  extra: boolean;
  email: string;
  total: number;
  source: string;
}): Promise<Order> {
  const data = await call({
    acao: "criar",
    oferta: input.offer,
    extra: input.extra,
    email: input.email,
    total: input.total,
    origem: input.source,
  });
  return {
    id: String(data["pedido"]),
    offer: input.offer,
    extra: input.extra,
    email: input.email,
    total: Number(data["total"]),
    code: String(data["codigo"]),
    expires: Date.now() + Number(data["vale"]) * 1000,
  };
}

export async function readStatus(id: string): Promise<OrderStatus> {
  return (await call({ acao: "status", pedido: id }))["status"] as OrderStatus;
}

/* ?demo=1: mostra a compra inteira sem cobrar nada nem liberar nada. */

export function demoOrder(offer: OfferId, extra: boolean, email: string, total: number): Order {
  return {
    id: "demo",
    offer,
    extra,
    email,
    total,
    code: "DEMONSTRACAO DO CHECKOUT VYRON - ESTE CODIGO NAO E UM PIX E NAO COBRA NADA",
    expires: Date.now() + 3_600_000,
  };
}

/** Nome de quem recebe, que vem dentro do próprio código Pix (campo 59). */
export function receiverOf(code: string): string {
  for (let at = 0; at + 4 <= code.length;) {
    const size = Number(code.slice(at + 2, at + 4));
    if (!Number.isInteger(size)) return "";
    if (code.slice(at, at + 2) === "59") return code.slice(at + 4, at + 4 + size).trim();
    at += 4 + size;
  }
  return "";
}
