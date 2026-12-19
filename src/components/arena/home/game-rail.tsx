"use client";

import Image from "@/components/arena/image";
import { useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { newArrivals } from "@/lib/data";
import { cn } from "@/lib/utils";
import { ToastButton } from "@/components/arena/toast-button";

export function GameRail() {
  const scroller = useRef<HTMLDivElement>(null);
  const scroll = (dir: 1 | -1) =>
    scroller.current?.scrollBy({ left: dir * 620, behavior: "smooth" });

  return (
    <section aria-labelledby="recem-chegados">
      <div className="mb-5 flex items-center justify-between">
        <h2 id="recem-chegados" className="text-xl font-bold">
          Recém-chegados
        </h2>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => scroll(-1)}
            aria-label="Anterior"
            className="flex size-11 items-center justify-center rounded-full border border-border bg-card/60 hover:bg-secondary"
          >
            <ChevronLeft className="size-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => scroll(1)}
            aria-label="Próximo"
            className="flex size-11 items-center justify-center rounded-full border border-border bg-card/60 hover:bg-secondary"
          >
            <ChevronRight className="size-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div
        ref={scroller}
        className="no-scrollbar -mx-2 flex snap-x gap-4 overflow-x-auto px-2 py-2"
      >
        {newArrivals.map((game, i) => {
          const premium = game.badge === "Stars Pack";
          return (
            <ToastButton
              key={game.id}
              message={game.title}
              description={`${game.badge} · ${game.platform}`}
              style={{ animationDelay: `${i * 60}ms` }}
              className={cn(
                "rise-in relative aspect-[183/277] w-48 shrink-0 snap-start overflow-hidden rounded-xl text-left ring-2 transition-[transform,box-shadow] duration-300 ease-out hover:-translate-y-1.5 hover:shadow-2xl hover:shadow-primary/20",
                premium
                  ? "ring-[#ff3d8b] shadow-lg shadow-[#ff3d8b]/25"
                  : "ring-transparent hover:ring-primary",
              )}
            >
              <Image
                src={game.cover}
                alt=""
                fill
                sizes="192px"
                className="object-cover"
                priority={i < 6}
              />
              <span className="sr-only">
                {game.title}, {game.badge}, {game.platform}
              </span>
            </ToastButton>
          );
        })}
      </div>
    </section>
  );
}
