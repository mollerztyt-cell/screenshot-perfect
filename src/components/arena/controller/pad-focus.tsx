import { bpPadState, type BpPadAction } from "@/lib/big-picture";
import { getPadKind, type PadKind } from "@/components/arena/controller/use-gamepads";

/**
 * Navegação por controle no app todo (menos no Big Picture, que tem a
 * dele). O foco é o do navegador: aqui só se escolhe PRA ONDE ele vai,
 * olhando a posição das coisas na tela. Por isso tela nova já funciona
 * sem código extra.
 *
 * Ajudas opcionais no HTML:
 * - data-pad-first: onde o foco cai ao entrar na tela ou janela;
 * - data-pad-layer: painel que prende o foco enquanto está aberto.
 */
export type PadDirection = "up" | "down" | "left" | "right";
export type PadAction = Exclude<BpPadAction, PadDirection>;
export type PadSound = "move" | "select" | "back" | "section";

export type PadHooks = {
  onMode: (active: boolean, kind: PadKind) => void;
  /** Controle parado na tela de teste: os botões são pra testar. */
  onTesting: (testing: boolean) => void;
  /** Teclado ou lista por cima: ele recebe os botões primeiro. */
  overlay: (input: PadDirection | PadAction) => boolean;
  type: (field: HTMLInputElement | HTMLTextAreaElement) => void;
  choose: (field: HTMLSelectElement) => void;
  search: () => void;
  bigPicture: () => void;
  play: (sound: PadSound) => void;
};

const FOCUSABLE =
  'a[href], button, input, select, textarea, summary, video[controls], [role="menuitem"], [role="menuitemradio"], [role="menuitemcheckbox"], [role="option"], [role="slider"], [tabindex]';
const NATIVE =
  'a[href], button, input, select, textarea, summary, video[controls], [role="menuitem"], [role="menuitemradio"], [role="menuitemcheckbox"], [role="option"], [role="slider"], [role="button"], [role="link"], [role="tab"]';
const LAYERS =
  '[role="dialog"], [role="alertdialog"], [role="menu"], [role="listbox"], [data-radix-popper-content-wrapper], [data-pad-layer], .vm-launch';
const TEXT_TYPES = new Set(["text", "search", "email", "url", "tel", "password", "number", ""]);
const TEST_PATH = "/controle";
/** Janela que quer ouvir os botões crus (mapear botões): aqui o ○ é resposta, não "voltar". */
const LISTENS = "[data-pad-listen]";

const REPEAT_DELAY = 360;
const REPEAT_EVERY = 115;
const REPEAT_FAST = 70;
const HOLD_TO_LEAVE = 700;
const RING_MS = 150;

type Box = { left: number; top: number; right: number; bottom: number };
const boxOf = (el: Element): Box => {
  const rect = el.getBoundingClientRect();
  // Caixinha escondida (sr-only) dentro de um rótulo: vale o rótulo.
  if (rect.width <= 2 && el instanceof HTMLInputElement) {
    const label = el.closest("label") ?? el.labels?.[0];
    if (label) return label.getBoundingClientRect();
  }
  return rect;
};
const midX = (box: Box) => (box.left + box.right) / 2;
const midY = (box: Box) => (box.top + box.bottom) / 2;
const gap = (aFrom: number, aTo: number, bFrom: number, bTo: number) =>
  Math.max(0, bFrom - aTo, aFrom - bTo);
const overlap = (aFrom: number, aTo: number, bFrom: number, bTo: number) =>
  Math.max(0, Math.min(aTo, bTo) - Math.max(aFrom, bFrom));

/** Quanto custa ir de `from` até `to` nessa direção; null se não fica pra lá. */
export function padScore(
  from: Box,
  to: Box,
  direction: PadDirection,
  anchorX: number,
): number | null {
  const sameRow =
    overlap(from.top, from.bottom, to.top, to.bottom) >
    0.5 * Math.min(from.bottom - from.top, to.bottom - to.top);
  const sameColumn =
    overlap(from.left, from.right, to.left, to.right) >
    0.5 * Math.min(from.right - from.left, to.right - to.left);
  if (direction === "left" || direction === "right") {
    const ahead =
      direction === "right"
        ? midX(to) > midX(from) + 1 && to.left > from.left + 1
        : midX(to) < midX(from) - 1 && to.right < from.right - 1;
    if (!ahead || (sameColumn && !sameRow)) return null;
    const across = gap(from.top, from.bottom, to.top, to.bottom);
    // Longe demais da linha não é "do lado".
    if (across > 48) return null;
    const along = gap(from.left, from.right, to.left, to.right);
    return along + across * 4 + Math.abs(midY(to) - midY(from)) * 0.25;
  }
  const ahead =
    direction === "down"
      ? midY(to) > midY(from) + 1 && to.top > from.top + 1
      : midY(to) < midY(from) - 1 && to.bottom < from.bottom - 1;
  if (!ahead || (sameRow && !sameColumn)) return null;
  const along = gap(from.top, from.bottom, to.top, to.bottom);
  const across = gap(anchorX, anchorX, to.left, to.right);
  return along + across * 0.9 + Math.abs(midX(to) - anchorX) * 0.02;
}

function isShown(el: Element): boolean {
  if (!el.checkVisibility) return true;
  if (!el.checkVisibility({ checkVisibilityCSS: true })) return false;
  if (el instanceof HTMLInputElement || el.checkVisibility({ checkOpacity: true })) return true;
  // Transparente só porque está entrando na tela agora: já conta.
  for (let node: Element | null = el; node; node = node.parentElement) {
    if (node.getAnimations().length > 0) return true;
  }
  return false;
}

function isUsable(el: HTMLElement): boolean {
  if (el.matches(':disabled, [aria-disabled="true"], input[type="hidden"], input[type="file"]')) {
    return false;
  }
  if (el.tabIndex < 0 && !el.matches('[role^="menuitem"], [role="option"]')) return false;
  if (el.closest('[inert], [aria-hidden="true"], [data-sonner-toaster]')) return false;
  // Caixa com rolagem ou aba: o que interessa está dentro dela.
  if (!el.matches(NATIVE) && el.querySelector(FOCUSABLE)) return false;
  return isShown(el) && getComputedStyle(el).pointerEvents !== "none";
}

function candidatesIn(root: ParentNode): { el: HTMLElement; box: Box }[] {
  const list: { el: HTMLElement; box: Box }[] = [];
  for (const el of root.querySelectorAll<HTMLElement>(FOCUSABLE)) {
    const box = boxOf(el);
    if (box.right - box.left > 2 && box.bottom - box.top > 2) list.push({ el, box });
  }
  return list;
}

function topLayer(): HTMLElement | null {
  const layers = [...document.querySelectorAll<HTMLElement>(LAYERS)].filter((el) => {
    // O invólucro do Radix não diz se fechou; quem diz é o que está dentro.
    const inner = el.hasAttribute("data-radix-popper-content-wrapper")
      ? (el.firstElementChild as HTMLElement | null)
      : el;
    if (inner?.dataset["state"] === "closed" || !isShown(el)) return false;
    if (!el.matches('[role="menu"], [role="listbox"]')) return el.getClientRects().length > 0;
    // Lista parada no meio da página não é janela aberta.
    return (
      el.closest("[data-radix-popper-content-wrapper]") !== null ||
      /fixed|absolute/.test(getComputedStyle(el).position)
    );
  });
  return layers[layers.length - 1] ?? null;
}

const sidebar = () =>
  document.querySelector('nav[aria-label="Navegação principal"]')?.closest<HTMLElement>("aside") ??
  null;
const mainArea = () => document.getElementById("conteudo") ?? document.querySelector("main");
const activeElement = () => {
  const el = document.activeElement;
  return el instanceof HTMLElement && el !== document.body ? el : null;
};

function scrollParent(el: Element | null, axis: "x" | "y"): HTMLElement | null {
  for (let node = el?.parentElement; node; node = node.parentElement) {
    const style = getComputedStyle(node);
    const mode = axis === "y" ? style.overflowY : style.overflowX;
    const room =
      axis === "y" ? node.scrollHeight - node.clientHeight : node.scrollWidth - node.clientWidth;
    if (room > 4 && (mode === "auto" || mode === "scroll")) return node;
  }
  return null;
}

/** Traz pra tela com folga, sem encostar na borda. */
function reveal(el: HTMLElement) {
  const y = scrollParent(el, "y");
  if (y) {
    const box = boxOf(el);
    const view = y.getBoundingClientRect();
    const room = Math.min(130, y.clientHeight * 0.2);
    const top = box.top - view.top + y.scrollTop;
    const height = box.bottom - box.top;
    let target = y.scrollTop;
    if (height > y.clientHeight - room * 2) target = top - room;
    else if (top < y.scrollTop + room) target = top - room;
    else if (top + height > y.scrollTop + y.clientHeight - room) {
      target = top + height - y.clientHeight + room;
    }
    // Perto do começo: mostra o título da página também.
    if (top < y.clientHeight * 0.45 || el.closest("[data-pad-top]")) target = 0;
    if (Math.abs(target - y.scrollTop) > 2) y.scrollTo({ top: target, behavior: "smooth" });
  }
  const x = scrollParent(el, "x");
  if (x) {
    const box = boxOf(el);
    const view = x.getBoundingClientRect();
    const room = Math.min(90, x.clientWidth * 0.12);
    if (box.left < view.left + room || box.right > view.right - room) {
      const left = box.left - view.left + x.scrollLeft;
      x.scrollTo({ left: left - (x.clientWidth - (box.right - box.left)) / 2, behavior: "smooth" });
    }
  }
}

/** Escreve no campo como se a pessoa tivesse digitado (o React percebe). */
export function setFieldValue(
  field: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement,
  value: string,
) {
  const proto = Object.getPrototypeOf(field) as object;
  Object.getOwnPropertyDescriptor(proto, "value")?.set?.call(field, value);
  field.dispatchEvent(new Event("input", { bubbles: true }));
  field.dispatchEvent(new Event("change", { bubbles: true }));
}

/** Tecla de mentira: quem já entende teclado entende o controle. */
function pressKey(key: string): boolean {
  const target = activeElement() ?? document.body;
  const event = new KeyboardEvent("keydown", { key, code: key, bubbles: true, cancelable: true });
  target.dispatchEvent(event);
  const moved = (activeElement() ?? document.body) !== target;
  return event.defaultPrevented || moved;
}

/** Fechar e Voltar são o último lugar pra começar. */
const isExit = (el: Element) =>
  /^(fechar|voltar|close)/i.test(el.getAttribute("aria-label") ?? el.textContent ?? "");

const isTextField = (el: Element): el is HTMLInputElement | HTMLTextAreaElement =>
  el instanceof HTMLTextAreaElement ||
  (el instanceof HTMLInputElement && TEXT_TYPES.has(el.type) && !el.readOnly);

export type PadNavigationHandle = {
  stop: () => void;
  /** A tela trocou e o conteúdo novo já está no lugar. `on` diz onde começar. */
  arrive: (on?: HTMLElement | null) => void;
  /** Fecha teclado/lista e segue pra baixo (busca pronta: vai pro resultado). */
  step: (direction: PadDirection) => void;
};

export function startPadNavigation(ring: HTMLElement, hooks: PadHooks): PadNavigationHandle {
  let active = false;
  let testing = false;
  let kind: PadKind = "xbox";
  let frame = 0;
  let previous = performance.now();
  let direction: PadDirection | null = null;
  let repeatAt = 0;
  let repeats = 0;
  let anchorX: number | null = null;
  let backHeldAt = 0;
  let lastBox: Box | null = null;
  let lastInMain: HTMLElement | null = null;
  let path = location.pathname;
  let layer: HTMLElement | null = null;
  /** Tela ou janela nova: até quando procurar o melhor primeiro foco. */
  let settleUntil = 0;
  let lostAt = 0;
  const held = new Map<number, Set<PadAction>>();
  const fresh = new Set<number>();

  let ringOn: HTMLElement | null = null;
  let ringFrom: Box | null = null;
  let ringAt = 0;

  const scope = (): ParentNode => layer ?? document;
  const inSidebar = (el: Element | null) => Boolean(el && sidebar()?.contains(el));

  function setActive(next: boolean) {
    if (active === next) return;
    active = next;
    document.documentElement.toggleAttribute("data-pad", next);
    if (!next) {
      ring.removeAttribute("data-on");
      ringOn = null;
      ringFrom = null;
    } else {
      layer = topLayer();
      path = location.pathname;
    }
    hooks.onMode(next, kind);
  }

  function setTesting(next: boolean) {
    if (testing === next) return;
    testing = next;
    // O ○ que trouxe pra cá (voltar do menu) não conta como segurar
    // pra sair: só vale depois de soltar e apertar de novo.
    if (next) backHeldAt = Infinity;
    hooks.onTesting(next);
  }

  function focus(el: HTMLElement, keepAnchor = false) {
    el.focus({ preventScroll: true });
    if (!keepAnchor) anchorX = null;
    if (!layer && !inSidebar(el)) lastInMain = el;
    reveal(el);
  }

  /** Melhor lugar pra começar: o marcado, senão o primeiro botão de verdade. */
  function firstIn(root: ParentNode, markedOnly = false): HTMLElement | null {
    const marked = [...root.querySelectorAll<HTMLElement>("[data-pad-first]")].find(isUsable);
    if (marked || markedOnly) return marked ?? null;
    const view = { width: window.innerWidth, height: window.innerHeight };
    const rank = ({ el, box }: { el: HTMLElement; box: Box }) =>
      box.top +
      box.left * 0.25 +
      (isTextField(el) ? 4000 : 0) +
      (isExit(el) ? 6000 : 0) +
      // Bolinha de carrossel, link miúdo e filtro não são o começo da tela.
      (box.bottom - box.top < 24 ? 3000 : box.bottom - box.top < 64 ? 240 : 0) +
      (box.bottom < 0 || box.top > view.height || box.right < 0 || box.left > view.width
        ? 20000
        : 0);
    return (
      candidatesIn(root)
        .sort((a, b) => rank(a) - rank(b))
        .find(({ el }) => isUsable(el))?.el ?? null
    );
  }

  function focusMain() {
    const main = mainArea();
    if (!main) return;
    if (path === TEST_PATH) {
      activeElement()?.blur();
      return;
    }
    const target =
      lastInMain && main.contains(lastInMain) && isUsable(lastInMain) ? lastInMain : firstIn(main);
    if (target) focus(target);
  }

  function focusSidebar() {
    const bar = sidebar();
    if (!bar || !isShown(bar)) return false;
    const target =
      bar.querySelector<HTMLElement>('nav a[aria-current="page"], a[aria-current="page"]') ??
      firstIn(bar);
    if (!target) return false;
    focus(target);
    return true;
  }

  function nearest(from: Box, list: { el: HTMLElement; box: Box }[]) {
    const far = (box: Box) => Math.hypot(midX(box) - midX(from), midY(box) - midY(from));
    return [...list].sort((a, b) => far(a.box) - far(b.box)).find(({ el }) => isUsable(el))?.el;
  }

  function move(next: PadDirection): boolean {
    settleUntil = 0;
    const current = activeElement();
    const usable = current && (!layer || layer.contains(current)) && current !== layer;

    if (current instanceof HTMLInputElement && current.type === "range") {
      if (next === "left" || next === "right") {
        const min = Number(current.min || 0);
        const max = Number(current.max || 100);
        const step = Math.max(Number(current.step) || 1, (max - min) / 20);
        const value = Number(current.value) + (next === "right" ? step : -step);
        setFieldValue(current, String(Math.min(max, Math.max(min, value))));
        return true;
      }
    }
    // Menu, abas, vitrine: quem já anda com as setas anda sozinho.
    const key = `Arrow${next[0]!.toUpperCase()}${next.slice(1)}`;
    if (!(current && isTextField(current)) && pressKey(key)) {
      const now = activeElement();
      if (now && now !== current) reveal(now);
      return true;
    }
    if (!usable) {
      const target = lastBox && !layer ? nearest(lastBox, candidatesIn(scope())) : null;
      if (target) focus(target);
      else if (layer) {
        const first = firstIn(layer);
        if (first) focus(first);
      } else focusMain();
      return true;
    }

    const from = boxOf(current);
    const bar = sidebar();
    const here = !layer && inSidebar(current);
    const all = candidatesIn(scope()).filter(
      ({ el }) => el !== current && (layer || Boolean(bar?.contains(el)) === here),
    );
    // Rolou com o analógico e o foco ficou pra trás: volta pro que se vê.
    const viewport: Box = { left: 0, top: 0, right: window.innerWidth, bottom: window.innerHeight };
    if (overlap(from.top, from.bottom, 0, viewport.bottom) < (from.bottom - from.top) * 0.4) {
      const seen = all.filter(
        ({ box }) => box.top >= 0 && box.bottom <= viewport.bottom && box.left >= 0,
      );
      const edge = { ...viewport, top: next === "up" ? viewport.bottom : 0 };
      edge.bottom = edge.top;
      const target = nearest(edge, seen);
      if (target) {
        focus(target);
        return true;
      }
    }
    const vertical = next === "up" || next === "down";
    if (!vertical) anchorX = null;
    const anchor = anchorX ?? (from.right - from.left > 420 ? from.left + 60 : midX(from));
    const best = all
      .map((item) => ({ ...item, score: padScore(from, item.box, next, anchor) }))
      .filter((item): item is typeof item & { score: number } => item.score !== null)
      .sort((a, b) => a.score - b.score)
      .find(({ el }) => isUsable(el));
    const page = scrollParent(current, "y") ?? (layer ? null : mainArea());

    if (vertical) {
      const ahead = best
        ? next === "down"
          ? best.box.top - from.bottom
          : from.top - best.box.bottom
        : Infinity;
      // Texto comprido no caminho: rola pra ler antes de pular.
      if (page && ahead > page.clientHeight * 0.75) {
        const before = page.scrollTop;
        const room = page.scrollHeight - page.clientHeight;
        const target = Math.min(
          room,
          Math.max(0, before + page.clientHeight * (next === "down" ? 0.6 : -0.6)),
        );
        if (Math.abs(target - before) > 4) {
          page.scrollTo({ top: target, behavior: "smooth" });
          return true;
        }
      }
      if (best) {
        anchorX = anchor;
        focus(best.el, true);
        return true;
      }
      return false;
    }
    if (best) {
      focus(best.el);
      return true;
    }
    if (!layer && next === "left" && !here) return focusSidebar();
    if (!layer && next === "right" && here) {
      focusMain();
      return true;
    }
    return false;
  }

  function select() {
    const el = activeElement();
    if (!el || el === layer) {
      settle();
      return;
    }
    ring.animate?.([{ scale: 1 }, { scale: 0.96 }, { scale: 1 }], { duration: 160 });
    hooks.play("select");
    if (isTextField(el)) hooks.type(el);
    else if (el instanceof HTMLSelectElement) hooks.choose(el);
    else if (el.matches('[role="combobox"], [aria-haspopup="menu"], [aria-haspopup="listbox"]')) {
      // Estes abrem com Enter, não com clique.
      if (!pressKey("Enter")) el.click();
    } else el.click();
  }

  function back() {
    hooks.play("back");
    if (layer) {
      pressKey("Escape");
      return;
    }
    if (inSidebar(activeElement())) focusMain();
    else focusSidebar();
  }

  function changeTab(step: 1 | -1) {
    const bar = sidebar();
    if (layer || !bar) return;
    const links = [...bar.querySelectorAll<HTMLAnchorElement>("a[href]")].filter(
      (link, i, all) =>
        link.pathname !== "/big-picture" &&
        all.findIndex((other) => other.pathname === link.pathname) === i,
    );
    const at = links.findIndex((link) => link.pathname === location.pathname);
    // Tela fora do menu (Perfil, Configurações): R1 vai pra primeira
    // aba, L1 pra última — sem isto o L1 pulava a última.
    const next =
      at < 0
        ? links[step > 0 ? 0 : links.length - 1]
        : links[(at + step + links.length) % links.length];
    if (!next) return;
    hooks.play("section");
    next.click();
  }

  function act(action: PadAction) {
    if (hooks.overlay(action)) return;
    settleUntil = 0;
    if (action === "select") select();
    else if (action === "back") back();
    else if (action === "prevSection") changeTab(-1);
    else if (action === "nextSection") changeTab(1);
    else if (action === "search") {
      const field = [
        ...scope().querySelectorAll<HTMLInputElement>(
          'input[type="search"], input[id*="search" i], input[placeholder^="Buscar" i]',
        ),
      ].find(isUsable);
      hooks.play("select");
      if (field) {
        focus(field);
        hooks.type(field);
      } else if (!layer) hooks.search();
    } else if (action === "menu" && !layer) hooks.bigPicture();
  }

  /** Procura o primeiro foco por um tempo: o conteúdo pode chegar depois. */
  function settle() {
    settleUntil = performance.now() + 1500;
    const current = activeElement();
    // Janela que já abriu com o campo pronto pra escrever: fica nele.
    if (layer && current && layer.contains(current) && isTextField(current)) return;
    const target = layer ? firstIn(layer) : null;
    if (target) focus(target);
    else if (!layer) focusMain();
  }

  function watchScreen(now: number) {
    const top = topLayer();
    if (top !== layer) {
      const opened = Boolean(top && (!layer || !top.contains(layer)));
      const closed = !top || Boolean(layer && !layer.isConnected);
      layer = top;
      anchorX = null;
      // Fechou: quem abriu recebe o foco de volta sozinho.
      if (opened && !closed) settle();
      else if (opened && top && !top.contains(activeElement())) settle();
    }
    if (now < settleUntil) {
      const root = layer ?? mainArea();
      const marked = root ? firstIn(root, true) : null;
      if (marked && marked !== activeElement()) focus(marked);
      if (marked) settleUntil = 0;
      else if (!layer && !activeElement()) focusMain();
      else if (layer) {
        // A janela põe o foco no X sozinha, um instante depois de abrir.
        const current = activeElement();
        const better = current && isExit(current) ? firstIn(layer) : null;
        if (better && better !== current) focus(better);
      }
    }
    setTesting(
      active &&
        (layer ? layer.matches(LISTENS) : path === TEST_PATH && !inSidebar(activeElement())),
    );
    // O que estava em foco sumiu da tela (lista filtrou, item saiu).
    if (activeElement() || testing) lostAt = 0;
    else if (!lostAt) lostAt = now;
    else if (now - lostAt > 90) {
      lostAt = 0;
      const target = lastBox
        ? nearest(lastBox, candidatesIn(layer ?? mainArea() ?? document))
        : null;
      if (target) focus(target);
    }
  }

  function drawRing(now: number) {
    const cursor = document.querySelector<HTMLElement>("[data-pad-cursor]");
    const el = cursor ?? activeElement();
    const target = el && el !== layer && el.id !== "conteudo" && !testing ? el : null;
    if (!target) {
      ring.removeAttribute("data-on");
      ringOn = null;
      return;
    }
    const box = boxOf(target);
    if (!cursor) lastBox = box;
    if (target !== ringOn) {
      ringFrom = ringOn ? currentRing : null;
      ringOn = target;
      ringAt = now;
      // Link em volta de um avatar redondo: o anel segue o de dentro.
      let radius = 0;
      for (let node: Element | null = target; node && !radius; node = node.firstElementChild) {
        if (Math.abs(node.getBoundingClientRect().width - (box.right - box.left)) > 6) break;
        radius = parseFloat(getComputedStyle(node).borderTopLeftRadius) || 0;
      }
      radius ||= 8;
      ring.style.borderRadius = `${Math.min(radius, (box.bottom - box.top) / 2) + 4}px`;
    }
    const t = Math.min(1, (now - ringAt) / RING_MS);
    const ease = 1 - (1 - t) ** 3;
    const from = ringFrom ?? box;
    const mix = (a: number, b: number) => a + (b - a) * ease;
    currentRing = {
      left: mix(from.left, box.left),
      top: mix(from.top, box.top),
      right: mix(from.right, box.right),
      bottom: mix(from.bottom, box.bottom),
    };
    ring.style.transform = `translate3d(${currentRing.left - 4}px, ${currentRing.top - 4}px, 0)`;
    ring.style.width = `${currentRing.right - currentRing.left + 8}px`;
    ring.style.height = `${currentRing.bottom - currentRing.top + 8}px`;
    ring.setAttribute("data-on", "");
  }
  let currentRing: Box = { left: 0, top: 0, right: 0, bottom: 0 };

  function readPads(now: number, elapsed: number) {
    let nextDirection: PadDirection | null = null;
    let scroll = 0;
    let backDown = false;
    const seen = new Set<number>();
    for (const pad of navigator.getGamepads?.() ?? []) {
      if (!pad?.connected) continue;
      seen.add(pad.index);
      // Analógico direito rola a página: fica fora da direção.
      const state = bpPadState({
        id: pad.id,
        mapping: pad.mapping,
        buttons: pad.buttons,
        axes: pad.axes.map((value, i) => (i === 2 || i === 3 || i === 5 ? 0 : value)),
      });
      const actions = state.actions as Set<PadAction>;
      const before = held.get(pad.index);
      // Botão já apertado ao chegar (saiu do Big Picture, voltou do jogo)
      // só conta depois de soltar tudo.
      if (!before || fresh.has(pad.index)) {
        held.set(pad.index, actions);
        if (actions.size === 0 && !state.direction) fresh.delete(pad.index);
        else fresh.add(pad.index);
        continue;
      }
      const pressed = [...actions].filter((action) => !before.has(action));
      held.set(pad.index, actions);
      const stick = pad.mapping !== "standard" && getPadKind(pad.id) === "playstation" ? 5 : 3;
      const y = pad.axes[stick] ?? 0;
      if (Math.abs(y) > 0.2) scroll = y;
      if (state.direction || pressed.length > 0 || scroll) {
        kind = getPadKind(pad.id);
      }
      nextDirection ??= state.direction;
      backDown ||= actions.has("back");
      for (const action of pressed) {
        if (!active) {
          // O primeiro botão só acende o foco: nada abre sem querer.
          setActive(true);
          if (!activeElement() && location.pathname !== TEST_PATH) focusMain();
          continue;
        }
        if (!testing) act(action);
      }
    }
    for (const index of held.keys()) if (!seen.has(index)) held.delete(index);

    if (testing) {
      if (!backDown) backHeldAt = 0;
      else if (!backHeldAt) backHeldAt = now;
      else if (now - backHeldAt > HOLD_TO_LEAVE) {
        backHeldAt = Infinity;
        hooks.play("back");
        if (layer) pressKey("Escape");
        else focusSidebar();
      }
    }

    const go = (next: PadDirection) => {
      if (!active) {
        // O primeiro toque só acende o anel, mesmo se já havia foco
        // (clique do mouse deixou um botão focado): andar é do segundo.
        setActive(true);
        if (location.pathname !== TEST_PATH && !activeElement()) focusMain();
        return;
      }
      if (testing) return;
      if (hooks.overlay(next) || move(next)) hooks.play("move");
    };
    if (nextDirection && nextDirection !== direction) {
      repeats = 0;
      repeatAt = now + REPEAT_DELAY;
      go(nextDirection);
    } else if (nextDirection && now >= repeatAt) {
      repeats += 1;
      repeatAt = now + (repeats > 8 ? REPEAT_FAST : REPEAT_EVERY);
      go(nextDirection);
    }
    direction = nextDirection;

    if (scroll && !testing) {
      setActive(true);
      const page =
        scrollParent(activeElement(), "y") ??
        (layer
          ? [...layer.querySelectorAll<HTMLElement>("*")].find(
              (el) =>
                el.scrollHeight > el.clientHeight + 4 &&
                /auto|scroll/.test(getComputedStyle(el).overflowY),
            )
          : mainArea());
      page?.scrollBy({ top: Math.sign(scroll) * scroll ** 2 * 1.9 * elapsed, behavior: "instant" });
    }
  }

  const loop = (now: number) => {
    frame = requestAnimationFrame(loop);
    const elapsed = Math.min(50, now - previous);
    previous = now;
    // Jogo aberto na frente usa o mesmo controle: aqui fica parado.
    if (!document.hasFocus()) {
      for (const index of held.keys()) fresh.add(index);
      direction = null;
      return;
    }
    readPads(now, elapsed);
    if (!active) return;
    watchScreen(now);
    drawRing(now);
  };
  frame = requestAnimationFrame(loop);

  // Pegou no mouse ou no teclado: o app volta a ser de mouse.
  let point: { x: number; y: number } | null = null;
  const onMouse = (event: PointerEvent) => {
    if (!event.isTrusted) return;
    const far = point ? Math.hypot(event.screenX - point.x, event.screenY - point.y) : 0;
    if (!point || !active) point = { x: event.screenX, y: event.screenY };
    if (far > 6 || event.type === "pointerdown") setActive(false);
  };
  const onKey = (event: KeyboardEvent) => {
    if (event.isTrusted) setActive(false);
  };
  window.addEventListener("pointermove", onMouse, { passive: true });
  window.addEventListener("pointerdown", onMouse, { passive: true, capture: true });
  window.addEventListener("keydown", onKey, true);
  return {
    stop: () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onMouse);
      window.removeEventListener("pointerdown", onMouse, true);
      window.removeEventListener("keydown", onKey, true);
      document.documentElement.removeAttribute("data-pad");
    },
    arrive: (on) => {
      path = location.pathname;
      lastInMain = null;
      lastBox = null;
      anchorX = null;
      if (!active) return;
      if (on) focus(on);
      else if (path === TEST_PATH) activeElement()?.blur();
      else settle();
    },
    step: (next) => {
      if (active) move(next);
    },
  };
}
