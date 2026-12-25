import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import { ArrowRight, Megaphone, Move, X } from "lucide-react";
import type { AdminAnnouncement } from "@/lib/admin-content";
import { Tally, useArt, type Slide } from "./admin-shared";

/** "38% center" vira [38, 50]. */
export function parsePosition(position: string): [number, number] {
  const one = (value: string | undefined) => {
    if (!value || value === "center") return 50;
    if (value === "left" || value === "top") return 0;
    if (value === "right" || value === "bottom") return 100;
    const number = parseFloat(value);
    return Number.isFinite(number) ? Math.max(0, Math.min(100, number)) : 50;
  };
  const [x, y] = position.trim().split(/\s+/);
  return [one(x), one(y)];
}

/**
 * O banner do Início em miniatura, nas mesmas proporções do de verdade
 * numa tela de 1920 por 1080. Com onFrame, a arte se arrasta.
 */
export function HeroView({
  slide,
  dots,
  current = 0,
  onFrame,
  onArt,
}: {
  slide: Slide;
  dots?: number;
  current?: number;
  onFrame?: (position: string) => void;
  /** Avisa se a arte abriu ou não. */
  onArt?: (url: string, ok: boolean) => void;
}) {
  const art = useArt(slide);
  const image = useRef<HTMLImageElement>(null);
  const grab = useRef<{ x: number; y: number; at: [number, number] } | null>(null);
  const [state, setState] = useState<{ src: string; ok: boolean }>({ src: "", ok: false });
  const [moved, setMoved] = useState(false);
  const failed = art !== "" && state.src === art && !state.ok;
  const ready = art !== "" && state.src === art && state.ok;

  /** Quanto sobra da arte pra cada lado: é o que dá pra arrastar. */
  const slack = (): [number, number] => {
    const node = image.current;
    if (!node?.naturalWidth) return [0, 0];
    const scale = Math.max(
      node.clientWidth / node.naturalWidth,
      node.clientHeight / node.naturalHeight,
    );
    return [
      node.naturalWidth * scale - node.clientWidth,
      node.naturalHeight * scale - node.clientHeight,
    ];
  };
  const place = (x: number, y: number) => {
    const round = (value: number) => Math.round(Math.max(0, Math.min(100, value)));
    setMoved(true);
    onFrame?.(`${round(x)}% ${round(y)}%`);
  };
  const drag = (event: PointerEvent) => {
    const from = grab.current;
    if (!from) return;
    const [sx, sy] = slack();
    place(
      sx > 1 ? from.at[0] - ((event.clientX - from.x) / sx) * 100 : from.at[0],
      sy > 1 ? from.at[1] - ((event.clientY - from.y) / sy) * 100 : from.at[1],
    );
  };
  const nudge = (event: KeyboardEvent) => {
    const by = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -2], ArrowDown: [0, 2] }[
      event.key
    ];
    if (!by) return;
    event.preventDefault();
    const [x, y] = parsePosition(slide.position);
    place(x + (by[0] ?? 0), y + (by[1] ?? 0));
  };
  const framing = Boolean(onFrame) && ready;

  return (
    <div className="pn-hero">
      <div key={slide.key} className="pn-hero-art">
        {art && (
          <img
            ref={image}
            src={art}
            alt=""
            draggable={false}
            style={{ objectPosition: slide.position }}
            data-failed={failed ? "" : undefined}
            onLoad={() => {
              setState({ src: art, ok: true });
              onArt?.(art, true);
            }}
            onError={() => {
              setState({ src: art, ok: false });
              onArt?.(art, false);
            }}
          />
        )}
      </div>
      {framing && (
        <div
          className="pn-frame"
          role="group"
          tabIndex={0}
          aria-label="Enquadrar a arte: arraste, ou use as setas do teclado"
          onKeyDown={nudge}
          onPointerDown={(event) => {
            event.currentTarget.setPointerCapture(event.pointerId);
            grab.current = {
              x: event.clientX,
              y: event.clientY,
              at: parsePosition(slide.position),
            };
          }}
          onPointerMove={drag}
          onPointerUp={() => (grab.current = null)}
          onPointerCancel={() => (grab.current = null)}
        >
          {!moved && (
            <span>
              <Move className="size-4" aria-hidden="true" />
              Arraste a arte pra enquadrar
            </span>
          )}
        </div>
      )}
      <div key={`${slide.key}-t`} className="pn-hero-text">
        <strong>
          {slide.lines.map((line, index) => (
            <span key={index}>{line || "\u00a0"}</span>
          ))}
        </strong>
        {slide.subtitle && <p>{slide.subtitle}</p>}
        {slide.cta && (
          <em>
            {slide.cta}
            <ArrowRight aria-hidden="true" />
          </em>
        )}
      </div>
      {!art && slide.own && (
        <p className="pn-hero-wait">
          {slide.lines.some(Boolean) ? "Falta a arte" : "O banner aparece aqui"}
        </p>
      )}
      {failed && <p className="pn-hero-warn">Essa imagem não abriu. Confira o link.</p>}
      {dots !== undefined && dots > 1 && (
        <div className="pn-hero-dots" aria-hidden="true">
          {Array.from({ length: dots }, (_, index) => (
            <i key={index} data-on={index === current ? "" : undefined} />
          ))}
        </div>
      )}
    </div>
  );
}

/** A faixa de aviso, com o mesmo desenho da que aparece no app. */
export function NoticeBar({ notice }: { notice: AdminAnnouncement }) {
  return (
    <div className="pn-notice">
      <Megaphone aria-hidden="true" />
      <p>
        <b>{notice.title || "Título do aviso"}</b>
        {notice.body && <span> — {notice.body}</span>}
        {notice.linkLabel && notice.linkHref && <u>{notice.linkLabel}</u>}
      </p>
      <X aria-hidden="true" />
    </div>
  );
}

const MENU = ["Início", "Consoles", "Emuladores", "Meus jogos", "Multiplayer", "Celular", "Loja"];

/** A tela inteira do Vyron em miniatura. zoom aproxima o topo. */
export function VyronScreen({
  slide,
  dots,
  current,
  notice,
  zoom = 1,
}: {
  slide: Slide;
  dots?: number;
  current?: number;
  notice: AdminAnnouncement | null;
  zoom?: number;
}) {
  return (
    <div className="pn-vyron" data-close={zoom > 1 ? "" : undefined} aria-hidden="true">
      <div style={{ "--ad-zoom": zoom } as CSSProperties}>
        <aside>
          <img src="/images/vyron-logo.svg" alt="" draggable={false} />
          {MENU.map((item) => (
            <span key={item}>{item}</span>
          ))}
        </aside>
        <main>
          <HeroView
            slide={slide}
            {...(dots === undefined ? {} : { dots })}
            {...(current === undefined ? {} : { current })}
          />
          <div className="pn-vyron-rail">
            {Array.from({ length: 8 }, (_, index) => (
              <i key={index} />
            ))}
          </div>
        </main>
        {notice && <NoticeBar notice={notice} />}
      </div>
    </div>
  );
}

/** Monitor de estúdio: moldura, vidro e a luz de quem está no ar. */
export function Monitor({
  state,
  label,
  offLabel = "FORA DO AR",
  children,
  aside,
}: {
  state: "air" | "preview" | "off";
  label: string;
  offLabel?: string;
  children: ReactNode;
  aside?: ReactNode;
}) {
  // A luz pisca só na hora em que entra no ar.
  const before = useRef(state);
  const [cut, setCut] = useState(false);
  useEffect(() => {
    const entered = before.current !== "air" && state === "air";
    before.current = state;
    if (!entered) return;
    setCut(true);
    const timer = window.setTimeout(() => setCut(false), 900);
    return () => window.clearTimeout(timer);
  }, [state]);
  return (
    <figure className="pn-monitor" data-state={state} data-cut={cut ? "" : undefined}>
      <div className="pn-glass">{children}</div>
      <figcaption>
        <Tally state={state}>
          {state === "air" ? "NO AR" : state === "preview" ? "PRÉVIA" : offLabel}
        </Tally>
        <span>{label}</span>
        {aside}
      </figcaption>
    </figure>
  );
}
