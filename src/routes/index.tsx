import { createFileRoute } from "@tanstack/react-router";
import { pageHead } from "@/lib/metadata";
export const Route = createFileRoute("/")({
  component: HomePage,
  head: () => pageHead("Início", "Seus jogos, consoles, emuladores e amigos num lugar só."),
});

import { HeroCarousel } from "@/components/arena/home/hero-carousel";
import { ProfileStrip } from "@/components/arena/home/profile-strip";
import { FirstConsole } from "@/components/arena/home/first-console";
import { GameRail } from "@/components/arena/home/game-rail";
import { RecentlyPlayed } from "@/components/arena/home/recently-played";

function HomePage() {
  return (
    <div className="pb-16">
      <HeroCarousel />
      <div className="relative z-10 -mt-16 px-6 lg:px-8">
        <ProfileStrip />
      </div>
      <div className="px-6 lg:px-8">
        <FirstConsole />
      </div>
      <div className="mt-12 flex flex-col gap-12 px-6 lg:px-8">
        <GameRail />
        <RecentlyPlayed />
      </div>
    </div>
  );
}
