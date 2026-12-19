import { useEffect, useRef } from "react";

type Star = {
  x: number;
  y: number;
  radius: number;
  speed: number;
  alpha: number;
  phase: number;
  violet: boolean;
};

const overscan = 3;

function createStars(width: number, height: number): Star[] {
  const count = Math.min(275, Math.max(40, Math.round((width * height) / 9700)));
  return Array.from({ length: count }, () => {
    const near = Math.random() < 0.27;
    return {
      x: Math.random() * width,
      y: Math.random() * height,
      radius: near ? 1 + Math.random() * 0.6 : 0.45 + Math.random() * 0.5,
      speed: near ? 28 + Math.random() * 12 : 13 + Math.random() * 9,
      alpha: near ? 0.38 + Math.random() * 0.28 : 0.19 + Math.random() * 0.27,
      phase: Math.random() * Math.PI * 2,
      violet: Math.random() < 0.18,
    };
  });
}

/** App-wide decorative background. It never handles pointer events. */
export function Starfield() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    let width = 0;
    let height = 0;
    let stars: Star[] = [];
    let frame = 0;
    let lastTime = 0;
    let elapsed = 0;
    // The user explicitly enabled the moving space background. Reduced-motion
    // mode keeps the drift gentler and disables twinkling instead of freezing it.
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");

    const draw = (seconds: number) => {
      context.clearRect(0, 0, width, height);
      for (const star of stars) {
        const shimmer = motion.matches ? 1 : 0.85 + 0.15 * Math.sin(seconds * 0.85 + star.phase);
        const alpha = Math.min(0.85, star.alpha * shimmer);
        context.globalAlpha = alpha;
        context.fillStyle = star.violet ? "#c5a5ff" : "#f4f2ff";
        context.beginPath();
        context.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
        context.fill();
      }
      context.globalAlpha = 1;
    };

    const resize = () => {
      const bounds = canvas.getBoundingClientRect();
      const nextWidth = Math.round(bounds.width);
      const nextHeight = Math.round(bounds.height);
      if (nextWidth < 1 || nextHeight < 1) return;
      const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.75);
      if (width === nextWidth && height === nextHeight && canvas.width === Math.round(nextWidth * pixelRatio)) return;
      width = nextWidth;
      height = nextHeight;
      canvas.width = Math.round(width * pixelRatio);
      canvas.height = Math.round(height * pixelRatio);
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      stars = createStars(width, height);
      draw(elapsed);
    };

    const stop = () => {
      if (frame) window.cancelAnimationFrame(frame);
      frame = 0;
      lastTime = 0;
    };

    const tick = (now: number) => {
      frame = 0;
      const delta = lastTime ? Math.max(0, Math.min((now - lastTime) / 1000, 0.1)) : 0;
      const drift = motion.matches ? 0.65 : 1;
      lastTime = now;
      elapsed += delta;

      for (const star of stars) {
        star.x -= star.speed * delta * drift;
        star.y -= star.speed * 0.48 * delta * drift;
        if (star.x < -overscan) {
          star.x = width + overscan;
          star.y = Math.random() * height;
        }
        if (star.y < -overscan) {
          star.y = height + overscan;
          star.x = Math.random() * width;
        }
      }
      draw(elapsed);
      frame = window.requestAnimationFrame(tick);
    };

    // Start immediately. Browsers already suspend requestAnimationFrame when
    // a document is not visible; avoid a separate gate that can freeze previews.
    resize();
    frame = window.requestAnimationFrame(tick);
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null;
    observer?.observe(canvas);
    window.addEventListener("resize", resize);

    // Embedded previews can temporarily lose their animation-frame callback.
    // Resume a stalled loop without running a second animation in parallel.
    const watchdog = window.setInterval(() => {
      if (document.hidden) return;
      if (lastTime && performance.now() - lastTime > 500) {
        stop();
        frame = window.requestAnimationFrame(tick);
      }
    }, 750);

    return () => {
      stop();
      window.clearInterval(watchdog);
      observer?.disconnect();
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <canvas
      ref={ref}
      className="starfield pointer-events-none fixed inset-0 block h-dvh w-full opacity-80"
      aria-hidden="true"
    />
  );
}
