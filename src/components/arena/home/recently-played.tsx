import Image from "@/components/arena/image";
import { recentlyPlayed } from "@/lib/data";
import { ToastButton } from "@/components/arena/toast-button";

export function RecentlyPlayed() {
  return (
    <section aria-labelledby="jogados-recentemente">
      <h2 id="jogados-recentemente" className="mb-5 text-xl font-bold">
        Jogados recentemente
      </h2>
      <div className="flex gap-4">
        {recentlyPlayed.map((game) => (
          <ToastButton
            key={game.id}
            message={`Iniciando ${game.title}`}
            description="Preparando o emulador..."
            className="relative aspect-[186/280] w-48 overflow-hidden rounded-xl text-left ring-2 ring-transparent transition-[transform,box-shadow] duration-300 ease-out hover:-translate-y-1.5 hover:shadow-2xl hover:shadow-primary/20 hover:ring-primary"
          >
            <Image src={game.cover} alt="" fill sizes="192px" className="object-cover" />
            <span className="sr-only">
              {game.title}, {game.meta}
            </span>
          </ToastButton>
        ))}
      </div>
    </section>
  );
}
