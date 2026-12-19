import Image from "@/components/arena/image";
import { Gem, Play } from "lucide-react";
import { continuePlaying, currentUser } from "@/lib/data";
import { ToastButton } from "@/components/arena/toast-button";

export function ProfileStrip() {
  return (
    <div className="flex flex-col gap-6 xl:flex-row xl:items-center xl:gap-10">
      <div className="flex items-center gap-5">
        <div className="relative">
          <div className="flex size-36 items-center justify-center rounded-full bg-gradient-to-br from-[#2a3f8f] to-[#1a2350] text-6xl font-black ring-4 ring-primary shadow-[0_0_60px_-10px] shadow-primary">
            {currentUser.initial}
          </div>
          <span className="absolute -bottom-1 left-1/2 flex size-9 -translate-x-1/2 items-center justify-center rounded-full bg-background">
            <Gem className="size-4 text-primary" aria-hidden="true" />
          </span>
        </div>
        <div>
          <p className="text-sm font-semibold text-muted-foreground">Boa noite</p>
          <p className="text-6xl font-black tracking-tight">
            {currentUser.name}
            <span className="text-2xl font-bold text-primary">#{currentUser.tag}</span>
          </p>
          <p className="mt-1 flex items-center gap-2 text-sm font-semibold">
            <span className="size-2 rounded-full bg-primary" aria-hidden="true" />
            {currentUser.online} online
          </p>
        </div>
      </div>

      <div className="flex w-full max-w-xl items-center gap-4 rounded-2xl border border-border bg-card/80 p-3.5 backdrop-blur">
        <Image
          src={continuePlaying.cover}
          alt={`Capa de ${continuePlaying.title}`}
          width={68}
          height={90}
          className="h-24 w-[68px] rounded-lg object-cover"
        />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold text-muted-foreground">Continuar jogando</p>
          <p className="truncate text-xl font-bold">{continuePlaying.title}</p>
          <p className="text-xs text-muted-foreground">
            {continuePlaying.platform} · {continuePlaying.lastPlayed}
          </p>
        </div>
        <ToastButton
          message={`Iniciando ${continuePlaying.title}`}
          description="Carregando seu último save..."
          className="flex items-center gap-2 rounded-xl bg-primary px-6 py-3.5 text-base font-bold text-primary-foreground shadow-lg shadow-primary/30 transition hover:brightness-110"
        >
          <Play className="size-4 fill-current" aria-hidden="true" />
          Jogar
        </ToastButton>
      </div>
    </div>
  );
}
