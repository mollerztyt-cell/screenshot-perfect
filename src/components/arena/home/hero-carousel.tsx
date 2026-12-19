import { useEffect, useState } from "react";
import { ArrowRight, ChevronDown, Pause, Play } from "lucide-react";
import Image from "@/components/arena/image";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ToastButton } from "@/components/arena/toast-button";
import { heroSlides } from "@/lib/data";
import { cn } from "@/lib/utils";

export function HeroCarousel() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updatePreference = () => setPaused(motion.matches);
    updatePreference();
    motion.addEventListener("change", updatePreference);
    return () => motion.removeEventListener("change", updatePreference);
  }, []);

  useEffect(() => {
    if (paused) return;
    const id = setInterval(() => setIndex((i) => (i + 1) % heroSlides.length), 7000);
    return () => clearInterval(id);
  }, [paused]);

  const slide = heroSlides[index] ?? heroSlides[0]!;

  return (
    <section
      aria-roledescription="carrossel"
      aria-label="Destaques"
      className="relative h-[max(620px,72.5dvh)] w-full overflow-hidden"
    >
      {heroSlides.map((s, i) => (
        <Image
          key={s.title}
          src={s.image}
          alt=""
          fill
          priority={i === 0}
          loading="eager"
          sizes="100vw"
          className={cn(
            "object-cover object-center transition-opacity duration-500 ease-out motion-reduce:transition-none",
            i === index ? "opacity-100" : "opacity-0",
          )}
        />
      ))}
      <div className="absolute inset-0 bg-linear-to-r from-background/80 via-background/20 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 h-72 bg-linear-to-t from-background via-background/80 to-transparent" />

      <Popover>
        <PopoverTrigger asChild>
          <button type="button" className="absolute top-16 right-8 z-10 flex items-center gap-2 rounded-full bg-background/70 px-4 py-2.5 text-xs font-bold backdrop-blur hover:bg-background">
            Apoie o projeto <ChevronDown className="size-3.5" aria-hidden="true" />
          </button>
        </PopoverTrigger>
        <PopoverContent align="end" sideOffset={12} className="w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-violet-400/20 bg-[#15121e] p-5 text-white shadow-2xl">
          <h2 className="text-lg font-bold">Apoie a Vyron</h2>
          <p className="mt-1 text-sm text-white/70">Escaneie o QR Code com seu banco para contribuir via Pix.</p>
          <svg viewBox="0 0 57 57" role="img" aria-label="QR Code Pix de apoio" shapeRendering="crispEdges" className="mx-auto mt-4 block w-full max-w-[228px] rounded-xl bg-white">
            <path fill="#000" d="M4 4h1v1h-1zM5 4h1v1h-1zM6 4h1v1h-1zM7 4h1v1h-1zM8 4h1v1h-1zM9 4h1v1h-1zM10 4h1v1h-1zM12 4h1v1h-1zM13 4h1v1h-1zM16 4h1v1h-1zM20 4h1v1h-1zM21 4h1v1h-1zM23 4h1v1h-1zM26 4h1v1h-1zM27 4h1v1h-1zM28 4h1v1h-1zM29 4h1v1h-1zM30 4h1v1h-1zM32 4h1v1h-1zM33 4h1v1h-1zM34 4h1v1h-1zM36 4h1v1h-1zM37 4h1v1h-1zM38 4h1v1h-1zM40 4h1v1h-1zM44 4h1v1h-1zM46 4h1v1h-1zM47 4h1v1h-1zM48 4h1v1h-1zM49 4h1v1h-1zM50 4h1v1h-1zM51 4h1v1h-1zM52 4h1v1h-1zM4 5h1v1h-1zM10 5h1v1h-1zM12 5h1v1h-1zM13 5h1v1h-1zM14 5h1v1h-1zM15 5h1v1h-1zM16 5h1v1h-1zM18 5h1v1h-1zM21 5h1v1h-1zM23 5h1v1h-1zM26 5h1v1h-1zM27 5h1v1h-1zM28 5h1v1h-1zM30 5h1v1h-1zM33 5h1v1h-1zM34 5h1v1h-1zM35 5h1v1h-1zM36 5h1v1h-1zM37 5h1v1h-1zM40 5h1v1h-1zM41 5h1v1h-1zM42 5h1v1h-1zM43 5h1v1h-1zM44 5h1v1h-1zM46 5h1v1h-1zM52 5h1v1h-1zM4 6h1v1h-1zM6 6h1v1h-1zM7 6h1v1h-1zM8 6h1v1h-1zM10 6h1v1h-1zM12 6h1v1h-1zM13 6h1v1h-1zM14 6h1v1h-1zM15 6h1v1h-1zM17 6h1v1h-1zM18 6h1v1h-1zM19 6h1v1h-1zM25 6h1v1h-1zM27 6h1v1h-1zM28 6h1v1h-1zM29 6h1v1h-1zM30 6h1v1h-1zM31 6h1v1h-1zM32 6h1v1h-1zM34 6h1v1h-1zM35 6h1v1h-1zM37 6h1v1h-1zM38 6h1v1h-1zM39 6h1v1h-1zM40 6h1v1h-1zM41 6h1v1h-1zM43 6h1v1h-1zM44 6h1v1h-1zM46 6h1v1h-1zM48 6h1v1h-1zM49 6h1v1h-1zM50 6h1v1h-1zM52 6h1v1h-1zM4 7h1v1h-1zM6 7h1v1h-1zM7 7h1v1h-1zM8 7h1v1h-1zM10 7h1v1h-1zM13 7h1v1h-1zM16 7h1v1h-1zM17 7h1v1h-1zM19 7h1v1h-1zM20 7h1v1h-1zM23 7h1v1h-1zM24 7h1v1h-1zM26 7h1v1h-1zM28 7h1v1h-1zM30 7h1v1h-1zM32 7h1v1h-1zM35 7h1v1h-1zM40 7h1v1h-1zM43 7h1v1h-1zM46 7h1v1h-1zM48 7h1v1h-1zM49 7h1v1h-1zM50 7h1v1h-1zM52 7h1v1h-1zM4 8h1v1h-1zM6 8h1v1h-1zM7 8h1v1h-1zM8 8h1v1h-1zM10 8h1v1h-1zM12 8h1v1h-1zM14 8h1v1h-1zM15 8h1v1h-1zM17 8h1v1h-1zM20 8h1v1h-1zM24 8h1v1h-1zM25 8h1v1h-1zM26 8h1v1h-1zM27 8h1v1h-1zM28 8h1v1h-1zM29 8h1v1h-1zM30 8h1v1h-1zM32 8h1v1h-1zM34 8h1v1h-1zM37 8h1v1h-1zM39 8h1v1h-1zM41 8h1v1h-1zM46 8h1v1h-1zM48 8h1v1h-1zM49 8h1v1h-1zM50 8h1v1h-1zM52 8h1v1h-1zM4 9h1v1h-1zM10 9h1v1h-1zM14 9h1v1h-1zM16 9h1v1h-1zM18 9h1v1h-1zM21 9h1v1h-1zM23 9h1v1h-1zM26 9h1v1h-1zM30 9h1v1h-1zM32 9h1v1h-1zM33 9h1v1h-1zM35 9h1v1h-1zM40 9h1v1h-1zM41 9h1v1h-1zM42 9h1v1h-1zM46 9h1v1h-1zM52 9h1v1h-1zM4 10h1v1h-1zM5 10h1v1h-1zM6 10h1v1h-1zM7 10h1v1h-1zM8 10h1v1h-1zM9 10h1v1h-1zM10 10h1v1h-1zM12 10h1v1h-1zM14 10h1v1h-1zM16 10h1v1h-1zM18 10h1v1h-1zM20 10h1v1h-1zM22 10h1v1h-1zM24 10h1v1h-1zM26 10h1v1h-1zM28 10h1v1h-1zM30 10h1v1h-1zM32 10h1v1h-1zM34 10h1v1h-1zM36 10h1v1h-1zM38 10h1v1h-1zM40 10h1v1h-1zM42 10h1v1h-1zM44 10h1v1h-1zM46 10h1v1h-1zM47 10h1v1h-1zM48 10h1v1h-1zM49 10h1v1h-1zM50 10h1v1h-1zM51 10h1v1h-1zM52 10h1v1h-1zM13 11h1v1h-1zM14 11h1v1h-1zM15 11h1v1h-1zM17 11h1v1h-1zM19 11h1v1h-1zM20 11h1v1h-1zM22 11h1v1h-1zM23 11h1v1h-1zM24 11h1v1h-1zM26 11h1v1h-1zM30 11h1v1h-1zM34 11h1v1h-1zM35 11h1v1h-1zM36 11h1v1h-1zM42 11h1v1h-1zM43 11h1v1h-1zM4 12h1v1h-1zM7 12h1v1h-1zM8 12h1v1h-1zM9 12h1v1h-1zM10 12h1v1h-1zM11 12h1v1h-1zM12 12h1v1h-1zM13 12h1v1h-1zM15 12h1v1h-1zM18 12h1v1h-1zM19 12h1v1h-1zM21 12h1v1h-1zM25 12h1v1h-1zM26 12h1v1h-1zM27 12h1v1h-1zM28 12h1v1h-1zM29 12h1v1h-1zM30 12h1v1h-1zM31 12h1v1h-1zM32 12h1v1h-1zM34 12h1v1h-1zM35 12h1v1h-1zM39 12h1v1h-1zM40 12h1v1h-1zM41 12h1v1h-1zM45 12h1v1h-1zM48 12h1v1h-1zM50 12h1v1h-1zM51 12h1v1h-1zM52 12h1v1h-1zM5 13h1v1h-1zM7 13h1v1h-1zM11 13h1v1h-1zM14 13h1v1h-1zM15 13h1v1h-1zM17 13h1v1h-1zM18 13h1v1h-1zM19 13h1v1h-1zM21 13h1v1h-1zM22 13h1v1h-1zM23 13h1v1h-1zM24 13h1v1h-1zM25 13h1v1h-1zM26 13h1v1h-1zM27 13h1v1h-1zM28 13h1v1h-1zM30 13h1v1h-1zM32 13h1v1h-1zM35 13h1v1h-1zM37 13h1v1h-1zM38 13h1v1h-1zM41 13h1v1h-1zM42 13h1v1h-1zM43 13h1v1h-1zM44 13h1v1h-1zM45 13h1v1h-1zM46 13h1v1h-1zM47 13h1v1h-1zM48 13h1v1h-1zM49 13h1v1h-1zM50 13h1v1h-1zM6 14h1v1h-1zM7 14h1v1h-1zM10 14h1v1h-1zM12 14h1v1h-1zM13 14h1v1h-1zM14 14h1v1h-1zM15 14h1v1h-1zM18 14h1v1h-1zM21 14h1v1h-1zM25 14h1v1h-1zM26 14h1v1h-1zM27 14h1v1h-1zM28 14h1v1h-1zM29 14h1v1h-1zM31 14h1v1h-1zM33 14h1v1h-1zM34 14h1v1h-1zM36 14h1v1h-1zM37 14h1v1h-1zM38 14h1v1h-1zM43 14h1v1h-1zM45 14h1v1h-1zM46 14h1v1h-1zM47 14h1v1h-1zM50 14h1v1h-1zM51 14h1v1h-1zM52 14h1v1h-1zM4 15h1v1h-1zM6 15h1v1h-1zM8 15h1v1h-1zM9 15h1v1h-1zM13 15h1v1h-1zM14 15h1v1h-1zM20 15h1v1h-1zM21 15h1v1h-1zM22 15h1v1h-1zM23 15h1v1h-1zM24 15h1v1h-1zM26 15h1v1h-1zM27 15h1v1h-1zM28 15h1v1h-1zM29 15h1v1h-1zM31 15h1v1h-1zM34 15h1v1h-1zM36 15h1v1h-1zM37 15h1v1h-1zM38 15h1v1h-1zM45 15h1v1h-1zM46 15h1v1h-1zM50 15h1v1h-1zM4 16h1v1h-1zM5 16h1v1h-1zM7 16h1v1h-1zM8 16h1v1h-1zM9 16h1v1h-1zM10 16h1v1h-1zM11 16h1v1h-1zM14 16h1v1h-1zM15 16h1v1h-1zM17 16h1v1h-1zM19 16h1v1h-1zM20 16h1v1h-1zM21 16h1v1h-1zM23 16h1v1h-1zM24 16h1v1h-1zM26 16h1v1h-1zM28 16h1v1h-1zM29 16h1v1h-1zM32 16h1v1h-1zM33 16h1v1h-1zM36 16h1v1h-1zM37 16h1v1h-1zM40 16h1v1h-1zM46 16h1v1h-1zM48 16h1v1h-1zM50 16h1v1h-1zM7 17h1v1h-1zM8 17h1v1h-1zM9 17h1v1h-1zM11 17h1v1h-1zM17 17h1v1h-1zM18 17h1v1h-1zM19 17h1v1h-1zM20 17h1v1h-1zM21 17h1v1h-1zM25 17h1v1h-1zM26 17h1v1h-1zM30 17h1v1h-1zM31 17h1v1h-1zM33 17h1v1h-1zM35 17h1v1h-1zM37 17h1v1h-1zM38 17h1v1h-1zM42 17h1v1h-1zM46 17h1v1h-1zM51 17h1v1h-1zM4 18h1v1h-1zM5 18h1v1h-1zM8 18h1v1h-1zM10 18h1v1h-1zM11 18h1v1h-1zM12 18h1v1h-1zM13 18h1v1h-1zM14 18h1v1h-1zM19 18h1v1h-1zM20 18h1v1h-1zM21 18h1v1h-1zM22 18h1v1h-1zM23 18h1v1h-1zM24 18h1v1h-1zM25 18h1v1h-1zM27 18h1v1h-1zM28 18h1v1h-1zM29 18h1v1h-1zM30 18h1v1h-1zM31 18h1v1h-1zM33 18h1v1h-1zM36 18h1v1h-1zM40 18h1v1h-1zM41 18h1v1h-1zM42 18h1v1h-1zM45 18h1v1h-1zM48 18h1v1h-1zM49 18h1v1h-1zM52 18h1v1h-1zM4 19h1v1h-1zM5 19h1v1h-1zM6 19h1v1h-1zM7 19h1v1h-1zM8 19h1v1h-1zM9 19h1v1h-1zM12 19h1v1h-1zM13 19h1v1h-1zM14 19h1v1h-1zM15 19h1v1h-1zM16 19h1v1h-1zM17 19h1v1h-1zM19 19h1v1h-1zM23 19h1v1h-1zM25 19h1v1h-1zM30 19h1v1h-1zM32 19h1v1h-1zM33 19h1v1h-1zM36 19h1v1h-1zM37 19h1v1h-1zM40 19h1v1h-1zM42 19h1v1h-1zM43 19h1v1h-1zM44 19h1v1h-1zM45 19h1v1h-1zM49 19h1v1h-1zM50 19h1v1h-1zM52 19h1v1h-1zM6 20h1v1h-1zM7 20h1v1h-1zM9 20h1v1h-1zM10 20h1v1h-1zM11 20h1v1h-1zM13 20h1v1h-1zM15 20h1v1h-1zM16 20h1v1h-1zM17 20h1v1h-1zM21 20h1v1h-1zM24 20h1v1h-1zM25 20h1v1h-1zM28 20h1v1h-1zM29 20h1v1h-1zM32 20h1v1h-1zM33 20h1v1h-1zM35 20h1v1h-1zM37 20h1v1h-1zM38 20h1v1h-1zM41 20h1v1h-1zM42 20h1v1h-1zM44 20h1v1h-1zM47 20h1v1h-1zM48 20h1v1h-1zM49 20h1v1h-1zM51 20h1v1h-1zM52 20h1v1h-1zM4 21h1v1h-1zM5 21h1v1h-1zM7 21h1v1h-1zM8 21h1v1h-1zM9 21h1v1h-1zM11 21h1v1h-1zM13 21h1v1h-1zM14 21h1v1h-1zM18 21h1v1h-1zM19 21h1v1h-1zM20 21h1v1h-1zM21 21h1v1h-1zM24 21h1v1h-1zM26 21h1v1h-1zM28 21h1v1h-1zM29 21h1v1h-1zM36 21h1v1h-1zM37 21h1v1h-1zM39 21h1v1h-1zM41 21h1v1h-1zM43 21h1v1h-1zM44 21h1v1h-1zM46 21h1v1h-1zM48 21h1v1h-1zM50 21h1v1h-1zM51 21h1v1h-1zM52 21h1v1h-1zM5 22h1v1h-1zM10 22h1v1h-1zM13 22h1v1h-1zM14 22h1v1h-1zM17 22h1v1h-1zM21 22h1v1h-1zM22 22h1v1h-1zM27 22h1v1h-1zM30 22h1v1h-1zM33 22h1v1h-1zM34 22h1v1h-1zM37 22h1v1h-1zM38 22h1v1h-1zM44 22h1v1h-1zM45 22h1v1h-1zM46 22h1v1h-1zM48 22h1v1h-1zM49 22h1v1h-1zM50 22h1v1h-1zM51 22h1v1h-1zM52 22h1v1h-1zM5 23h1v1h-1zM8 23h1v1h-1zM11 23h1v1h-1zM12 23h1v1h-1zM18 23h1v1h-1zM19 23h1v1h-1zM22 23h1v1h-1zM23 23h1v1h-1zM25 23h1v1h-1zM27 23h1v1h-1zM31 23h1v1h-1zM32 23h1v1h-1zM34 23h1v1h-1zM36 23h1v1h-1zM37 23h1v1h-1zM38 23h1v1h-1zM39 23h1v1h-1zM41 23h1v1h-1zM42 23h1v1h-1zM43 23h1v1h-1zM46 23h1v1h-1zM52 23h1v1h-1zM7 24h1v1h-1zM8 24h1v1h-1zM10 24h1v1h-1zM11 24h1v1h-1zM15 24h1v1h-1zM19 24h1v1h-1zM20 24h1v1h-1zM22 24h1v1h-1zM23 24h1v1h-1zM25 24h1v1h-1zM28 24h1v1h-1zM29 24h1v1h-1zM30 24h1v1h-1zM31 24h1v1h-1zM32 24h1v1h-1zM33 24h1v1h-1zM37 24h1v1h-1zM40 24h1v1h-1zM41 24h1v1h-1zM45 24h1v1h-1zM46 24h1v1h-1zM47 24h1v1h-1zM5 25h1v1h-1zM8 25h1v1h-1zM9 25h1v1h-1zM13 25h1v1h-1zM14 25h1v1h-1zM16 25h1v1h-1zM18 25h1v1h-1zM20 25h1v1h-1zM24 25h1v1h-1zM25 25h1v1h-1zM29 25h1v1h-1zM31 25h1v1h-1zM33 25h1v1h-1zM34 25h1v1h-1zM35 25h1v1h-1zM37 25h1v1h-1zM38 25h1v1h-1zM39 25h1v1h-1zM40 25h1v1h-1zM42 25h1v1h-1zM44 25h1v1h-1zM45 25h1v1h-1zM48 25h1v1h-1zM49 25h1v1h-1zM51 25h1v1h-1zM52 25h1v1h-1zM5 26h1v1h-1zM6 26h1v1h-1zM7 26h1v1h-1zM8 26h1v1h-1zM9 26h1v1h-1zM10 26h1v1h-1zM11 26h1v1h-1zM12 26h1v1h-1zM14 26h1v1h-1zM17 26h1v1h-1zM18 26h1v1h-1zM20 26h1v1h-1zM21 26h1v1h-1zM22 26h1v1h-1zM23 26h1v1h-1zM25 26h1v1h-1zM26 26h1v1h-1zM27 26h1v1h-1zM28 26h1v1h-1zM29 26h1v1h-1zM30 26h1v1h-1zM31 26h1v1h-1zM33 26h1v1h-1zM35 26h1v1h-1zM36 26h1v1h-1zM37 26h1v1h-1zM38 26h1v1h-1zM40 26h1v1h-1zM41 26h1v1h-1zM43 26h1v1h-1zM44 26h1v1h-1zM45 26h1v1h-1zM46 26h1v1h-1zM47 26h1v1h-1zM48 26h1v1h-1zM49 26h1v1h-1zM50 26h1v1h-1zM51 26h1v1h-1zM52 26h1v1h-1zM4 27h1v1h-1zM6 27h1v1h-1zM8 27h1v1h-1zM12 27h1v1h-1zM13 27h1v1h-1zM16 27h1v1h-1zM22 27h1v1h-1zM24 27h1v1h-1zM26 27h1v1h-1zM30 27h1v1h-1zM32 27h1v1h-1zM33 27h1v1h-1zM34 27h1v1h-1zM36 27h1v1h-1zM37 27h1v1h-1zM39 27h1v1h-1zM41 27h1v1h-1zM42 27h1v1h-1zM44 27h1v1h-1zM48 27h1v1h-1zM49 27h1v1h-1zM50 27h1v1h-1zM52 27h1v1h-1zM4 28h1v1h-1zM5 28h1v1h-1zM6 28h1v1h-1zM8 28h1v1h-1zM10 28h1v1h-1zM12 28h1v1h-1zM14 28h1v1h-1zM17 28h1v1h-1zM18 28h1v1h-1zM19 28h1v1h-1zM20 28h1v1h-1zM23 28h1v1h-1zM26 28h1v1h-1zM28 28h1v1h-1zM30 28h1v1h-1zM32 28h1v1h-1zM33 28h1v1h-1zM34 28h1v1h-1zM39 28h1v1h-1zM40 28h1v1h-1zM41 28h1v1h-1zM42 28h1v1h-1zM44 28h1v1h-1zM46 28h1v1h-1zM48 28h1v1h-1zM52 28h1v1h-1zM6 29h1v1h-1zM8 29h1v1h-1zM12 29h1v1h-1zM14 29h1v1h-1zM15 29h1v1h-1zM17 29h1v1h-1zM19 29h1v1h-1zM24 29h1v1h-1zM26 29h1v1h-1zM30 29h1v1h-1zM32 29h1v1h-1zM34 29h1v1h-1zM35 29h1v1h-1zM36 29h1v1h-1zM37 29h1v1h-1zM39 29h1v1h-1zM42 29h1v1h-1zM44 29h1v1h-1zM48 29h1v1h-1zM4 30h1v1h-1zM5 30h1v1h-1zM7 30h1v1h-1zM8 30h1v1h-1zM9 30h1v1h-1zM10 30h1v1h-1zM11 30h1v1h-1zM12 30h1v1h-1zM13 30h1v1h-1zM15 30h1v1h-1zM18 30h1v1h-1zM19 30h1v1h-1zM21 30h1v1h-1zM23 30h1v1h-1zM26 30h1v1h-1zM27 30h1v1h-1zM28 30h1v1h-1zM29 30h1v1h-1zM30 30h1v1h-1zM34 30h1v1h-1zM35 30h1v1h-1zM37 30h1v1h-1zM41 30h1v1h-1zM42 30h1v1h-1zM43 30h1v1h-1zM44 30h1v1h-1zM45 30h1v1h-1zM46 30h1v1h-1zM47 30h1v1h-1zM48 30h1v1h-1zM51 30h1v1h-1zM52 30h1v1h-1zM5 31h1v1h-1zM9 31h1v1h-1zM11 31h1v1h-1zM12 31h1v1h-1zM14 31h1v1h-1zM15 31h1v1h-1zM16 31h1v1h-1zM17 31h1v1h-1zM20 31h1v1h-1zM22 31h1v1h-1zM23 31h1v1h-1zM24 31h1v1h-1zM28 31h1v1h-1zM30 31h1v1h-1zM34 31h1v1h-1zM38 31h1v1h-1zM42 31h1v1h-1zM44 31h1v1h-1zM46 31h1v1h-1zM48 31h1v1h-1zM49 31h1v1h-1zM52 31h1v1h-1zM4 32h1v1h-1zM8 32h1v1h-1zM10 32h1v1h-1zM11 32h1v1h-1zM13 32h1v1h-1zM14 32h1v1h-1zM15 32h1v1h-1zM16 32h1v1h-1zM17 32h1v1h-1zM18 32h1v1h-1zM20 32h1v1h-1zM21 32h1v1h-1zM23 32h1v1h-1zM24 32h1v1h-1zM26 32h1v1h-1zM27 32h1v1h-1zM28 32h1v1h-1zM30 32h1v1h-1zM36 32h1v1h-1zM37 32h1v1h-1zM38 32h1v1h-1zM40 32h1v1h-1zM41 32h1v1h-1zM45 32h1v1h-1zM46 32h1v1h-1zM52 32h1v1h-1zM5 33h1v1h-1zM8 33h1v1h-1zM11 33h1v1h-1zM12 33h1v1h-1zM13 33h1v1h-1zM16 33h1v1h-1zM18 33h1v1h-1zM19 33h1v1h-1zM21 33h1v1h-1zM22 33h1v1h-1zM32 33h1v1h-1zM34 33h1v1h-1zM36 33h1v1h-1zM38 33h1v1h-1zM39 33h1v1h-1zM40 33h1v1h-1zM44 33h1v1h-1zM45 33h1v1h-1zM6 34h1v1h-1zM9 34h1v1h-1zM10 34h1v1h-1zM12 34h1v1h-1zM15 34h1v1h-1zM16 34h1v1h-1zM18 34h1v1h-1zM21 34h1v1h-1zM22 34h1v1h-1zM24 34h1v1h-1zM25 34h1v1h-1zM26 34h1v1h-1zM27 34h1v1h-1zM29 34h1v1h-1zM30 34h1v1h-1zM31 34h1v1h-1zM32 34h1v1h-1zM33 34h1v1h-1zM36 34h1v1h-1zM37 34h1v1h-1zM38 34h1v1h-1zM40 34h1v1h-1zM41 34h1v1h-1zM42 34h1v1h-1zM43 34h1v1h-1zM45 34h1v1h-1zM46 34h1v1h-1zM47 34h1v1h-1zM48 34h1v1h-1zM49 34h1v1h-1zM50 34h1v1h-1zM51 34h1v1h-1zM52 34h1v1h-1zM4 35h1v1h-1zM6 35h1v1h-1zM7 35h1v1h-1zM9 35h1v1h-1zM12 35h1v1h-1zM13 35h1v1h-1zM14 35h1v1h-1zM16 35h1v1h-1zM17 35h1v1h-1zM18 35h1v1h-1zM22 35h1v1h-1zM23 35h1v1h-1zM24 35h1v1h-1zM26 35h1v1h-1zM27 35h1v1h-1zM31 35h1v1h-1zM34 35h1v1h-1zM36 35h1v1h-1zM40 35h1v1h-1zM45 35h1v1h-1zM47 35h1v1h-1zM48 35h1v1h-1zM49 35h1v1h-1zM52 35h1v1h-1zM4 36h1v1h-1zM6 36h1v1h-1zM9 36h1v1h-1zM10 36h1v1h-1zM12 36h1v1h-1zM13 36h1v1h-1zM16 36h1v1h-1zM18 36h1v1h-1zM19 36h1v1h-1zM20 36h1v1h-1zM21 36h1v1h-1zM23 36h1v1h-1zM25 36h1v1h-1zM26 36h1v1h-1zM27 36h1v1h-1zM28 36h1v1h-1zM31 36h1v1h-1zM32 36h1v1h-1zM33 36h1v1h-1zM34 36h1v1h-1zM35 36h1v1h-1zM38 36h1v1h-1zM40 36h1v1h-1zM41 36h1v1h-1zM44 36h1v1h-1zM46 36h1v1h-1zM47 36h1v1h-1zM48 36h1v1h-1zM4 37h1v1h-1zM6 37h1v1h-1zM9 37h1v1h-1zM11 37h1v1h-1zM12 37h1v1h-1zM13 37h1v1h-1zM16 37h1v1h-1zM17 37h1v1h-1zM18 37h1v1h-1zM19 37h1v1h-1zM21 37h1v1h-1zM24 37h1v1h-1zM29 37h1v1h-1zM31 37h1v1h-1zM32 37h1v1h-1zM34 37h1v1h-1zM35 37h1v1h-1zM36 37h1v1h-1zM38 37h1v1h-1zM43 37h1v1h-1zM47 37h1v1h-1zM48 37h1v1h-1zM50 37h1v1h-1zM4 38h1v1h-1zM5 38h1v1h-1zM7 38h1v1h-1zM8 38h1v1h-1zM10 38h1v1h-1zM11 38h1v1h-1zM12 38h1v1h-1zM14 38h1v1h-1zM18 38h1v1h-1zM19 38h1v1h-1zM21 38h1v1h-1zM25 38h1v1h-1zM29 38h1v1h-1zM30 38h1v1h-1zM31 38h1v1h-1zM34 38h1v1h-1zM36 38h1v1h-1zM43 38h1v1h-1zM44 38h1v1h-1zM45 38h1v1h-1zM46 38h1v1h-1zM49 38h1v1h-1zM52 38h1v1h-1zM4 39h1v1h-1zM7 39h1v1h-1zM9 39h1v1h-1zM13 39h1v1h-1zM14 39h1v1h-1zM15 39h1v1h-1zM16 39h1v1h-1zM19 39h1v1h-1zM22 39h1v1h-1zM25 39h1v1h-1zM27 39h1v1h-1zM28 39h1v1h-1zM33 39h1v1h-1zM34 39h1v1h-1zM35 39h1v1h-1zM37 39h1v1h-1zM38 39h1v1h-1zM40 39h1v1h-1zM43 39h1v1h-1zM47 39h1v1h-1zM48 39h1v1h-1zM50 39h1v1h-1zM51 39h1v1h-1zM52 39h1v1h-1zM4 40h1v1h-1zM5 40h1v1h-1zM7 40h1v1h-1zM10 40h1v1h-1zM11 40h1v1h-1zM12 40h1v1h-1zM14 40h1v1h-1zM17 40h1v1h-1zM23 40h1v1h-1zM24 40h1v1h-1zM28 40h1v1h-1zM29 40h1v1h-1zM30 40h1v1h-1zM31 40h1v1h-1zM32 40h1v1h-1zM33 40h1v1h-1zM35 40h1v1h-1zM36 40h1v1h-1zM39 40h1v1h-1zM41 40h1v1h-1zM42 40h1v1h-1zM43 40h1v1h-1zM45 40h1v1h-1zM46 40h1v1h-1zM51 40h1v1h-1zM52 40h1v1h-1zM6 41h1v1h-1zM8 41h1v1h-1zM11 41h1v1h-1zM13 41h1v1h-1zM22 41h1v1h-1zM26 41h1v1h-1zM31 41h1v1h-1zM32 41h1v1h-1zM34 41h1v1h-1zM35 41h1v1h-1zM37 41h1v1h-1zM39 41h1v1h-1zM41 41h1v1h-1zM42 41h1v1h-1zM43 41h1v1h-1zM44 41h1v1h-1zM46 41h1v1h-1zM48 41h1v1h-1zM50 41h1v1h-1zM5 42h1v1h-1zM9 42h1v1h-1zM10 42h1v1h-1zM11 42h1v1h-1zM13 42h1v1h-1zM15 42h1v1h-1zM16 42h1v1h-1zM19 42h1v1h-1zM23 42h1v1h-1zM28 42h1v1h-1zM29 42h1v1h-1zM31 42h1v1h-1zM32 42h1v1h-1zM37 42h1v1h-1zM40 42h1v1h-1zM42 42h1v1h-1zM45 42h1v1h-1zM46 42h1v1h-1zM49 42h1v1h-1zM51 42h1v1h-1zM52 42h1v1h-1zM5 43h1v1h-1zM6 43h1v1h-1zM7 43h1v1h-1zM12 43h1v1h-1zM13 43h1v1h-1zM16 43h1v1h-1zM17 43h1v1h-1zM18 43h1v1h-1zM19 43h1v1h-1zM24 43h1v1h-1zM26 43h1v1h-1zM29 43h1v1h-1zM30 43h1v1h-1zM32 43h1v1h-1zM34 43h1v1h-1zM35 43h1v1h-1zM36 43h1v1h-1zM37 43h1v1h-1zM41 43h1v1h-1zM43 43h1v1h-1zM44 43h1v1h-1zM49 43h1v1h-1zM50 43h1v1h-1zM4 44h1v1h-1zM5 44h1v1h-1zM6 44h1v1h-1zM10 44h1v1h-1zM13 44h1v1h-1zM14 44h1v1h-1zM15 44h1v1h-1zM16 44h1v1h-1zM19 44h1v1h-1zM20 44h1v1h-1zM21 44h1v1h-1zM22 44h1v1h-1zM23 44h1v1h-1zM25 44h1v1h-1zM26 44h1v1h-1zM27 44h1v1h-1zM28 44h1v1h-1zM29 44h1v1h-1zM30 44h1v1h-1zM31 44h1v1h-1zM33 44h1v1h-1zM34 44h1v1h-1zM36 44h1v1h-1zM40 44h1v1h-1zM41 44h1v1h-1zM43 44h1v1h-1zM44 44h1v1h-1zM45 44h1v1h-1zM46 44h1v1h-1zM47 44h1v1h-1zM48 44h1v1h-1zM50 44h1v1h-1zM52 44h1v1h-1zM12 45h1v1h-1zM14 45h1v1h-1zM17 45h1v1h-1zM18 45h1v1h-1zM21 45h1v1h-1zM23 45h1v1h-1zM25 45h1v1h-1zM26 45h1v1h-1zM30 45h1v1h-1zM32 45h1v1h-1zM33 45h1v1h-1zM34 45h1v1h-1zM35 45h1v1h-1zM38 45h1v1h-1zM41 45h1v1h-1zM44 45h1v1h-1zM48 45h1v1h-1zM4 46h1v1h-1zM5 46h1v1h-1zM6 46h1v1h-1zM7 46h1v1h-1zM8 46h1v1h-1zM9 46h1v1h-1zM10 46h1v1h-1zM12 46h1v1h-1zM20 46h1v1h-1zM22 46h1v1h-1zM23 46h1v1h-1zM26 46h1v1h-1zM28 46h1v1h-1zM30 46h1v1h-1zM31 46h1v1h-1zM32 46h1v1h-1zM33 46h1v1h-1zM34 46h1v1h-1zM35 46h1v1h-1zM36 46h1v1h-1zM37 46h1v1h-1zM41 46h1v1h-1zM44 46h1v1h-1zM46 46h1v1h-1zM48 46h1v1h-1zM49 46h1v1h-1zM52 46h1v1h-1zM4 47h1v1h-1zM10 47h1v1h-1zM12 47h1v1h-1zM13 47h1v1h-1zM14 47h1v1h-1zM16 47h1v1h-1zM17 47h1v1h-1zM18 47h1v1h-1zM19 47h1v1h-1zM26 47h1v1h-1zM30 47h1v1h-1zM31 47h1v1h-1zM32 47h1v1h-1zM34 47h1v1h-1zM37 47h1v1h-1zM39 47h1v1h-1zM41 47h1v1h-1zM42 47h1v1h-1zM43 47h1v1h-1zM44 47h1v1h-1zM48 47h1v1h-1zM51 47h1v1h-1zM52 47h1v1h-1zM4 48h1v1h-1zM6 48h1v1h-1zM7 48h1v1h-1zM8 48h1v1h-1zM10 48h1v1h-1zM12 48h1v1h-1zM13 48h1v1h-1zM14 48h1v1h-1zM15 48h1v1h-1zM17 48h1v1h-1zM18 48h1v1h-1zM19 48h1v1h-1zM20 48h1v1h-1zM21 48h1v1h-1zM23 48h1v1h-1zM25 48h1v1h-1zM26 48h1v1h-1zM27 48h1v1h-1zM28 48h1v1h-1zM29 48h1v1h-1zM30 48h1v1h-1zM32 48h1v1h-1zM33 48h1v1h-1zM38 48h1v1h-1zM40 48h1v1h-1zM42 48h1v1h-1zM43 48h1v1h-1zM44 48h1v1h-1zM45 48h1v1h-1zM46 48h1v1h-1zM47 48h1v1h-1zM48 48h1v1h-1zM49 48h1v1h-1zM52 48h1v1h-1zM4 49h1v1h-1zM6 49h1v1h-1zM7 49h1v1h-1zM8 49h1v1h-1zM10 49h1v1h-1zM12 49h1v1h-1zM16 49h1v1h-1zM18 49h1v1h-1zM20 49h1v1h-1zM22 49h1v1h-1zM23 49h1v1h-1zM25 49h1v1h-1zM26 49h1v1h-1zM27 49h1v1h-1zM30 49h1v1h-1zM34 49h1v1h-1zM35 49h1v1h-1zM38 49h1v1h-1zM39 49h1v1h-1zM40 49h1v1h-1zM42 49h1v1h-1zM45 49h1v1h-1zM46 49h1v1h-1zM47 49h1v1h-1zM51 49h1v1h-1zM4 50h1v1h-1zM6 50h1v1h-1zM7 50h1v1h-1zM8 50h1v1h-1zM10 50h1v1h-1zM13 50h1v1h-1zM15 50h1v1h-1zM18 50h1v1h-1zM21 50h1v1h-1zM22 50h1v1h-1zM27 50h1v1h-1zM28 50h1v1h-1zM29 50h1v1h-1zM30 50h1v1h-1zM32 50h1v1h-1zM33 50h1v1h-1zM35 50h1v1h-1zM37 50h1v1h-1zM39 50h1v1h-1zM40 50h1v1h-1zM42 50h1v1h-1zM43 50h1v1h-1zM44 50h1v1h-1zM45 50h1v1h-1zM48 50h1v1h-1zM49 50h1v1h-1zM51 50h1v1h-1zM52 50h1v1h-1zM4 51h1v1h-1zM10 51h1v1h-1zM15 51h1v1h-1zM16 51h1v1h-1zM17 51h1v1h-1zM18 51h1v1h-1zM20 51h1v1h-1zM21 51h1v1h-1zM22 51h1v1h-1zM23 51h1v1h-1zM24 51h1v1h-1zM25 51h1v1h-1zM28 51h1v1h-1zM32 51h1v1h-1zM37 51h1v1h-1zM39 51h1v1h-1zM40 51h1v1h-1zM44 51h1v1h-1zM46 51h1v1h-1zM48 51h1v1h-1zM50 51h1v1h-1zM51 51h1v1h-1zM52 51h1v1h-1zM4 52h1v1h-1zM5 52h1v1h-1zM6 52h1v1h-1zM7 52h1v1h-1zM8 52h1v1h-1zM9 52h1v1h-1zM10 52h1v1h-1zM12 52h1v1h-1zM16 52h1v1h-1zM18 52h1v1h-1zM19 52h1v1h-1zM22 52h1v1h-1zM23 52h1v1h-1zM25 52h1v1h-1zM26 52h1v1h-1zM27 52h1v1h-1zM28 52h1v1h-1zM30 52h1v1h-1zM33 52h1v1h-1zM37 52h1v1h-1zM41 52h1v1h-1zM42 52h1v1h-1zM44 52h1v1h-1zM46 52h1v1h-1zM47 52h1v1h-1zM48 52h1v1h-1zM52 52h1v1h-1z" />
          </svg>
          <p className="mt-4 text-center text-sm font-semibold">CELONIR Reis · Mercado Pago</p>
          <p className="mt-1 text-center text-xs text-white/60">Confira o destinatário antes de confirmar. Obrigado pelo apoio!</p>
        </PopoverContent>
      </Popover>

      <div
        key={slide.title}
        className="rise-in absolute top-[max(13rem,25dvh)] left-6 z-10 flex max-w-3xl flex-col gap-4 lg:left-[4.5rem]"
      >
        <h1 className="text-5xl font-black tracking-tight text-balance lg:text-7xl">
          {slide.title}
        </h1>
        <p className="text-lg font-semibold">{slide.subtitle}</p>
        <ToastButton
          message={`Iniciando ${slide.title}`}
          description="Preparando o emulador..."
          className="mt-2 flex w-fit items-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-bold text-primary-foreground shadow-lg shadow-primary/30 transition hover:brightness-110"
        >
          Jogar agora
          <ArrowRight className="size-4" aria-hidden="true" />
        </ToastButton>
      </div>

      <div className="absolute right-8 bottom-[max(12rem,25%)] z-10 flex items-center gap-3">
        <div className="flex items-center gap-2">
          {heroSlides.map((s, i) => (
            <button
              key={s.title}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={`Ir para o destaque ${i + 1}`}
              aria-current={i === index}
              className={cn(
                "h-2 rounded-full transition-[width,background-color] duration-180 ease-out motion-reduce:transition-none",
                i === index ? "w-8 bg-primary" : "w-2 bg-foreground/40 hover:bg-foreground/70",
              )}
            />
          ))}
        </div>
        <button
          type="button"
          onClick={() => setPaused((value) => !value)}
          aria-label={paused ? "Retomar destaques" : "Pausar destaques"}
          className="flex size-8 items-center justify-center rounded-full bg-background/60 text-muted-foreground backdrop-blur transition hover:text-foreground"
        >
          {paused ? (
            <Play className="size-3.5" aria-hidden="true" />
          ) : (
            <Pause className="size-3.5" aria-hidden="true" />
          )}
        </button>
      </div>
    </section>
  );
}
