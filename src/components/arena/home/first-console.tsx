import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Gamepad2, Heart } from "lucide-react";
import Image from "@/components/arena/image";
import { consoleLibraries, consoles, type Game } from "@/lib/data";
import { saveProfileConsole, useProfileIdentity } from "@/lib/profile";

/**
 * Peça central da nostalgia no Início:
 * - sem console do coração: cartão "Qual foi seu primeiro console?"
 *   com as opções grandes da lista `consoles` (dá pra pular; quem pulou
 *   reabre pelo botão discreto "Escolher meu primeiro console");
 * - com console escolhido: fileira "Do seu tempo" com jogos de
 *   `consoleLibraries` daquele console.
 * A escolha salva em `profile.console`, o campo que já existe no Perfil.
 */
const SKIP_KEY = "vyron.first-console-skipped";

export function FirstConsole() {
  const identity = useProfileIdentity();
  const [skipped, setSkipped] = useState<boolean | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const reopenedRef = useRef(false);

  useEffect(() => {
    try {
      setSkipped(window.localStorage.getItem(SKIP_KEY) === "1");
    } catch {
      setSkipped(false);
    }
  }, []);

  // Ao reabrir pelo botão, o foco vai pro título do cartão (o botão some).
  useEffect(() => {
    if (skipped === false && reopenedRef.current) {
      reopenedRef.current = false;
      headingRef.current?.focus();
    }
  }, [skipped]);

  if (identity.console) return <FromYourTime consoleName={identity.console} />;
  if (skipped === null) return null;
  if (skipped) {
    const reopen = () => {
      reopenedRef.current = true;
      try {
        window.localStorage.removeItem(SKIP_KEY);
      } catch {
        // sem storage, reabre ao menos nesta visita
      }
      setSkipped(false);
    };
    return (
      <div className="mt-6">
        <button
          type="button"
          onClick={reopen}
          className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-card/50 px-4 py-2 text-sm font-semibold text-white/70 backdrop-blur transition-colors duration-200 hover:border-primary/50 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <Heart className="size-4 text-violet-300" aria-hidden="true" />
          Escolher meu primeiro console
        </button>
      </div>
    );
  }

  const choose = (name: string) => {
    try {
      window.localStorage.removeItem(SKIP_KEY);
    } catch {
      // sem storage, segue só com a gravação do perfil
    }
    saveProfileConsole(name);
  };

  const skip = () => {
    setSkipped(true);
    try {
      window.localStorage.setItem(SKIP_KEY, "1");
    } catch {
      // pular vale ao menos nesta visita
    }
  };

  return (
    <section
      aria-labelledby="primeiro-console"
      className="rise-in relative mt-10 overflow-hidden rounded-[22px] border border-white/10 bg-card/70 p-6 shadow-2xl backdrop-blur lg:p-8"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-70"
        style={{
          background:
            "radial-gradient(560px 240px at 12% 0%, rgb(139 92 246 / 0.22), transparent 70%)",
        }}
      />
      <div className="relative flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-xl">
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-violet-300">
            <Heart className="size-4" aria-hidden="true" />
            Console do coração
          </p>
          <h2
            id="primeiro-console"
            ref={headingRef}
            tabIndex={-1}
            className="mt-2 text-3xl font-extrabold tracking-tight outline-none"
          >
            Qual foi seu primeiro console?
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Aquele que ficava ligado no seu quarto. A gente guarda esse carinho
            no seu perfil e separa os jogos do seu tempo.
          </p>
        </div>
        <button
          type="button"
          onClick={skip}
          className="shrink-0 rounded-xl border border-white/15 px-4 py-2.5 text-sm font-bold text-white/80 transition-colors duration-200 hover:bg-white/5 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          Pular por agora
        </button>
      </div>

      <div className="relative mt-6 grid max-h-[19rem] grid-cols-2 gap-3 overflow-y-auto pr-1 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
        {consoles.map((consoleOption) => (
          <button
            key={consoleOption.name}
            type="button"
            onClick={() => choose(consoleOption.name)}
            aria-label={`Meu primeiro console foi ${consoleOption.name}`}
            className="group flex min-h-16 items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-left transition-[transform,border-color,background-color] duration-200 ease-out hover:-translate-y-0.5 hover:border-primary/60 hover:bg-primary/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none motion-reduce:hover:translate-y-0"
          >
            <span
              aria-hidden="true"
              className="size-3 shrink-0 rounded-full shadow-[0_0_12px_-2px_currentColor]"
              style={{ backgroundColor: consoleOption.color, color: consoleOption.color }}
            />
            <span className="min-w-0">
              <span className="block truncate text-sm font-extrabold tracking-wide">
                {consoleOption.name}
              </span>
              <span className="block text-xs text-muted-foreground transition-colors duration-200 group-hover:text-violet-200">
                Foi esse
              </span>
            </span>
          </button>
        ))}
      </div>
      <p className="relative mt-4 text-xs text-muted-foreground">
        Dá pra trocar depois no Perfil, em “Console do coração”.
      </p>
    </section>
  );
}

function FromYourTime({ consoleName }: { consoleName: string }) {
  const [games, setGames] = useState<Game[]>([]);
  const [failed, setFailed] = useState(false);
  const color = consoles.find((c) => c.name === consoleName)?.color ?? "#8b5cf6";
  const library = consoleLibraries[consoleName];

  useEffect(() => {
    let cancelled = false;
    setGames([]);
    setFailed(false);
    if (!library) {
      setFailed(true);
      return;
    }
    library
      .load()
      .then((loaded) => {
        if (!cancelled) setGames(loaded.slice(0, 12));
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [library]);

  return (
    <section aria-labelledby="do-seu-tempo" className="relative mt-10">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-x-6 -top-10 h-64 opacity-60 transition-opacity duration-300 motion-reduce:transition-none"
        style={{
          background: `radial-gradient(640px 220px at 18% 0%, ${color}2e, transparent 70%), radial-gradient(520px 200px at 70% 0%, rgb(139 92 246 / 0.18), transparent 70%)`,
        }}
      />
      <div className="relative mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="do-seu-tempo" className="flex items-center gap-2 text-xl font-bold">
            <Gamepad2 className="size-5 text-violet-300" aria-hidden="true" />
            Do seu tempo
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Jogos de {library?.title ?? consoleName}, pra voltar pro quarto por um instante.
          </p>
        </div>
        <Link
          to="/consoles"
          className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-card/60 px-4 py-2.5 text-sm font-bold transition-colors duration-200 hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          Ver o console
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </div>

      {failed ? (
        <p className="relative rounded-2xl border border-white/10 bg-card/60 p-5 text-sm text-muted-foreground">
          Não deu pra carregar os jogos desse console agora.
        </p>
      ) : games.length === 0 ? (
        <div className="relative flex gap-4 overflow-hidden py-2" aria-hidden="true">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="aspect-[183/277] w-48 shrink-0 animate-pulse rounded-xl bg-white/5 motion-reduce:animate-none" />
          ))}
        </div>
      ) : (
        <div className="no-scrollbar relative -mx-2 flex snap-x snap-proximity gap-4 overflow-x-auto overscroll-x-contain px-2 py-2 [scrollbar-width:none]">
          {games.map((game) => (
            <Link
              key={game.id}
              to="/consoles"
              aria-label={`${game.title}, ${game.platform}`}
              className="rise-in relative aspect-[183/277] w-48 shrink-0 snap-start overflow-hidden rounded-xl text-left ring-2 ring-transparent transition-[transform,box-shadow] duration-200 ease-out hover:shadow-2xl hover:shadow-primary/20 hover:ring-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none motion-safe:hover:-translate-y-1"
            >
              <Image src={game.cover} alt="" fill sizes="192px" className="object-cover" />
              <span className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/90 via-black/55 to-transparent p-3 pt-10">
                <span className="block truncate text-sm font-bold text-white">{game.title}</span>
                <span className="block truncate text-xs text-white/70">{game.platform}</span>
              </span>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
