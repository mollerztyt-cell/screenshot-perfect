import { useEffect, useRef, useState } from "react";
import { ArrowRight, ChevronUp, Copy } from "lucide-react";
import Image from "@/components/arena/image";
import { Link } from "@tanstack/react-router";
import { heroSlides as factorySlides, type HeroSlide } from "@/lib/home-banners";
import { useAdminContent } from "@/lib/admin-content";
import { cn } from "@/lib/utils";

/** Banner do painel chega depois da tela abrir: a arte é guardada por banner, não pela posição na fila. */
type Slide = HeroSlide & { artKey?: string };
const artKeyOf = (slide: Slide) => slide.artKey ?? slide.title;

export function HeroCarousel() {
  const admin = useAdminContent();
  const customSlides: Slide[] = admin.banners
    .filter((b) => b.active && b.artUrl)
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((b) => ({
      artKey: `${b.id}|${b.artUrl}`,
      title: b.title.replace("\n", " "),
      titleLines: b.title.split("\n").slice(0, 2),
      subtitle: b.subtitle,
      ...(b.cta ? { cta: b.cta } : {}),
      art: () => Promise.resolve({ default: b.artUrl }),
      position: b.position || "50% center",
      href: (["/consoles", "/celular", "/big-picture", "/loja", "/multiplayer", "/vyron-steam"].includes(b.href)
        ? b.href
        : "/consoles") as HeroSlide["href"],
    }));
  const heroSlides: Slide[] =
    customSlides.length && admin.bannersReplace
      ? customSlides
      : [...customSlides, ...factorySlides];
  const [position, setIndex] = useState(0);
  // A fila pode encolher quando um banner sai do ar.
  const index = Math.min(position, heroSlides.length - 1);
  const slidesKey = heroSlides.map(artKeyOf).join("|");
  const [pixStatus, setPixStatus] = useState("");
  const [pixOpen, setPixOpen] = useState(false);
  const pixTimer = useRef<number | null>(null);
  useEffect(
    () => () => {
      if (pixTimer.current) window.clearTimeout(pixTimer.current);
    },
    [],
  );
  const copyPix = async () => {
    try {
      await navigator.clipboard.writeText("00020126460014br.gov.bcb.pix0124contato.zyvo@outlook.com5204000053039865802BR5912CELONIR Reis6009Sao Paulo62230519daqr5417096113823676304AEDE");
      setPixStatus("Código copiado!");
    } catch {
      setPixStatus("Não foi possível copiar");
    }
    // O aviso não fica pra sempre: reabrir o cartão mostra o botão normal.
    if (pixTimer.current) window.clearTimeout(pixTimer.current);
    pixTimer.current = window.setTimeout(() => setPixStatus(""), 2500);
  };

  const [cycle, setCycle] = useState(0);
  const SLIDE_MS = 6000;
  // O banner gira sem parar: sem botão de pausa e passar o mouse por
  // cima não pausa (o hero ocupa a tela toda, então pausar no hover =
  // nunca trocar).
  // Aba escondida não gira: o timer do navegador atrasa em segundo
  // plano e a barrinha de progresso dessincronizaria do banner.
  // Ao voltar, o mesmo banner recomeça o ciclo inteiro.
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    let wasHidden = document.hidden;
    const sync = () => {
      setHidden(document.hidden);
      if (wasHidden && !document.hidden) setCycle((c) => c + 1);
      wasHidden = document.hidden;
    };
    setHidden(document.hidden);
    document.addEventListener("visibilitychange", sync);
    return () => document.removeEventListener("visibilitychange", sync);
  }, []);

  useEffect(() => {
    if (hidden) return;
    const id = window.setTimeout(() => {
      setIndex((index + 1) % heroSlides.length);
      setCycle((c) => c + 1);
    }, SLIDE_MS);
    return () => window.clearTimeout(id);
  }, [index, cycle, hidden, heroSlides.length]);

  // Artes embutidas sob demanda: só o banner atual, o anterior e o
  // próximo entram na memória, e o próximo já chega decodificado
  // antes da troca — o crossfade nunca espera no meio da animação.
  const [arts, setArts] = useState<Record<string, string>>({});
  useEffect(() => {
    const total = heroSlides.length;
    for (const i of [index, (index + 1) % total, (index + total - 1) % total]) {
      const next = heroSlides[i];
      if (!next) continue;
      const key = artKeyOf(next);
      if (arts[key]) continue;
      // Sem descartar o resultado se o índice mudar no meio do
      // carregamento: descartar obrigava a pedir a arte de novo e o
      // banner piscava vazio. Falha de chunk não vira erro solto no
      // console nem trava o slide: na próxima visita ele tenta de novo.
      void next.art()
        .then((mod) => { if (!mod) return;
          const img = new window.Image();
          img.src = mod.default;
          void img.decode().catch(() => undefined);
          setArts((prev) => (prev[key] ? prev : { ...prev, [key]: mod.default }));
        })
        .catch(() => undefined);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, slidesKey]);

  const goTo = (i: number) => {
    setIndex(i);
    setCycle((c) => c + 1);
  };

  const slide = heroSlides[index] ?? heroSlides[0]!;

  return (
    <section
      aria-roledescription="carrossel"
      aria-label="Destaques"
      className="relative h-[65vh] min-h-[380px] w-full"
    >
      {/* Arte só dentro do banner, com máscara suave na base: o
          campo de estrelas aparece por baixo, sem borda visível. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          maskImage: "linear-gradient(180deg, #000 72%, transparent 100%)",
          WebkitMaskImage: "linear-gradient(180deg, #000 72%, transparent 100%)",
        }}
      >
        {heroSlides.map((s, i) => {
          const total = heroSlides.length;
          const mounted = i === index || i === (index + 1) % total || i === (index + total - 1) % total;
          const art = arts[artKeyOf(s)];
          if (!mounted || !art) return null;
          return (
            <Image
              key={artKeyOf(s)}
              src={art}
              alt=""
              fill
              priority={i === index}
              loading="eager"
              sizes="100vw"
              style={{ objectPosition: s.position }}
              className={cn("hero-art object-cover", i === index ? "opacity-100" : "opacity-0")}
            />
          );
        })}
        <div
          className="absolute inset-0"
          style={{
            // Escurecimento da esquerda (título) e topo sutil, como antes.
            background:
              "linear-gradient(90deg, rgba(1,1,2,0.82) 0%, rgba(1,1,2,0.38) 34%, transparent 58%), linear-gradient(180deg, rgba(1,1,2,0.55) 0%, transparent 22%)",
          }}
        />
      </div>

      <div className="absolute top-5 right-6 z-10 w-[216px] rounded-2xl border border-white/10 bg-[#17141e]/90 p-4 text-white shadow-2xl">
        <button
          type="button"
          onClick={() => setPixOpen((v) => !v)}
          aria-expanded={pixOpen}
          aria-label={pixOpen ? "Recolher" : "Apoie o projeto"}
          className="flex w-full items-center justify-between text-xs font-bold"
        >
          Apoie o projeto
          <ChevronUp className={cn("size-3.5 transition-transform duration-200", !pixOpen && "rotate-180")} aria-hidden="true" />
        </button>
        {pixOpen ? (
          <>
          <div className="relative mx-auto mt-1 w-[176px] p-1">
            {["top-0 left-0 border-t-2 border-l-2 rounded-tl-xl","top-0 right-0 border-t-2 border-r-2 rounded-tr-xl","bottom-0 left-0 border-b-2 border-l-2 rounded-bl-xl","bottom-0 right-0 border-b-2 border-r-2 rounded-br-xl"].map((corner) => <span key={corner} aria-hidden="true" className={cn("absolute size-5 border-violet-400", corner)} />)}
            <svg viewBox="0 0 53 53" role="img" aria-label="QR Code Pix de apoio" shapeRendering="crispEdges" className="block w-full rounded-lg bg-white">
              <path fill="#000" d="M4 4h1v1h-1zM5 4h1v1h-1zM6 4h1v1h-1zM7 4h1v1h-1zM8 4h1v1h-1zM9 4h1v1h-1zM10 4h1v1h-1zM13 4h1v1h-1zM15 4h1v1h-1zM18 4h1v1h-1zM19 4h1v1h-1zM20 4h1v1h-1zM22 4h1v1h-1zM23 4h1v1h-1zM25 4h1v1h-1zM27 4h1v1h-1zM28 4h1v1h-1zM29 4h1v1h-1zM30 4h1v1h-1zM31 4h1v1h-1zM32 4h1v1h-1zM33 4h1v1h-1zM34 4h1v1h-1zM35 4h1v1h-1zM37 4h1v1h-1zM40 4h1v1h-1zM42 4h1v1h-1zM43 4h1v1h-1zM44 4h1v1h-1zM45 4h1v1h-1zM46 4h1v1h-1zM47 4h1v1h-1zM48 4h1v1h-1zM4 5h1v1h-1zM10 5h1v1h-1zM13 5h1v1h-1zM14 5h1v1h-1zM15 5h1v1h-1zM18 5h1v1h-1zM19 5h1v1h-1zM22 5h1v1h-1zM25 5h1v1h-1zM26 5h1v1h-1zM33 5h1v1h-1zM37 5h1v1h-1zM39 5h1v1h-1zM42 5h1v1h-1zM48 5h1v1h-1zM4 6h1v1h-1zM6 6h1v1h-1zM7 6h1v1h-1zM8 6h1v1h-1zM10 6h1v1h-1zM12 6h1v1h-1zM15 6h1v1h-1zM16 6h1v1h-1zM17 6h1v1h-1zM18 6h1v1h-1zM19 6h1v1h-1zM20 6h1v1h-1zM22 6h1v1h-1zM24 6h1v1h-1zM25 6h1v1h-1zM26 6h1v1h-1zM27 6h1v1h-1zM28 6h1v1h-1zM29 6h1v1h-1zM31 6h1v1h-1zM35 6h1v1h-1zM39 6h1v1h-1zM42 6h1v1h-1zM44 6h1v1h-1zM45 6h1v1h-1zM46 6h1v1h-1zM48 6h1v1h-1zM4 7h1v1h-1zM6 7h1v1h-1zM7 7h1v1h-1zM8 7h1v1h-1zM10 7h1v1h-1zM12 7h1v1h-1zM14 7h1v1h-1zM16 7h1v1h-1zM17 7h1v1h-1zM21 7h1v1h-1zM22 7h1v1h-1zM23 7h1v1h-1zM24 7h1v1h-1zM25 7h1v1h-1zM26 7h1v1h-1zM31 7h1v1h-1zM32 7h1v1h-1zM33 7h1v1h-1zM36 7h1v1h-1zM39 7h1v1h-1zM40 7h1v1h-1zM42 7h1v1h-1zM44 7h1v1h-1zM45 7h1v1h-1zM46 7h1v1h-1zM48 7h1v1h-1zM4 8h1v1h-1zM6 8h1v1h-1zM7 8h1v1h-1zM8 8h1v1h-1zM10 8h1v1h-1zM12 8h1v1h-1zM13 8h1v1h-1zM15 8h1v1h-1zM16 8h1v1h-1zM18 8h1v1h-1zM19 8h1v1h-1zM22 8h1v1h-1zM23 8h1v1h-1zM24 8h1v1h-1zM25 8h1v1h-1zM26 8h1v1h-1zM27 8h1v1h-1zM28 8h1v1h-1zM31 8h1v1h-1zM33 8h1v1h-1zM34 8h1v1h-1zM35 8h1v1h-1zM36 8h1v1h-1zM38 8h1v1h-1zM39 8h1v1h-1zM40 8h1v1h-1zM42 8h1v1h-1zM44 8h1v1h-1zM45 8h1v1h-1zM46 8h1v1h-1zM48 8h1v1h-1zM4 9h1v1h-1zM10 9h1v1h-1zM12 9h1v1h-1zM15 9h1v1h-1zM16 9h1v1h-1zM19 9h1v1h-1zM20 9h1v1h-1zM21 9h1v1h-1zM24 9h1v1h-1zM28 9h1v1h-1zM29 9h1v1h-1zM31 9h1v1h-1zM32 9h1v1h-1zM33 9h1v1h-1zM34 9h1v1h-1zM35 9h1v1h-1zM36 9h1v1h-1zM37 9h1v1h-1zM42 9h1v1h-1zM48 9h1v1h-1zM4 10h1v1h-1zM5 10h1v1h-1zM6 10h1v1h-1zM7 10h1v1h-1zM8 10h1v1h-1zM9 10h1v1h-1zM10 10h1v1h-1zM12 10h1v1h-1zM14 10h1v1h-1zM16 10h1v1h-1zM18 10h1v1h-1zM20 10h1v1h-1zM22 10h1v1h-1zM24 10h1v1h-1zM26 10h1v1h-1zM28 10h1v1h-1zM30 10h1v1h-1zM32 10h1v1h-1zM34 10h1v1h-1zM36 10h1v1h-1zM38 10h1v1h-1zM40 10h1v1h-1zM42 10h1v1h-1zM43 10h1v1h-1zM44 10h1v1h-1zM45 10h1v1h-1zM46 10h1v1h-1zM47 10h1v1h-1zM48 10h1v1h-1zM12 11h1v1h-1zM13 11h1v1h-1zM15 11h1v1h-1zM17 11h1v1h-1zM18 11h1v1h-1zM23 11h1v1h-1zM24 11h1v1h-1zM28 11h1v1h-1zM31 11h1v1h-1zM33 11h1v1h-1zM34 11h1v1h-1zM36 11h1v1h-1zM37 11h1v1h-1zM39 11h1v1h-1zM40 11h1v1h-1zM4 12h1v1h-1zM6 12h1v1h-1zM7 12h1v1h-1zM8 12h1v1h-1zM9 12h1v1h-1zM10 12h1v1h-1zM13 12h1v1h-1zM14 12h1v1h-1zM20 12h1v1h-1zM21 12h1v1h-1zM23 12h1v1h-1zM24 12h1v1h-1zM25 12h1v1h-1zM26 12h1v1h-1zM27 12h1v1h-1zM28 12h1v1h-1zM29 12h1v1h-1zM30 12h1v1h-1zM31 12h1v1h-1zM32 12h1v1h-1zM35 12h1v1h-1zM36 12h1v1h-1zM38 12h1v1h-1zM39 12h1v1h-1zM40 12h1v1h-1zM42 12h1v1h-1zM43 12h1v1h-1zM44 12h1v1h-1zM45 12h1v1h-1zM46 12h1v1h-1zM6 13h1v1h-1zM9 13h1v1h-1zM15 13h1v1h-1zM16 13h1v1h-1zM18 13h1v1h-1zM22 13h1v1h-1zM24 13h1v1h-1zM25 13h1v1h-1zM27 13h1v1h-1zM28 13h1v1h-1zM29 13h1v1h-1zM32 13h1v1h-1zM33 13h1v1h-1zM34 13h1v1h-1zM36 13h1v1h-1zM37 13h1v1h-1zM38 13h1v1h-1zM40 13h1v1h-1zM43 13h1v1h-1zM44 13h1v1h-1zM46 13h1v1h-1zM5 14h1v1h-1zM6 14h1v1h-1zM9 14h1v1h-1zM10 14h1v1h-1zM11 14h1v1h-1zM12 14h1v1h-1zM13 14h1v1h-1zM14 14h1v1h-1zM15 14h1v1h-1zM18 14h1v1h-1zM19 14h1v1h-1zM20 14h1v1h-1zM22 14h1v1h-1zM23 14h1v1h-1zM25 14h1v1h-1zM26 14h1v1h-1zM28 14h1v1h-1zM31 14h1v1h-1zM39 14h1v1h-1zM45 14h1v1h-1zM4 15h1v1h-1zM5 15h1v1h-1zM6 15h1v1h-1zM8 15h1v1h-1zM9 15h1v1h-1zM11 15h1v1h-1zM12 15h1v1h-1zM17 15h1v1h-1zM19 15h1v1h-1zM21 15h1v1h-1zM26 15h1v1h-1zM27 15h1v1h-1zM28 15h1v1h-1zM32 15h1v1h-1zM33 15h1v1h-1zM34 15h1v1h-1zM35 15h1v1h-1zM36 15h1v1h-1zM37 15h1v1h-1zM38 15h1v1h-1zM39 15h1v1h-1zM40 15h1v1h-1zM42 15h1v1h-1zM45 15h1v1h-1zM46 15h1v1h-1zM4 16h1v1h-1zM7 16h1v1h-1zM8 16h1v1h-1zM10 16h1v1h-1zM12 16h1v1h-1zM13 16h1v1h-1zM14 16h1v1h-1zM17 16h1v1h-1zM18 16h1v1h-1zM23 16h1v1h-1zM25 16h1v1h-1zM26 16h1v1h-1zM28 16h1v1h-1zM30 16h1v1h-1zM35 16h1v1h-1zM38 16h1v1h-1zM39 16h1v1h-1zM41 16h1v1h-1zM42 16h1v1h-1zM43 16h1v1h-1zM45 16h1v1h-1zM4 17h1v1h-1zM7 17h1v1h-1zM12 17h1v1h-1zM16 17h1v1h-1zM17 17h1v1h-1zM19 17h1v1h-1zM20 17h1v1h-1zM26 17h1v1h-1zM28 17h1v1h-1zM29 17h1v1h-1zM31 17h1v1h-1zM33 17h1v1h-1zM35 17h1v1h-1zM36 17h1v1h-1zM37 17h1v1h-1zM38 17h1v1h-1zM39 17h1v1h-1zM40 17h1v1h-1zM42 17h1v1h-1zM43 17h1v1h-1zM44 17h1v1h-1zM46 17h1v1h-1zM47 17h1v1h-1zM48 17h1v1h-1zM6 18h1v1h-1zM7 18h1v1h-1zM10 18h1v1h-1zM13 18h1v1h-1zM15 18h1v1h-1zM18 18h1v1h-1zM21 18h1v1h-1zM22 18h1v1h-1zM24 18h1v1h-1zM25 18h1v1h-1zM26 18h1v1h-1zM27 18h1v1h-1zM29 18h1v1h-1zM30 18h1v1h-1zM31 18h1v1h-1zM32 18h1v1h-1zM33 18h1v1h-1zM36 18h1v1h-1zM37 18h1v1h-1zM38 18h1v1h-1zM39 18h1v1h-1zM41 18h1v1h-1zM42 18h1v1h-1zM45 18h1v1h-1zM48 18h1v1h-1zM9 19h1v1h-1zM12 19h1v1h-1zM14 19h1v1h-1zM15 19h1v1h-1zM18 19h1v1h-1zM19 19h1v1h-1zM22 19h1v1h-1zM26 19h1v1h-1zM28 19h1v1h-1zM31 19h1v1h-1zM32 19h1v1h-1zM34 19h1v1h-1zM35 19h1v1h-1zM36 19h1v1h-1zM37 19h1v1h-1zM38 19h1v1h-1zM40 19h1v1h-1zM41 19h1v1h-1zM43 19h1v1h-1zM44 19h1v1h-1zM5 20h1v1h-1zM10 20h1v1h-1zM12 20h1v1h-1zM13 20h1v1h-1zM14 20h1v1h-1zM15 20h1v1h-1zM16 20h1v1h-1zM18 20h1v1h-1zM20 20h1v1h-1zM22 20h1v1h-1zM24 20h1v1h-1zM25 20h1v1h-1zM28 20h1v1h-1zM30 20h1v1h-1zM31 20h1v1h-1zM32 20h1v1h-1zM33 20h1v1h-1zM36 20h1v1h-1zM38 20h1v1h-1zM39 20h1v1h-1zM40 20h1v1h-1zM41 20h1v1h-1zM42 20h1v1h-1zM43 20h1v1h-1zM44 20h1v1h-1zM48 20h1v1h-1zM5 21h1v1h-1zM6 21h1v1h-1zM9 21h1v1h-1zM11 21h1v1h-1zM12 21h1v1h-1zM14 21h1v1h-1zM15 21h1v1h-1zM16 21h1v1h-1zM19 21h1v1h-1zM20 21h1v1h-1zM22 21h1v1h-1zM23 21h1v1h-1zM24 21h1v1h-1zM25 21h1v1h-1zM28 21h1v1h-1zM29 21h1v1h-1zM30 21h1v1h-1zM31 21h1v1h-1zM32 21h1v1h-1zM34 21h1v1h-1zM35 21h1v1h-1zM36 21h1v1h-1zM40 21h1v1h-1zM42 21h1v1h-1zM43 21h1v1h-1zM44 21h1v1h-1zM46 21h1v1h-1zM4 22h1v1h-1zM6 22h1v1h-1zM7 22h1v1h-1zM8 22h1v1h-1zM10 22h1v1h-1zM11 22h1v1h-1zM12 22h1v1h-1zM13 22h1v1h-1zM14 22h1v1h-1zM15 22h1v1h-1zM17 22h1v1h-1zM18 22h1v1h-1zM19 22h1v1h-1zM21 22h1v1h-1zM22 22h1v1h-1zM28 22h1v1h-1zM29 22h1v1h-1zM31 22h1v1h-1zM33 22h1v1h-1zM34 22h1v1h-1zM36 22h1v1h-1zM37 22h1v1h-1zM38 22h1v1h-1zM39 22h1v1h-1zM41 22h1v1h-1zM43 22h1v1h-1zM45 22h1v1h-1zM47 22h1v1h-1zM8 23h1v1h-1zM11 23h1v1h-1zM12 23h1v1h-1zM15 23h1v1h-1zM17 23h1v1h-1zM18 23h1v1h-1zM19 23h1v1h-1zM22 23h1v1h-1zM24 23h1v1h-1zM25 23h1v1h-1zM26 23h1v1h-1zM28 23h1v1h-1zM31 23h1v1h-1zM32 23h1v1h-1zM35 23h1v1h-1zM37 23h1v1h-1zM40 23h1v1h-1zM41 23h1v1h-1zM43 23h1v1h-1zM45 23h1v1h-1zM46 23h1v1h-1zM47 23h1v1h-1zM4 24h1v1h-1zM5 24h1v1h-1zM6 24h1v1h-1zM7 24h1v1h-1zM8 24h1v1h-1zM9 24h1v1h-1zM10 24h1v1h-1zM11 24h1v1h-1zM12 24h1v1h-1zM13 24h1v1h-1zM14 24h1v1h-1zM16 24h1v1h-1zM17 24h1v1h-1zM21 24h1v1h-1zM24 24h1v1h-1zM25 24h1v1h-1zM26 24h1v1h-1zM27 24h1v1h-1zM28 24h1v1h-1zM30 24h1v1h-1zM33 24h1v1h-1zM34 24h1v1h-1zM35 24h1v1h-1zM40 24h1v1h-1zM41 24h1v1h-1zM42 24h1v1h-1zM43 24h1v1h-1zM44 24h1v1h-1zM46 24h1v1h-1zM5 25h1v1h-1zM6 25h1v1h-1zM8 25h1v1h-1zM12 25h1v1h-1zM13 25h1v1h-1zM14 25h1v1h-1zM15 25h1v1h-1zM20 25h1v1h-1zM21 25h1v1h-1zM22 25h1v1h-1zM24 25h1v1h-1zM28 25h1v1h-1zM30 25h1v1h-1zM32 25h1v1h-1zM33 25h1v1h-1zM34 25h1v1h-1zM35 25h1v1h-1zM36 25h1v1h-1zM38 25h1v1h-1zM40 25h1v1h-1zM44 25h1v1h-1zM46 25h1v1h-1zM48 25h1v1h-1zM7 26h1v1h-1zM8 26h1v1h-1zM10 26h1v1h-1zM12 26h1v1h-1zM13 26h1v1h-1zM16 26h1v1h-1zM17 26h1v1h-1zM18 26h1v1h-1zM20 26h1v1h-1zM22 26h1v1h-1zM23 26h1v1h-1zM24 26h1v1h-1zM26 26h1v1h-1zM28 26h1v1h-1zM29 26h1v1h-1zM30 26h1v1h-1zM31 26h1v1h-1zM32 26h1v1h-1zM33 26h1v1h-1zM40 26h1v1h-1zM42 26h1v1h-1zM44 26h1v1h-1zM45 26h1v1h-1zM48 26h1v1h-1zM8 27h1v1h-1zM12 27h1v1h-1zM16 27h1v1h-1zM17 27h1v1h-1zM20 27h1v1h-1zM21 27h1v1h-1zM22 27h1v1h-1zM24 27h1v1h-1zM28 27h1v1h-1zM30 27h1v1h-1zM32 27h1v1h-1zM33 27h1v1h-1zM35 27h1v1h-1zM37 27h1v1h-1zM40 27h1v1h-1zM44 27h1v1h-1zM46 27h1v1h-1zM47 27h1v1h-1zM48 27h1v1h-1zM4 28h1v1h-1zM5 28h1v1h-1zM7 28h1v1h-1zM8 28h1v1h-1zM9 28h1v1h-1zM10 28h1v1h-1zM11 28h1v1h-1zM12 28h1v1h-1zM13 28h1v1h-1zM14 28h1v1h-1zM16 28h1v1h-1zM17 28h1v1h-1zM19 28h1v1h-1zM22 28h1v1h-1zM23 28h1v1h-1zM24 28h1v1h-1zM25 28h1v1h-1zM26 28h1v1h-1zM27 28h1v1h-1zM28 28h1v1h-1zM29 28h1v1h-1zM30 28h1v1h-1zM34 28h1v1h-1zM35 28h1v1h-1zM36 28h1v1h-1zM39 28h1v1h-1zM40 28h1v1h-1zM41 28h1v1h-1zM42 28h1v1h-1zM43 28h1v1h-1zM44 28h1v1h-1zM48 28h1v1h-1zM4 29h1v1h-1zM5 29h1v1h-1zM11 29h1v1h-1zM12 29h1v1h-1zM13 29h1v1h-1zM14 29h1v1h-1zM16 29h1v1h-1zM19 29h1v1h-1zM20 29h1v1h-1zM21 29h1v1h-1zM22 29h1v1h-1zM23 29h1v1h-1zM24 29h1v1h-1zM25 29h1v1h-1zM26 29h1v1h-1zM28 29h1v1h-1zM29 29h1v1h-1zM30 29h1v1h-1zM33 29h1v1h-1zM34 29h1v1h-1zM36 29h1v1h-1zM40 29h1v1h-1zM41 29h1v1h-1zM42 29h1v1h-1zM44 29h1v1h-1zM5 30h1v1h-1zM8 30h1v1h-1zM10 30h1v1h-1zM11 30h1v1h-1zM12 30h1v1h-1zM13 30h1v1h-1zM14 30h1v1h-1zM15 30h1v1h-1zM18 30h1v1h-1zM24 30h1v1h-1zM28 30h1v1h-1zM31 30h1v1h-1zM36 30h1v1h-1zM38 30h1v1h-1zM40 30h1v1h-1zM44 30h1v1h-1zM45 30h1v1h-1zM46 30h1v1h-1zM48 30h1v1h-1zM5 31h1v1h-1zM6 31h1v1h-1zM8 31h1v1h-1zM14 31h1v1h-1zM15 31h1v1h-1zM20 31h1v1h-1zM23 31h1v1h-1zM31 31h1v1h-1zM35 31h1v1h-1zM36 31h1v1h-1zM37 31h1v1h-1zM38 31h1v1h-1zM39 31h1v1h-1zM41 31h1v1h-1zM43 31h1v1h-1zM45 31h1v1h-1zM46 31h1v1h-1zM47 31h1v1h-1zM48 31h1v1h-1zM4 32h1v1h-1zM6 32h1v1h-1zM7 32h1v1h-1zM8 32h1v1h-1zM9 32h1v1h-1zM10 32h1v1h-1zM11 32h1v1h-1zM12 32h1v1h-1zM13 32h1v1h-1zM14 32h1v1h-1zM15 32h1v1h-1zM16 32h1v1h-1zM18 32h1v1h-1zM19 32h1v1h-1zM21 32h1v1h-1zM22 32h1v1h-1zM23 32h1v1h-1zM26 32h1v1h-1zM27 32h1v1h-1zM28 32h1v1h-1zM31 32h1v1h-1zM33 32h1v1h-1zM34 32h1v1h-1zM35 32h1v1h-1zM38 32h1v1h-1zM41 32h1v1h-1zM45 32h1v1h-1zM4 33h1v1h-1zM5 33h1v1h-1zM6 33h1v1h-1zM11 33h1v1h-1zM12 33h1v1h-1zM13 33h1v1h-1zM17 33h1v1h-1zM20 33h1v1h-1zM24 33h1v1h-1zM26 33h1v1h-1zM28 33h1v1h-1zM29 33h1v1h-1zM31 33h1v1h-1zM33 33h1v1h-1zM35 33h1v1h-1zM36 33h1v1h-1zM37 33h1v1h-1zM38 33h1v1h-1zM39 33h1v1h-1zM41 33h1v1h-1zM42 33h1v1h-1zM43 33h1v1h-1zM44 33h1v1h-1zM47 33h1v1h-1zM7 34h1v1h-1zM8 34h1v1h-1zM9 34h1v1h-1zM10 34h1v1h-1zM11 34h1v1h-1zM13 34h1v1h-1zM16 34h1v1h-1zM20 34h1v1h-1zM22 34h1v1h-1zM23 34h1v1h-1zM25 34h1v1h-1zM26 34h1v1h-1zM28 34h1v1h-1zM31 34h1v1h-1zM32 34h1v1h-1zM33 34h1v1h-1zM34 34h1v1h-1zM37 34h1v1h-1zM38 34h1v1h-1zM40 34h1v1h-1zM43 34h1v1h-1zM46 34h1v1h-1zM48 34h1v1h-1zM6 35h1v1h-1zM7 35h1v1h-1zM8 35h1v1h-1zM12 35h1v1h-1zM13 35h1v1h-1zM15 35h1v1h-1zM17 35h1v1h-1zM18 35h1v1h-1zM19 35h1v1h-1zM22 35h1v1h-1zM23 35h1v1h-1zM24 35h1v1h-1zM25 35h1v1h-1zM26 35h1v1h-1zM27 35h1v1h-1zM29 35h1v1h-1zM30 35h1v1h-1zM32 35h1v1h-1zM34 35h1v1h-1zM35 35h1v1h-1zM36 35h1v1h-1zM37 35h1v1h-1zM38 35h1v1h-1zM40 35h1v1h-1zM42 35h1v1h-1zM43 35h1v1h-1zM44 35h1v1h-1zM46 35h1v1h-1zM4 36h1v1h-1zM7 36h1v1h-1zM10 36h1v1h-1zM11 36h1v1h-1zM12 36h1v1h-1zM14 36h1v1h-1zM15 36h1v1h-1zM18 36h1v1h-1zM19 36h1v1h-1zM22 36h1v1h-1zM23 36h1v1h-1zM24 36h1v1h-1zM26 36h1v1h-1zM30 36h1v1h-1zM33 36h1v1h-1zM35 36h1v1h-1zM37 36h1v1h-1zM40 36h1v1h-1zM43 36h1v1h-1zM45 36h1v1h-1zM46 36h1v1h-1zM47 36h1v1h-1zM48 36h1v1h-1zM6 37h1v1h-1zM11 37h1v1h-1zM12 37h1v1h-1zM13 37h1v1h-1zM14 37h1v1h-1zM17 37h1v1h-1zM19 37h1v1h-1zM22 37h1v1h-1zM24 37h1v1h-1zM27 37h1v1h-1zM29 37h1v1h-1zM31 37h1v1h-1zM34 37h1v1h-1zM35 37h1v1h-1zM36 37h1v1h-1zM37 37h1v1h-1zM39 37h1v1h-1zM40 37h1v1h-1zM41 37h1v1h-1zM42 37h1v1h-1zM46 37h1v1h-1zM8 38h1v1h-1zM10 38h1v1h-1zM11 38h1v1h-1zM16 38h1v1h-1zM18 38h1v1h-1zM22 38h1v1h-1zM23 38h1v1h-1zM25 38h1v1h-1zM31 38h1v1h-1zM33 38h1v1h-1zM34 38h1v1h-1zM36 38h1v1h-1zM37 38h1v1h-1zM38 38h1v1h-1zM39 38h1v1h-1zM41 38h1v1h-1zM43 38h1v1h-1zM44 38h1v1h-1zM46 38h1v1h-1zM47 38h1v1h-1zM5 39h1v1h-1zM6 39h1v1h-1zM7 39h1v1h-1zM8 39h1v1h-1zM11 39h1v1h-1zM16 39h1v1h-1zM19 39h1v1h-1zM20 39h1v1h-1zM22 39h1v1h-1zM30 39h1v1h-1zM32 39h1v1h-1zM34 39h1v1h-1zM36 39h1v1h-1zM37 39h1v1h-1zM38 39h1v1h-1zM41 39h1v1h-1zM42 39h1v1h-1zM45 39h1v1h-1zM46 39h1v1h-1zM47 39h1v1h-1zM48 39h1v1h-1zM4 40h1v1h-1zM7 40h1v1h-1zM8 40h1v1h-1zM10 40h1v1h-1zM11 40h1v1h-1zM15 40h1v1h-1zM16 40h1v1h-1zM17 40h1v1h-1zM19 40h1v1h-1zM22 40h1v1h-1zM23 40h1v1h-1zM24 40h1v1h-1zM25 40h1v1h-1zM26 40h1v1h-1zM27 40h1v1h-1zM28 40h1v1h-1zM33 40h1v1h-1zM35 40h1v1h-1zM38 40h1v1h-1zM40 40h1v1h-1zM41 40h1v1h-1zM42 40h1v1h-1zM43 40h1v1h-1zM44 40h1v1h-1zM46 40h1v1h-1zM47 40h1v1h-1zM48 40h1v1h-1zM12 41h1v1h-1zM13 41h1v1h-1zM14 41h1v1h-1zM16 41h1v1h-1zM23 41h1v1h-1zM24 41h1v1h-1zM28 41h1v1h-1zM32 41h1v1h-1zM34 41h1v1h-1zM36 41h1v1h-1zM37 41h1v1h-1zM40 41h1v1h-1zM44 41h1v1h-1zM45 41h1v1h-1zM46 41h1v1h-1zM4 42h1v1h-1zM5 42h1v1h-1zM6 42h1v1h-1zM7 42h1v1h-1zM8 42h1v1h-1zM9 42h1v1h-1zM10 42h1v1h-1zM13 42h1v1h-1zM14 42h1v1h-1zM16 42h1v1h-1zM17 42h1v1h-1zM19 42h1v1h-1zM20 42h1v1h-1zM24 42h1v1h-1zM26 42h1v1h-1zM28 42h1v1h-1zM31 42h1v1h-1zM32 42h1v1h-1zM33 42h1v1h-1zM34 42h1v1h-1zM35 42h1v1h-1zM40 42h1v1h-1zM42 42h1v1h-1zM44 42h1v1h-1zM45 42h1v1h-1zM46 42h1v1h-1zM4 43h1v1h-1zM10 43h1v1h-1zM12 43h1v1h-1zM13 43h1v1h-1zM15 43h1v1h-1zM16 43h1v1h-1zM17 43h1v1h-1zM19 43h1v1h-1zM23 43h1v1h-1zM24 43h1v1h-1zM28 43h1v1h-1zM34 43h1v1h-1zM37 43h1v1h-1zM40 43h1v1h-1zM44 43h1v1h-1zM46 43h1v1h-1zM47 43h1v1h-1zM48 43h1v1h-1zM4 44h1v1h-1zM6 44h1v1h-1zM7 44h1v1h-1zM8 44h1v1h-1zM10 44h1v1h-1zM12 44h1v1h-1zM14 44h1v1h-1zM16 44h1v1h-1zM17 44h1v1h-1zM18 44h1v1h-1zM19 44h1v1h-1zM20 44h1v1h-1zM22 44h1v1h-1zM23 44h1v1h-1zM24 44h1v1h-1zM25 44h1v1h-1zM26 44h1v1h-1zM27 44h1v1h-1zM28 44h1v1h-1zM29 44h1v1h-1zM31 44h1v1h-1zM34 44h1v1h-1zM35 44h1v1h-1zM36 44h1v1h-1zM38 44h1v1h-1zM40 44h1v1h-1zM41 44h1v1h-1zM42 44h1v1h-1zM43 44h1v1h-1zM44 44h1v1h-1zM46 44h1v1h-1zM4 45h1v1h-1zM6 45h1v1h-1zM7 45h1v1h-1zM8 45h1v1h-1zM10 45h1v1h-1zM12 45h1v1h-1zM13 45h1v1h-1zM14 45h1v1h-1zM17 45h1v1h-1zM18 45h1v1h-1zM21 45h1v1h-1zM22 45h1v1h-1zM24 45h1v1h-1zM25 45h1v1h-1zM28 45h1v1h-1zM30 45h1v1h-1zM32 45h1v1h-1zM33 45h1v1h-1zM34 45h1v1h-1zM37 45h1v1h-1zM43 45h1v1h-1zM44 45h1v1h-1zM46 45h1v1h-1zM4 46h1v1h-1zM6 46h1v1h-1zM7 46h1v1h-1zM8 46h1v1h-1zM10 46h1v1h-1zM12 46h1v1h-1zM13 46h1v1h-1zM18 46h1v1h-1zM22 46h1v1h-1zM23 46h1v1h-1zM24 46h1v1h-1zM28 46h1v1h-1zM31 46h1v1h-1zM32 46h1v1h-1zM38 46h1v1h-1zM40 46h1v1h-1zM41 46h1v1h-1zM42 46h1v1h-1zM43 46h1v1h-1zM44 46h1v1h-1zM45 46h1v1h-1zM4 47h1v1h-1zM10 47h1v1h-1zM13 47h1v1h-1zM15 47h1v1h-1zM16 47h1v1h-1zM17 47h1v1h-1zM18 47h1v1h-1zM19 47h1v1h-1zM20 47h1v1h-1zM23 47h1v1h-1zM25 47h1v1h-1zM31 47h1v1h-1zM36 47h1v1h-1zM37 47h1v1h-1zM39 47h1v1h-1zM44 47h1v1h-1zM45 47h1v1h-1zM47 47h1v1h-1zM4 48h1v1h-1zM5 48h1v1h-1zM6 48h1v1h-1zM7 48h1v1h-1zM8 48h1v1h-1zM9 48h1v1h-1zM10 48h1v1h-1zM12 48h1v1h-1zM15 48h1v1h-1zM16 48h1v1h-1zM19 48h1v1h-1zM22 48h1v1h-1zM26 48h1v1h-1zM28 48h1v1h-1zM29 48h1v1h-1zM30 48h1v1h-1zM31 48h1v1h-1zM33 48h1v1h-1zM34 48h1v1h-1zM35 48h1v1h-1zM38 48h1v1h-1zM39 48h1v1h-1zM40 48h1v1h-1zM45 48h1v1h-1zM46 48h1v1h-1z" />
            </svg>
          </div>
          <p className="mt-3 text-center text-[11px] text-white/60">Aponte a câmera do app do banco</p>
          <button type="button" onClick={copyPix} className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-white/10 px-2 py-3 text-xs font-bold transition hover:bg-white/20"><Copy className="size-4" />{pixStatus || "Copiar código Pix"}</button>
          </>
        ) : null}
      </div>

      <div
        key={slide.title}
        className="rise-in absolute inset-y-0 left-0 z-10 flex w-full max-w-[48rem] flex-col justify-center gap-3 pr-6 pl-[clamp(28px,3.5vw,56px)] pt-8 pb-24 drop-shadow-[0_2px_18px_rgba(0,0,0,0.65)]"
      >
        {/* Dimensionado pra tela cheia (1920×1080, hero de ~1685px com a
            sidebar): bloco de 48rem sem padding direito desperdiçado
            deixa ~688px úteis, e a linha mais longa ("The Legend of
            Zelda:") cabe inteira nos 56px do título — com o bloco antigo
            de 36rem ela quebrava de novo dentro da linha fixada.
            nowrap trava a quebra controlada em no máximo 2 linhas. */}
        <h1
          aria-label={slide.title}
          className="text-[clamp(26px,min(2.9vw,5.2vh),56px)] leading-[1.04] font-bold tracking-[-0.03em]"
        >
          {slide.titleLines.map((line) => (
            <span key={line} aria-hidden="true" className="block whitespace-nowrap">
              {line}
            </span>
          ))}
        </h1>
        <p className="line-clamp-2 max-w-lg text-base font-semibold text-pretty">{slide.subtitle}</p>
        {slide.cta ? (
          <Link
            to={slide.href}
            search={slide.search ?? {}}
            className="mt-1.5 flex w-fit items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground shadow-lg shadow-primary/30 transition hover:brightness-110"
          >
            {slide.cta}
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        ) : null}
      </div>

      <div className="absolute right-8 bottom-24 z-10 flex items-center gap-2 rounded-full bg-black/35 px-2 py-1.5 backdrop-blur-sm">
        <div className="flex items-center gap-2">
          {heroSlides.map((s, i) => (
            <button
              key={artKeyOf(s)}
              type="button"
              onClick={() => goTo(i)}
              aria-label={`Ir para o destaque ${i + 1}`}
              aria-current={i === index}
              className={cn(
                "relative h-2.5 overflow-hidden rounded-full bg-foreground/30 transition-[width] duration-300 ease-out motion-reduce:transition-none hover:bg-foreground/50",
                i === index ? "w-[34px]" : "w-2.5",
              )}
            >
              {i === index ? (
                <span
                  key={cycle}
                  aria-hidden="true"
                  className="hero-dot-progress absolute inset-0 origin-left rounded-full bg-primary"
                  style={{ animationDuration: `${SLIDE_MS}ms` }}
                />
              ) : null}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
