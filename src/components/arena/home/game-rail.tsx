"use client";

import Image from "@/components/arena/image";
import { useRef } from "react";
import { ChevronLeft, ChevronRight, Gift } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { newArrivals } from "@/lib/data";
import { cn } from "@/lib/utils";

export function GameRail() {
  const scroller = useRef<HTMLDivElement>(null);
  const scroll = (dir: 1 | -1) => {
    const rail = scroller.current;
    if (!rail) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    rail.scrollBy({
      left: dir * Math.max(208, rail.clientWidth - 208),
      behavior: reduceMotion ? "instant" : "smooth",
    });
  };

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
        className="no-scrollbar -mx-2 flex snap-x snap-proximity gap-4 overflow-x-auto overscroll-x-contain px-2 py-2 [scrollbar-width:none]"
      >
        {newArrivals.map((game, i) => {
          const premium = game.badge === "Stars Pack";
          return (
            <Link
              key={game.id}
              to="/consoles"
              aria-label={`${game.title}, ${game.badge}, ${game.platform}`}
              className={cn(
                "rise-in relative aspect-[183/277] w-48 shrink-0 snap-start overflow-hidden rounded-xl text-left ring-2 transform-gpu transition-[transform,box-shadow] duration-200 ease-out motion-reduce:transition-none motion-safe:hover:-translate-y-1 hover:shadow-2xl hover:shadow-primary/20",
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
              <span
                aria-hidden="true"
                className={cn(
                  "absolute top-0 right-3 flex h-8 w-6 items-start justify-center rounded-b-md pt-1.5 text-white shadow-lg",
                  premium ? "bg-[#ff3d8b]" : "bg-emerald-500",
                )}
              >
                <Gift className="size-3.5" />
              </span>
              <span className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/90 via-black/55 to-transparent p-3 pt-10">
                <span className="block truncate text-sm font-bold text-white">{game.title}</span>
                <span className="block truncate text-xs">
                  <span className={premium ? "font-semibold text-[#ff7ab0]" : "font-semibold text-emerald-400"}>
                    {game.badge}
                  </span>
                  <span className="text-white/70"> · {game.platform}</span>
                </span>
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
