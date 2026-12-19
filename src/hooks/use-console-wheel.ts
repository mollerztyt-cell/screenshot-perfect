import { useEffect, type RefObject } from "react";

// Mouse-wheel notches benefit from easing. Keep fine-grained trackpad events,
// touch, keyboard navigation and the scrollbar on the browser's native path.
function discreteWheel(event: WheelEvent) {
  if (event.deltaMode !== 0) return true;
  const magnitude = Math.abs(event.deltaY);
  return magnitude >= 40 && [40, 50, 100, 120].some((step) => magnitude % step === 0);
}

const TIME_CONSTANT = 82;

export function useConsoleWheel(pageRef: RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    const main = pageRef.current?.closest<HTMLElement>("main");
    if (!main) return;
    const scroller = main;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame: number | null = null;
    let target = scroller.scrollTop;
    let position = target;
    let lastTime = 0;
    let direction = 0;

    function maximum() {
      return Math.max(0, scroller.scrollHeight - scroller.clientHeight);
    }

    function cancel() {
      if (frame !== null) window.cancelAnimationFrame(frame);
      frame = null;
      target = scroller.scrollTop;
      position = target;
      direction = 0;
    }

    function tick(now: number) {
      const elapsed = Math.min(64, Math.max(0, now - lastTime));
      lastTime = now;
      target = Math.min(maximum(), Math.max(0, target));

      // Exponential smoothing uses elapsed time, not a fixed number of frames.
      // A high-refresh display can use every available animation frame.
      position += (target - position) * (1 - Math.exp(-elapsed / TIME_CONSTANT));

      if (Math.abs(target - position) < 0.75) {
        scroller.scrollTop = target;
        cancel();
        return;
      }

      scroller.scrollTop = position;
      frame = window.requestAnimationFrame(tick);
    }

    function onWheel(event: WheelEvent) {
      const element = event.target instanceof Element ? event.target : null;
      const isEditable = element?.closest("input, textarea, select, [contenteditable], [role=slider]");
      const nestedScroller = element?.closest("[data-native-scroll]");
      if (
        reducedMotion.matches ||
        event.defaultPrevented ||
        !event.cancelable ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        isEditable ||
        nestedScroller ||
        Math.abs(event.deltaX) >= Math.abs(event.deltaY) ||
        !discreteWheel(event)
      ) {
        cancel();
        return;
      }

      const multiplier =
        event.deltaMode === 1 ? 40 : event.deltaMode === 2 ? scroller.clientHeight : 1;
      const max = maximum();
      const delta = event.deltaY * multiplier;
      const nextDirection = Math.sign(delta);

      if (!delta || !max) return;
      if (frame === null || nextDirection !== direction) {
        position = scroller.scrollTop;
        target = position;
      }

      // Bound accumulated motion so a rapid flick never queues a long animation.
      const maxTravel = Math.max(240, scroller.clientHeight * 1.2);
      const actual = scroller.scrollTop;
      const next = Math.max(
        0,
        Math.min(max, actual + maxTravel, Math.max(actual - maxTravel, target + delta)),
      );

      if (Math.abs(next - actual) < 0.75) {
        cancel();
        return;
      }

      event.preventDefault();
      target = next;
      direction = nextDirection;
      if (frame === null) {
        lastTime = performance.now();
        frame = window.requestAnimationFrame(tick);
      }
    }

    // Cancel inertia before native scrollbar drags, keyboard scroll, or touch gestures.
    function onKey(event: KeyboardEvent) {
      if (["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "].includes(event.key)) {
        cancel();
      }
    }

    scroller.addEventListener("wheel", onWheel, { passive: false });
    scroller.addEventListener("pointerdown", cancel, { passive: true });
    scroller.addEventListener("touchstart", cancel, { passive: true });
    window.addEventListener("keydown", onKey, true);
    window.addEventListener("blur", cancel);
    document.addEventListener("visibilitychange", cancel);
    reducedMotion.addEventListener("change", cancel);

    return () => {
      cancel();
      scroller.removeEventListener("wheel", onWheel);
      scroller.removeEventListener("pointerdown", cancel);
      scroller.removeEventListener("touchstart", cancel);
      window.removeEventListener("keydown", onKey, true);
      window.removeEventListener("blur", cancel);
      document.removeEventListener("visibilitychange", cancel);
      reducedMotion.removeEventListener("change", cancel);
    };
  }, [pageRef]);
}
