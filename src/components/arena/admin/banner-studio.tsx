import { useEffect, useRef, useState, type CSSProperties } from "react";
import { ArrowLeft, ArrowRight, Gamepad2, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import Image from "@/components/arena/image";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import type { AdminBanner, AdminContent } from "@/lib/admin-content";
import type { Game } from "@/lib/data";
import {
  ConfirmButton,
  Field,
  PAGES,
  Switch,
  factorySlides,
  newId,
  slideOf,
  sortedBanners,
  useArt,
  type Save,
  type Slide,
} from "./admin-shared";
import { CONSOLES, useCatalog, useGameList } from "./game-picker";
import { HeroView, Monitor } from "./live-screen";

const blank = (order: number): AdminBanner => ({
  id: newId(),
  title: "",
  subtitle: "",
  cta: "",
  href: "/consoles",
  artUrl: "",
  position: "50% 50%",
  sortOrder: order,
  active: true,
});

/** A linha mais comprida que cabe no banner sem sair da área do texto. */
const LINE_MAX = 24;

export function BannerStudio({ content, save }: { content: AdminContent; save: Save }) {
  const own = sortedBanners(content);
  /** O que está sendo mexido e ainda não foi pro ar, por banner. */
  const [drafts, setDrafts] = useState<Record<string, AdminBanner>>({});
  const [fresh, setFresh] = useState<AdminBanner>(() => blank(own.length));
  const [picked, setPicked] = useState<string>(() => own[0]?.id ?? "novo");
  const [choosing, setChoosing] = useState(false);
  const [dragging, setDragging] = useState<string | null>(null);
  /** O link que não abriu: com ele, o banner não vai pro ar. */
  const [badArt, setBadArt] = useState("");

  const saved = own.find((banner) => banner.id === picked);
  const factory = factorySlides.find((slide) => slide.key === picked);
  const isNew = !saved && !factory;
  const editing = factory ? null : saved ? (drafts[saved.id] ?? saved) : fresh;
  const dirty = Boolean(saved && drafts[saved.id]);
  const slide: Slide = factory ?? slideOf(editing ?? fresh);

  const edit = (change: Partial<AdminBanner>) => {
    if (!editing) return;
    if (isNew) setFresh({ ...fresh, ...change });
    else setDrafts((all) => ({ ...all, [editing.id]: { ...editing, ...change } }));
  };
  const forget = (id: string) =>
    setDrafts((all) => Object.fromEntries(Object.entries(all).filter(([key]) => key !== id)));
  const write = (change: (banners: AdminBanner[]) => AdminBanner[], what: string) =>
    save(
      (now) => ({
        ...now,
        banners: change(sortedBanners(now)).map((banner, order) => ({
          ...banner,
          sortOrder: order,
        })),
      }),
      what,
    );

  const lines = (editing?.title ?? "").split("\n");
  const tidy = (banner: AdminBanner): AdminBanner => ({
    ...banner,
    title: banner.title
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .slice(0, 2)
      .join("\n"),
    artUrl: banner.artUrl.trim(),
  });
  const complete = Boolean(
    editing?.title.trim() && editing.artUrl.trim() && editing.artUrl.trim() !== badArt,
  );

  const publish = async () => {
    if (!editing || !complete) return;
    const banner = tidy({ ...editing, active: true });
    const name = banner.title.replace("\n", " ");
    if (isNew) {
      if (!(await write((all) => [banner, ...all], `Banner no ar: ${name}`))) return;
      setFresh(blank(0));
      setPicked(banner.id);
    } else {
      const ok = await write(
        (all) => all.map((item) => (item.id === banner.id ? banner : item)),
        saved?.active ? `Banner mudado: ${name}` : `Banner no ar: ${name}`,
      );
      if (ok) forget(banner.id);
    }
  };
  const move = (id: string, to: number) => {
    const from = own.findIndex((banner) => banner.id === id);
    if (from < 0 || to < 0 || to >= own.length || from === to) return;
    void write((all) => {
      const next = [...all];
      const [banner] = next.splice(from, 1);
      if (banner) next.splice(to, 0, banner);
      return next;
    }, "Ordem dos banners mudada");
  };

  const useGame = (game: Game) => {
    setChoosing(false);
    edit({
      title: game.title.replace(/: /, ":\n"),
      subtitle: editing?.subtitle || "Já disponível no catálogo",
      cta: editing?.cta || "Conferir",
      href: "/consoles",
      artUrl: game.wideArt ?? "",
      position: "50% 30%",
    });
    if (!game.wideArt) toast("Esse jogo não tem arte larga. Cole o link de uma imagem.");
  };

  const at = own.findIndex((banner) => banner.id === picked);

  return (
    <div className="pn-studio">
      <Monitor
        state={
          factory
            ? content.bannersReplace && own.some((banner) => banner.active)
              ? "off"
              : "air"
            : saved && !dirty
              ? saved.active
                ? "air"
                : "off"
              : "preview"
        }
        label={
          factory
            ? "Banner de fábrica"
            : isNew
              ? "Banner novo, só você está vendo"
              : dirty
                ? "Mudanças que ainda não foram pro ar"
                : saved?.active
                  ? "Girando no Início"
                  : "Guardado, ninguém vê"
        }
      >
        <HeroView
          slide={slide}
          onArt={(url, ok) => setBadArt((now) => (ok ? (now === url ? "" : now) : url))}
          {...(editing ? { onFrame: (position) => edit({ position }) } : {})}
        />
      </Monitor>

      {editing ? (
        <form
          className="pn-form"
          onSubmit={(event) => {
            event.preventDefault();
            void publish();
          }}
        >
          <button
            type="button"
            data-pad-first=""
            className="pn-button pn-wide"
            onClick={() => setChoosing(true)}
          >
            <Gamepad2 className="size-5" aria-hidden="true" />
            Montar com um jogo do catálogo
          </button>
          <Field
            label="Título"
            hint={
              lines.some((line) => line.trim().length > LINE_MAX)
                ? "Linha comprida: aperte Enter no meio pra quebrar em duas."
                : "Até duas linhas. Enter quebra."
            }
          >
            {(id, hint) => (
              <textarea
                id={id}
                aria-describedby={hint}
                rows={2}
                value={editing.title}
                placeholder="Novo jogo chegou"
                onChange={(event) =>
                  edit({ title: event.target.value.split("\n").slice(0, 2).join("\n") })
                }
              />
            )}
          </Field>
          <Field label="Texto de baixo">
            {(id) => (
              <input
                id={id}
                value={editing.subtitle}
                placeholder="Já disponível no catálogo"
                onChange={(event) => edit({ subtitle: event.target.value })}
              />
            )}
          </Field>
          <div className="pn-row">
            <Field label="Botão">
              {(id) => (
                <input
                  id={id}
                  value={editing.cta}
                  placeholder="Sem botão"
                  onChange={(event) => edit({ cta: event.target.value })}
                />
              )}
            </Field>
            <Field label="Leva pra">
              {(id) => (
                <select
                  id={id}
                  value={editing.href}
                  disabled={!editing.cta.trim()}
                  onChange={(event) => edit({ href: event.target.value })}
                >
                  {PAGES.map((page) => (
                    <option key={page.href} value={page.href}>
                      {page.label}
                    </option>
                  ))}
                </select>
              )}
            </Field>
          </div>
          <Field
            label="Link da arte"
            hint="Imagem deitada, de preferência com 1920 de largura ou mais."
          >
            {(id, hint) => (
              <input
                id={id}
                aria-describedby={hint}
                value={editing.artUrl}
                placeholder="https://"
                inputMode="url"
                spellCheck={false}
                onChange={(event) => edit({ artUrl: event.target.value })}
              />
            )}
          </Field>
          <div className="pn-actions">
            {(isNew || dirty || !saved?.active) && (
              <button type="submit" className="pn-button pn-button-air" disabled={!complete}>
                {saved?.active ? "Atualizar no ar" : "Colocar no ar"}
              </button>
            )}
            {dirty && saved && (
              <button type="button" className="pn-button" onClick={() => forget(saved.id)}>
                Descartar
              </button>
            )}
            {saved?.active && !dirty && (
              <button
                type="button"
                className="pn-button"
                onClick={() =>
                  void write(
                    (all) =>
                      all.map((item) => (item.id === saved.id ? { ...item, active: false } : item)),
                    `Banner fora do ar: ${saved.title.replace("\n", " ")}`,
                  )
                }
              >
                Tirar do ar
              </button>
            )}
            {saved && (
              <ConfirmButton
                className="pn-button pn-danger"
                sure="Apagar mesmo?"
                onConfirm={() => {
                  forget(saved.id);
                  setPicked(own.find((banner) => banner.id !== saved.id)?.id ?? "novo");
                  void write(
                    (all) => all.filter((item) => item.id !== saved.id),
                    `Banner apagado: ${saved.title.replace("\n", " ")}`,
                  );
                }}
              >
                <Trash2 className="size-4" aria-hidden="true" />
                Apagar
              </ConfirmButton>
            )}
          </div>
        </form>
      ) : (
        <div className="pn-form">
          <h2>{slide.lines.join(" ")}</h2>
          <p>
            Este já vem no Vyron, então não dá pra editar. Pra ele não girar mais, ligue “Só os
            meus” aqui embaixo.
          </p>
          <button type="button" className="pn-button" onClick={() => setPicked("novo")}>
            <Plus className="size-4" aria-hidden="true" />
            Criar um banner
          </button>
        </div>
      )}

      <section className="pn-strip-area">
        <header>
          <h2>Ordem em que giram</h2>
          {at >= 0 && own.length > 1 && (
            <div className="pn-order">
              <button
                type="button"
                aria-label="Mostrar antes"
                disabled={at === 0}
                onClick={() => move(picked, at - 1)}
              >
                <ArrowLeft className="size-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="Mostrar depois"
                disabled={at === own.length - 1}
                onClick={() => move(picked, at + 1)}
              >
                <ArrowRight className="size-4" aria-hidden="true" />
              </button>
            </div>
          )}
          <Switch
            checked={content.bannersReplace}
            onChange={(value) =>
              void save(
                (now) => ({ ...now, bannersReplace: value }),
                value ? "Início só com os seus banners" : "Banners de fábrica de volta",
              )
            }
          >
            Só os meus
          </Switch>
        </header>
        <ul
          className="pn-strip"
          data-only-own={content.bannersReplace && own.some((b) => b.active) ? "" : undefined}
        >
          <li>
            <button
              type="button"
              className="pn-new"
              aria-pressed={picked === "novo"}
              onClick={() => setPicked("novo")}
            >
              <Plus className="size-6" aria-hidden="true" />
              Banner novo
            </button>
          </li>
          {own.map((banner, order) => (
            <li
              key={banner.id}
              draggable
              data-dragging={dragging === banner.id ? "" : undefined}
              onDragStart={(event) => {
                event.dataTransfer.effectAllowed = "move";
                setDragging(banner.id);
              }}
              onDragOver={(event) => dragging && event.preventDefault()}
              onDrop={(event) => {
                event.preventDefault();
                if (dragging) move(dragging, order);
              }}
              onDragEnd={() => setDragging(null)}
            >
              <Thumb
                slide={slideOf(drafts[banner.id] ?? banner)}
                pressed={picked === banner.id}
                state={!banner.active ? "off" : drafts[banner.id] ? "preview" : "air"}
                onClick={() => setPicked(banner.id)}
              />
            </li>
          ))}
          {factorySlides.map((item) => (
            <li key={item.key} data-factory="">
              <Thumb
                slide={item}
                pressed={picked === item.key}
                state="factory"
                onClick={() => setPicked(item.key)}
              />
            </li>
          ))}
        </ul>
      </section>

      <GameDialog open={choosing} onOpenChange={setChoosing} content={content} onPick={useGame} />
    </div>
  );
}

function Thumb({
  slide,
  pressed,
  state,
  onClick,
}: {
  slide: Slide;
  pressed: boolean;
  state: "air" | "preview" | "off" | "factory";
  onClick: () => void;
}) {
  const art = useArt(slide);
  const name = slide.lines.join(" ").trim() || "Sem título";
  const status = {
    air: "no ar",
    preview: "com mudanças",
    off: "fora do ar",
    factory: "de fábrica",
  }[state];
  return (
    <button
      type="button"
      className="pn-thumb"
      data-state={state}
      aria-pressed={pressed}
      aria-label={`${name}, ${status}`}
      onClick={onClick}
    >
      {art && (
        <img
          key={art}
          src={art}
          alt=""
          draggable={false}
          style={{ objectPosition: slide.position }}
          onError={hide}
        />
      )}
      <span>{name}</span>
      <i aria-hidden="true" />
    </button>
  );
}

/** Escolhe um jogo e o banner nasce pronto: nome, texto, botão e arte. */
function GameDialog({
  open,
  onOpenChange,
  content,
  onPick,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  content: AdminContent;
  onPick: (game: Game) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="pn-dialog max-w-[980px] gap-0 rounded-2xl border-white/10 bg-[#101117] p-0">
        <DialogTitle className="px-6 pt-6 text-2xl font-extrabold">
          Qual jogo vai pro banner?
        </DialogTitle>
        <DialogDescription className="px-6 pt-1 pb-4 text-sm text-white/70">
          Nome, texto, botão e arte entram sozinhos. Depois você muda o que quiser.
        </DialogDescription>
        {open && <GameChoice content={content} onPick={onPick} />}
      </DialogContent>
    </Dialog>
  );
}

function GameChoice({ content, onPick }: { content: AdminContent; onPick: (game: Game) => void }) {
  const [consoleKey, setConsoleKey] = useState("PS5");
  const [query, setQuery] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const { games, ready, version } = useCatalog(consoleKey, content.catalogOverrides);
  const { found, shown, end } = useGameList(games, query, consoleKey);
  useEffect(() => input.current?.focus(), []);
  return (
    <div className="pn-app pn-choice" data-version={version}>
      <div className="pn-choice-top">
        <label className="pn-search">
          <Search className="size-5" aria-hidden="true" />
          <input
            ref={input}
            value={query}
            aria-label="Buscar jogo"
            placeholder="Buscar jogo"
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <select
          aria-label="Console"
          value={consoleKey}
          onChange={(event) => setConsoleKey(event.target.value)}
        >
          {CONSOLES.map((item) => (
            <option key={item.key} value={item.key}>
              {item.title}
            </option>
          ))}
        </select>
      </div>
      <ul className="pn-covers" style={{ "--ad-cover": "116px" } as CSSProperties}>
        {shown.map((game, index) => (
          <li key={`${game.id}-${index}`}>
            <button
              type="button"
              className="pn-cover"
              data-no-art={game.wideArt ? undefined : ""}
              aria-label={game.title}
              onClick={() => onPick(game)}
            >
              <span>{game.title}</span>
              <Image cover src={game.cover} alt="" draggable={false} onError={hide} />
            </button>
          </li>
        ))}
      </ul>
      <div ref={end} />
      {ready && found.length === 0 && (
        <p className="pn-none">Nenhum “{query.trim()}” nesse console. Tente outro.</p>
      )}
    </div>
  );
}

const hide = (event: { currentTarget: HTMLImageElement }) => {
  event.currentTarget.style.visibility = "hidden";
};
