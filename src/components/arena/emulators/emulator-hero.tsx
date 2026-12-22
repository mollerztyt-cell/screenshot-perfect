import { useState } from "react";
import Image from "@/components/arena/image";
import { hasAsset } from "@/lib/assets";
import type { Emulator } from "@/lib/emulators";
import { ToastButton } from "@/components/arena/toast-button";

const windowsOnly = "Disponível no app Windows";

export function EmulatorHero({
  emulator,
  installed,
}: {
  emulator: Emulator;
  installed: boolean;
}) {
  // Falha do fundo e falha do logo são independentes: um arquivo quebrado
  // não pode esconder o outro, que carregou bem.
  const [failedArtFor, setFailedArtFor] = useState<string | null>(null);
  const [failedLogoFor, setFailedLogoFor] = useState<string | null>(null);
  const artFailed = failedArtFor === emulator.id;
  const logoFailed = failedLogoFor === emulator.id;
  const heroPath = `/images/emulators/hero-${emulator.id}.png`;
  const logoPath = `/images/emulators/logo-${emulator.id}.png`;
  const bgSrc = emulator.art ?? (hasAsset(heroPath) ? heroPath : null);
  const showLogo = emulator.logo !== null && hasAsset(logoPath) && !logoFailed;
  const showArtIcon = !showLogo && emulator.art !== undefined && !artFailed;

  return (
    <section
      className="relative flex min-h-80 shrink-0 overflow-hidden rounded-3xl"
      style={{
        background: `linear-gradient(120deg, ${emulator.heroColor} 30%, #000 140%)`,
      }}
      aria-label={emulator.name}
    >
      {bgSrc !== null && !artFailed ? (
        <Image
          onError={() => setFailedArtFor(emulator.id)}
          key={`art-${emulator.id}`}
          src={bgSrc}
          alt=""
          fill
          priority
          sizes="(min-width: 1280px) 70vw, 100vw"
          className={
            emulator.art
              ? "emu-hero-art object-contain object-right p-10 opacity-80 [mask-image:linear-gradient(to_right,transparent,black_45%)]"
              : "emu-hero-art object-cover object-right"
          }
        />
      ) : null}

      <div
        key={emulator.id}
        className="rise-in relative z-10 flex flex-col justify-end gap-6 p-8 mix-blend-lighten"
      >
        {showLogo && emulator.logo ? (
          <Image
            src={logoPath}
            alt={emulator.name}
            width={emulator.logo.width}
            height={emulator.logo.height}
            className="max-w-full object-contain object-left"
            style={{ height: Math.min(emulator.logo.height, 80), width: "auto" }}
            onError={() => setFailedLogoFor(emulator.id)}
          />
        ) : showArtIcon ? (
          <div className="flex items-center gap-4">
            <Image
              src={emulator.art!}
              alt=""
              width={80}
              height={80}
              className="size-20 rounded-2xl bg-black/30 object-contain p-1.5 shadow-2xl"
              onError={() => setFailedArtFor(emulator.id)}
            />
            <h2 className="text-5xl font-extrabold tracking-[-0.03em] xl:text-[56px] text-balance">{emulator.name}</h2>
          </div>
        ) : (
          <h2 className="text-5xl font-extrabold tracking-[-0.03em] xl:text-[56px] text-balance">{emulator.name}</h2>
        )}
        {showLogo ? <h2 className="sr-only">{emulator.name}</h2> : null}

        {installed ? (
          <div className="flex flex-wrap items-center gap-3">
            <ToastButton
              message={windowsOnly}
              description={`Abrir o ${emulator.name} pelo Vyron chega com o app Windows.`}
              className="rounded-xl bg-white px-6 py-3 text-sm font-semibold tracking-tight text-black transition hover:opacity-90"
            >
              Abrir o {emulator.name}
            </ToastButton>
            <ToastButton
              message={windowsOnly}
              description="A pasta do emulador abre pelo app Windows."
              className="rounded-xl bg-white/15 px-6 py-3 text-sm font-semibold tracking-tight text-white backdrop-blur transition hover:bg-white/25"
            >
              Abrir pasta
            </ToastButton>
            <ToastButton
              message={windowsOnly}
              description={`Desinstalar o ${emulator.name} pelo Vyron chega com o app Windows.`}
              className="rounded-xl px-4 py-3 text-sm font-semibold tracking-tight text-white transition hover:bg-white/10"
            >
              Desinstalar
            </ToastButton>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-3">
            <ToastButton
              message={windowsOnly}
              description={`Instalar o ${emulator.name} pelo Vyron chega com o app Windows.`}
              className="rounded-xl bg-white px-6 py-3 text-sm font-semibold tracking-tight text-black transition hover:opacity-90"
            >
              Instalar
            </ToastButton>
            <span className="rounded-xl bg-white/10 px-4 py-3 text-sm font-semibold tracking-tight text-white/80 tabular-nums">
              {emulator.size}
            </span>
            <p className="w-full max-w-sm text-[13px] leading-relaxed font-normal text-foreground/75">
              Não precisa instalar antes: ele é baixado sozinho na primeira vez que você abre um
              jogo que precisa dele.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
