import { useEffect, useState } from "react";
import { ArrowRight, ChevronDown, Pause, Play } from "lucide-react";
import Image from "@/components/arena/image";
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

      <ToastButton
        message="Obrigado pelo apoio!"
        description="As opções de apoio chegam em breve."
        className="absolute top-16 right-8 z-10 flex items-center gap-2 rounded-full bg-background/70 px-4 py-2.5 text-xs font-bold backdrop-blur hover:bg-background"
      >
        Apoie o projeto
        <ChevronDown className="size-3.5" aria-hidden="true" />
      </ToastButton>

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
