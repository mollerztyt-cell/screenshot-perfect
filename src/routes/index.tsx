import { createFileRoute } from "@tanstack/react-router";
import { pageHead } from "@/lib/metadata";
export const Route = createFileRoute("/")({
  component: HomePage,
  head: () => pageHead("Início", "Seus jogos, consoles, emuladores e amigos num lugar só."),
});

import { HeroCarousel } from "@/components/arena/home/hero-carousel";
import { ProfileStrip } from "@/components/arena/home/profile-strip";
import { HomeRailBlock } from "@/components/arena/home/game-rail";

/**
 * Início em 3 blocos, cabendo inteiro em 1920×1080 sem rolagem:
 * banner (45vh), perfil + save e a fileira única com abas.
 */
function HomePage() {
  return (
    <div className="pb-5">
      <HeroCarousel />
      <div className="relative z-10 -mt-16 px-6 lg:px-8">
        <ProfileStrip />
      </div>
      <div className="relative z-10 mt-6 px-6 lg:px-8">
        <HomeRailBlock />
      </div>
    </div>
  );
}
