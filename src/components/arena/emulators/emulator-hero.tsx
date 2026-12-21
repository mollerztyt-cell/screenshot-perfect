import Image from "@/components/arena/image";
import type { Emulator } from "@/lib/emulators";
import { ToastButton } from "@/components/arena/toast-button";

export function EmulatorHero({ emulator }: { emulator: Emulator }) {
  return (
    <section
      className="relative flex min-h-80 shrink-0 overflow-hidden rounded-3xl"
      style={{ backgroundColor: emulator.heroColor }}
      aria-label={emulator.name}
    >
      <Image
        onError={(e) => {
          e.currentTarget.hidden = true;
        }}
        key={`art-${emulator.id}`}
        src={`/images/emulators/hero-${emulator.id}.png`}
        alt=""
        fill
        priority
        sizes="(min-width: 1280px) 70vw, 100vw"
        className="emu-hero-art object-cover object-right"
      />

      <div
        key={emulator.id}
        className="rise-in relative z-10 flex flex-col justify-center gap-5 p-8 mix-blend-lighten"
      >
        {emulator.logo ? (
          <Image
            src={`/images/emulators/logo-${emulator.id}.png`}
            alt={emulator.name}
            width={emulator.logo.width}
            height={emulator.logo.height}
            className="max-w-full object-contain object-left"
            style={{ height: Math.min(emulator.logo.height, 80), width: "auto" }}
          />
        ) : (
          <h2 className="text-6xl font-black tracking-tight text-balance">{emulator.name}</h2>
        )}
        {emulator.logo ? <h2 className="sr-only">{emulator.name}</h2> : null}
        <ToastButton
          message={`Instalando o ${emulator.name}`}
          description={`Download de ${emulator.size} iniciado.`}
          className="w-fit rounded-xl bg-foreground px-6 py-3 text-sm font-bold text-background transition hover:opacity-90"
        >
          Instalar o {emulator.name}
        </ToastButton>
        <p className="max-w-sm text-xs leading-relaxed text-foreground">
          Não precisa instalar antes: ele é baixado sozinho na primeira vez que você abre um jogo
          que precisa dele.
        </p>
      </div>
    </section>
  );
}
