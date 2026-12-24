export type HeroSlide = {
  title: string;
  /**
   * Quebra do título fixada banner a banner, como no modelo: sem isso
   * o navegador quebra onde couber e o título vira um bloco enorme
   * cobrindo a arte (ex.: "Onimusha: Way / of the Sword").
   */
  titleLines: string[];
  subtitle: string;
  /** Sem cta = banner só de vitrine, como a maioria dos do modelo. */
  cta?: string;
  /**
   * Arte embutida (base64) carregada sob demanda: cada banner é um
   * módulo próprio, então o Início só baixa o atual, o anterior e o
   * próximo — nada de 10 artes pesadas competindo na entrada.
   */
  art: () => Promise<{ default: string }>;
  /** Enquadramento da arte (object-position), conferido banner a banner. */
  position: string;
  href: "/consoles" | "/celular" | "/big-picture" | "/loja" | "/multiplayer";
  search?: { produto: "comfort" };
};

/**
 * Os banners do Início: o de Natal abre (arte gerada pro Vyron,
 * quarto com videogame ligado), depois os 9 do modelo, na ordem e
 * com os textos dele. As artes do modelo são as que o usuário
 * mandou (2560px, comprimidas e embutidas em
 * src/lib/home-banners/); o Modo Mobile teve o texto trocado pra
 * Vyron ("Seu Vyron no bolso" + logo no celular) e a pílula
 * "Em breve" virou "Já disponível" — o mobile já existe.
 */
export const heroSlides: HeroSlide[] = [
  {
    title: "Feliz Natal",
    titleLines: ["Feliz Natal"],
    subtitle: "De volta pro seu quarto, com o videogame ligado.",
    art: () => import("./home-banners/banner-natal-vyron"),
    position: "center 45%",
    href: "/consoles",
  },
  {
    title: "The Legend of Zelda: Ocarina of Time",
    titleLines: ["The Legend of Zelda:", "Ocarina of Time"],
    subtitle: "Disponível no catálogo",
    art: () => import("./home-banners/banner-zelda-ocarina"),
    position: "38% center",
    href: "/consoles",
  },
  {
    title: "Grand Theft Auto VI",
    titleLines: ["Grand Theft", "Auto VI"],
    subtitle: "Em breve no Vyron Launcher!",
    art: () => import("./home-banners/banner-gta-vi"),
    position: "50% center",
    href: "/consoles",
  },
  {
    title: "Phantom Blade Zero",
    titleLines: ["Phantom", "Blade Zero"],
    subtitle: "Já disponível!",
    art: () => import("./home-banners/banner-phantom-blade-zero"),
    position: "85% center",
    href: "/consoles",
  },
  {
    title: "EA SPORTS FC 27",
    titleLines: ["EA SPORTS", "FC 27"],
    subtitle: "Já disponível no Stars Pack",
    cta: "Jogar agora",
    art: () => import("./home-banners/banner-fc-27"),
    position: "50% center",
    href: "/consoles",
  },
  {
    title: "Onimusha: Way of the Sword",
    titleLines: ["Onimusha:", "Way of the Sword"],
    subtitle: "Já disponível no catálogo",
    cta: "Conferir",
    art: () => import("./home-banners/banner-onimusha"),
    position: "80% center",
    href: "/consoles",
  },
  {
    title: "Call of Duty: Modern Warfare 4",
    titleLines: ["Call of Duty:", "Modern Warfare 4"],
    subtitle: "A guerra evoluiu. O campo de batalha nunca foi tão perigoso.",
    art: () => import("./home-banners/banner-cod-mw4"),
    position: "center 42%",
    href: "/consoles",
  },
  {
    title: "Donkey Kong: Bananza",
    titleLines: ["Donkey Kong:", "Bananza"],
    subtitle: "Disponível na expansão Stars Pack",
    art: () => import("./home-banners/banner-donkey-kong-bananza"),
    position: "50% center",
    href: "/consoles",
  },
  {
    title: "Gears Of War: E-Day",
    titleLines: ["Gears Of War:", "E-Day"],
    subtitle:
      "Prepare-se para uma batalha brutal e inesquecível, com muita ação, emoção e o início de uma das maiores histórias dos games. Disponível no pacote Stars Pack",
    art: () => import("./home-banners/banner-gears-e-day"),
    position: "50% center",
    href: "/consoles",
  },
  {
    title: "Modo Mobile",
    titleLines: ["Modo Mobile"],
    subtitle: "Já disponível — jogue no seu celular",
    cta: "Jogar no celular",
    art: () => import("./home-banners/banner-modo-mobile"),
    position: "62% center",
    href: "/celular",
  },
];
