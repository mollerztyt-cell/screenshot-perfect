import { createFileRoute } from "@tanstack/react-router";
import { pageHead } from "@/lib/metadata";
export const Route = createFileRoute("/celular")({
  component: CelularPage,
  head: () =>
    pageHead(
      "Jogar no celular",
      "Leve os jogos do seu PC para o celular Android com o Vyron Mobile.",
    ),
});

import Image from "@/components/arena/image";
import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";

const STEPS = [
  {
    title: "Instale o Vyron Mobile",
    description: "Baixe no Android e entre com a mesma conta deste PC.",
  },
  {
    title: "Fique na mesma rede",
    description: "O celular acha o PC sozinho. Wi-Fi 5 GHz deixa tudo mais liso.",
  },
  {
    title: "Jogue do seu jeito",
    description: "Botões na tela ou qualquer controle Bluetooth.",
  },
];

function CelularPage() {
  return (
    <section className="relative isolate flex min-h-full flex-col overflow-hidden">
      <div className="absolute inset-0 -z-20 lg:inset-y-auto lg:top-0 lg:right-0 lg:left-auto lg:aspect-video lg:w-[80%]">
        <Image
          src="/images/mobile-hands-tlou.png"
          alt="Mãos segurando um celular deitado, rodando um jogo de sobrevivência numa cidade em ruínas com botões na tela"
          fill
          priority
          sizes="(min-width: 1024px) 68vw, 100vw"
          className="object-cover object-right [mask-image:linear-gradient(to_bottom,black_70%,transparent)]"
        />
      </div>
      <div
        className="absolute inset-0 -z-10 bg-gradient-to-r from-background from-30% via-background/60 via-45% to-transparent to-60%"
        aria-hidden="true"
      />
      <div
        className="absolute inset-x-0 bottom-0 -z-10 h-1/2 bg-gradient-to-t from-background to-transparent"
        aria-hidden="true"
      />

      <div className="flex flex-1 flex-col justify-between gap-16 px-6 py-12 lg:px-12">
        <div className="rise-in flex max-w-lg flex-col gap-6 pt-4 lg:pt-10">
          <span className="flex w-fit items-center gap-2 rounded-full border border-gold/40 bg-gold/10 px-3 py-1 font-mono text-xs font-bold tracking-widest text-gold shadow-[0_0_24px_-6px] shadow-gold/50">
            <span className="size-1.5 animate-pulse rounded-full bg-gold" aria-hidden="true" />
            BETA · ANDROID
          </span>

          <h1 className="text-5xl font-bold leading-none tracking-tight text-balance lg:text-6xl">
            Seu PC inteiro na palma da mão.
          </h1>

          <p className="max-w-md text-lg leading-relaxed text-muted-foreground text-pretty">
            O PC roda o jogo e manda a imagem pro celular na hora. Mesmos jogos, mesmos saves, do
            sofá ou da cama.
          </p>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-3 pt-2">
            <Link
              to="/loja"
              className="group flex items-center gap-2 rounded-full bg-primary px-7 py-3.5 text-sm font-bold text-primary-foreground shadow-lg shadow-primary/30 transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              Quero jogar no celular
              <ArrowRight
                className="size-4 transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
            <p className="text-sm text-muted-foreground">
              Requer o <span className="font-semibold text-foreground">Vyron Comfort</span>
            </p>
          </div>
        </div>

        <ol className="rise-in grid gap-6 border-t border-border/60 pt-6 sm:grid-cols-3 sm:gap-10">
          {STEPS.map((step, index) => (
            <li key={step.title} className="flex flex-col gap-1.5">
              <span className="font-mono text-xs font-bold tracking-widest text-gold">
                {`PASSO ${index + 1}`}
              </span>
              <h2 className="font-semibold">{step.title}</h2>
              <p className="text-sm leading-relaxed text-muted-foreground">{step.description}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
