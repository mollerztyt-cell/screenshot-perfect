import { useEffect, useId, useState, type CSSProperties } from "react";
import { cn } from "@/lib/utils";
import {
  DPAD,
  inputLevel,
  type ConsolePad,
  type PadInput,
  type PadLayout,
  type Spot,
  type StickSpot,
} from "./pad-layouts";
import type { PadState } from "./use-gamepads";
import "./controller.css";

/** Botão que o assistente está pedindo. */
export type PadHighlight =
  | { type: "button"; index: number }
  | { type: "axis"; stick: "left" | "right"; direction: "left" | "right" | "up" | "down" };

/** As fotos pesam: carregam à parte, sem segurar a abertura da tela. */
const loaders = {
  own: () => import("./pad-images-own").then((module) => module.OWN_IMAGES),
  classic: () => import("./pad-images-classic").then((module) => module.CLASSIC_IMAGES),
};
const cache: Record<string, string> = {};

export function usePadImage(photo: string): string | undefined {
  const [src, setSrc] = useState<string | undefined>(cache[photo]);
  useEffect(() => {
    let alive = true;
    if (cache[photo]) {
      setSrc(cache[photo]);
      return;
    }
    setSrc(undefined);
    const own = ["xone", "ds4", "ds5", "swpro"].includes(photo);
    void loaders[own ? "own" : "classic"]()
      .then((images: Record<string, string>) => {
        Object.assign(cache, images);
        if (alive) setSrc(images[photo]);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [photo]);
  return src;
}

/** Folga em volta da foto, pra luz dos botões de ombro não ser cortada. */
const EDGE = 46;
const STICK_PUSH = 0.36;

const turn = ([x, y, , , degrees = 0]: Spot) =>
  degrees ? `rotate(${degrees} ${x} ${y})` : undefined;

function Glow({ spot, level, fill }: { spot: Spot; level: number; fill: string }) {
  const [x, y, rx, ry] = spot;
  return (
    <g transform={turn(spot)} style={{ opacity: Math.min(1, 0.35 + level * 0.65) }}>
      <ellipse cx={x} cy={y} rx={rx * 2.1} ry={ry * 2.1} fill={`url(#${fill}-halo)`} />
      <ellipse cx={x} cy={y} rx={rx} ry={ry} fill={`url(#${fill}-lit)`} className="pd-lit-ring" />
    </g>
  );
}

type Stick = { x: number; y: number; pressed: boolean };

function StickCap({
  spot,
  stick,
  src,
  layout,
  id,
  fill,
}: {
  spot: StickSpot;
  stick: Stick;
  src: string | undefined;
  layout: PadLayout;
  id: string;
  fill: string;
}) {
  const [x, y, rx, ry] = spot.cap;
  const dx = stick.x * rx * STICK_PUSH;
  const dy = stick.y * ry * STICK_PUSH;
  const moved = Math.abs(dx) + Math.abs(dy) > 1;
  if (!src || (!moved && !stick.pressed)) return null;
  return (
    <g>
      <clipPath id={id}>
        <ellipse cx={x} cy={y} rx={rx} ry={ry} />
      </clipPath>
      <ellipse cx={x} cy={y} rx={rx + 1} ry={ry + 1} fill={spot.under} />
      <g transform={`translate(${dx} ${dy + (stick.pressed ? 3 : 0)})`}>
        <image
          href={src}
          width={layout.width}
          height={layout.height}
          clipPath={`url(#${id})`}
          preserveAspectRatio="none"
        />
        {stick.pressed && <Glow spot={spot.cap} level={1} fill={fill} />}
        <ellipse cx={x} cy={y} rx={rx} ry={ry} className="pd-stick-ring" />
      </g>
    </g>
  );
}

export type PadPhotoProps = {
  layout: PadLayout;
  /** Luz de cada ponto, de 0 a 1. */
  lights?: Readonly<Record<string, number>>;
  left?: Stick;
  right?: Stick;
  highlight?: PadHighlight | undefined;
  onHighlightClick?: (() => void) | undefined;
  onHover?: ((id: string | null) => void) | undefined;
  label: string;
  className?: string;
};

const REST: Stick = { x: 0, y: 0, pressed: false };
const PUSH = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] } as const;

/** A foto do controle, com os botões acendendo e os analógicos andando. */
export function PadPhoto({
  layout,
  lights = {},
  left = REST,
  right = REST,
  highlight,
  onHighlightClick,
  onHover,
  label,
  className,
}: PadPhotoProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const src = usePadImage(layout.photo);
  const { width, height, spots, rims = {} } = layout;
  const box = `${-EDGE} ${-EDGE} ${width + EDGE * 2} ${height + EDGE * 2}`;

  const asked = highlight && askedSpot(layout, highlight);
  const askedStick =
    highlight?.type === "axis"
      ? { side: highlight.stick, push: PUSH[highlight.direction] }
      : undefined;
  const stickOf = (side: "left" | "right", live: Stick): Stick => {
    // Parado, o analógico mostra sozinho pra que lado empurrar.
    if (askedStick?.side !== side || Math.abs(live.x) + Math.abs(live.y) > 0.2) return live;
    return { x: askedStick.push[0] * 0.8, y: askedStick.push[1] * 0.8, pressed: false };
  };

  return (
    <svg
      viewBox={box}
      role="img"
      aria-label={label}
      className={cn("pd-photo", className)}
      data-ready={src ? "" : undefined}
      style={{ "--pd-ratio": (width + EDGE * 2) / (height + EDGE * 2) } as CSSProperties}
    >
      <defs>
        <radialGradient id={`${uid}-halo`}>
          <stop offset="0" stopColor="#a866ff" stopOpacity="0" />
          <stop offset="0.36" stopColor="#a866ff" stopOpacity="0" />
          <stop offset="0.46" stopColor="#a866ff" stopOpacity="0.8" />
          <stop offset="1" stopColor="#8a3dff" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${uid}-rim`}>
          <stop offset="0.3" stopColor="#a866ff" stopOpacity="0.75" />
          <stop offset="1" stopColor="#8a3dff" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${uid}-lit`}>
          <stop offset="0" stopColor="#c9a2ff" stopOpacity="0.22" />
          <stop offset="0.6" stopColor="#a35cff" stopOpacity="0.45" />
          <stop offset="1" stopColor="#9a4dff" stopOpacity="0.95" />
        </radialGradient>
      </defs>

      {Object.entries(rims).map(
        ([id, spot]) =>
          (lights[id] ?? 0) > 0.02 && (
            <Rim key={id} spot={spot} level={lights[id] ?? 0} uid={uid} />
          ),
      )}
      {asked && highlight.type === "button" && rims[String(highlight.index)] && (
        <g className="pd-asked">
          <Rim spot={asked} level={1} uid={uid} />
        </g>
      )}

      {src && (
        <image
          href={src}
          width={width}
          height={height}
          className="pd-image"
          preserveAspectRatio="none"
        />
      )}

      {layout.left && (
        <StickCap
          spot={layout.left}
          stick={stickOf("left", left)}
          src={src}
          layout={layout}
          id={`${uid}-l`}
          fill={uid}
        />
      )}
      {layout.right && (
        <StickCap
          spot={layout.right}
          stick={stickOf("right", right)}
          src={src}
          layout={layout}
          id={`${uid}-r`}
          fill={uid}
        />
      )}

      {Object.entries(spots).map(([id, spot]) => {
        const level = lights[id] ?? 0;
        return level > 0.02 ? <Glow key={id} spot={spot} level={level} fill={uid} /> : null;
      })}

      {asked && (
        <g
          transform={turn(asked)}
          className={cn("pd-asked", onHighlightClick && "cursor-pointer")}
          onClick={onHighlightClick}
          role={onHighlightClick ? "button" : undefined}
          aria-label={onHighlightClick ? "Simular botão destacado" : undefined}
        >
          <ellipse cx={asked[0]} cy={asked[1]} rx={asked[2] + 5} ry={asked[3] + 5} />
          <ellipse cx={asked[0]} cy={asked[1]} rx={asked[2] + 17} ry={asked[3] + 17} />
        </g>
      )}

      {onHover &&
        Object.entries({ ...rims, ...spots }).map(([id, spot]) => (
          <ellipse
            key={id}
            cx={spot[0]}
            cy={spot[1]}
            rx={spot[2] + 6}
            ry={spot[3] + 6}
            transform={turn(spot)}
            fill="transparent"
            onPointerEnter={() => onHover(id)}
            onPointerLeave={() => onHover(null)}
          />
        ))}
    </svg>
  );
}

function Rim({ spot, level, uid }: { spot: Spot; level: number; uid: string }) {
  const [x, y, rx, ry] = spot;
  return (
    <g transform={turn(spot)} style={{ opacity: Math.min(1, 0.3 + level * 0.7) }}>
      <ellipse cx={x} cy={y} rx={rx * 1.35} ry={ry * 3.4} fill={`url(#${uid}-rim)`} />
      <ellipse cx={x} cy={y} rx={rx} ry={ry * 1.25} className="pd-rim" />
    </g>
  );
}

function askedSpot(layout: PadLayout, highlight: PadHighlight): Spot | undefined {
  if (highlight.type === "axis") return layout[highlight.stick]?.cap;
  if (highlight.index === 10) return layout.left?.cap;
  if (highlight.index === 11) return layout.right?.cap;
  return layout.spots[highlight.index] ?? layout.rims?.[highlight.index];
}

const stickFrom = (pad: PadState | undefined, x: number, y: number, click: number): Stick => ({
  x: pad?.axes[x] ?? 0,
  y: pad?.axes[y] ?? 0,
  pressed: (pad?.values[click] ?? 0) > 0.5,
});

/** O controle da pessoa, do jeito que ele está agora. */
export function OwnPadPhoto({
  layout,
  pad,
  ...rest
}: Omit<PadPhotoProps, "lights" | "left" | "right"> & { pad: PadState | undefined }) {
  const lights: Record<string, number> = {};
  pad?.values.forEach((value, index) => {
    lights[index] = value;
  });
  return (
    <PadPhoto
      {...rest}
      layout={layout}
      lights={lights}
      left={stickFrom(pad, 0, 1, 10)}
      right={stickFrom(pad, 2, 3, 11)}
    />
  );
}

/** O controle de um console, respondendo ao controle da pessoa. */
export function ConsolePadPhoto({
  console: machine,
  pad,
  hovered,
  ...rest
}: Omit<PadPhotoProps, "lights" | "left" | "right" | "layout" | "label"> & {
  console: ConsolePad;
  pad: PadState | undefined;
  hovered: string | null;
}) {
  const { layout } = machine;
  const lights: Record<string, number> = {};
  const levelOf = (inputs: readonly PadInput[]) =>
    Math.max(...inputs.map((input) => inputLevel(pad, input)));
  for (const control of machine.controls) lights[control.id] = levelOf(control.input);
  for (const way of DPAD) {
    const id = layout.spots[way.id] ? way.id : String(way.button);
    lights[id] = levelOf(machine.stickAsDpad ? [way.button, way.axis] : [way.button]);
    if (hovered === "dpad") lights[id] = 1;
  }
  lights["16"] = pad?.values[16] ?? 0;
  if (hovered) lights[hovered] = 1;
  const left = stickFrom(pad, 0, 1, 10);
  const right = stickFrom(pad, 2, 3, 11);
  if (hovered === "l3" || hovered === "left") left.pressed = true;
  if (hovered === "r3" || hovered === "right") right.pressed = true;
  return (
    <PadPhoto
      {...rest}
      layout={layout}
      lights={lights}
      left={left}
      right={right}
      label={`Controle do ${machine.name}`}
    />
  );
}
