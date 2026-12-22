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
    image: "/images/vyron-mobile.webp",
    priceClass: "text-foreground",
    buttonClass: "bg-foreground text-background",
  },
  {
    id: "licenca",
    title: "Licença Adicional",
    description: "Uma licença do Vyron para presentear um amigo ou alguém da família.",
    priceLabel: "Cada uma",
    price: "R$ 69,90",
    image: "/images/vyron-gift-card.webp",
    priceClass: "text-foreground",
    buttonClass: "bg-foreground text-background",
  },
];
