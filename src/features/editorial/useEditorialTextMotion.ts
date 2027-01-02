import { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { createCinematicState, type CinematicState } from "./cinematic";

export type GlyphTarget = {
  element: HTMLElement;
  points: Float32Array;
  groups: Float32Array;
  top: number;
  left: number;
  width: number;
  height: number;
  phase: number;
  alpha: number;
  intensity: number;
};
export type TextMotionStore = {
  targets: GlyphTarget[];
  pointer: { x: number; y: number; active: number };
  revision: number;
  ready: boolean;
  cinematic: CinematicState;
  scrollY?: number;
  bookBounds?: [number, number, number, number];
  readingShields?: [number, number, number, number][];
};
export const smooth = (v: number) => {
  const x = Math.max(0, Math.min(1, v));
  return x * x * (3 - 2 * x);
};
export function textPhase(top: number, bottom: number, height: number) {
  const entrance = smooth((height * 0.94 - top) / (height * 0.44));
  // Exit while the actual letters are still in the upper composition.
  const exit = smooth(
    (height * 0.2 - top) /
      (height * 0.22 + Math.min(bottom - top, height * 0.3) * 0.1),
  );
  return { entrance, exit, dispersion: 1 - entrance + exit };
}
function textPhaseInto(
  top: number,
  bottom: number,
  height: number,
  result: { entrance: number; exit: number; dispersion: number },
) {
  result.entrance = smooth((height * 0.94 - top) / (height * 0.44));
  result.exit = smooth(
    (height * 0.2 - top) /
      (height * 0.22 + Math.min(bottom - top, height * 0.3) * 0.1),
  );
  result.dispersion = 1 - result.entrance + result.exit;
  return result;
}
export const staggerProgress = (
  progress: number,
  group: number,
  stagger = 0.28,
) => smooth((progress - group * stagger) / (1 - stagger));
// Sample the browser's actual glyph positions, including inline italics and line breaks.
export function sampleGlyphs(
  element: HTMLElement,
  budget: number,
): Float32Array {
  const box = element.getBoundingClientRect();
  if (!box.width || !box.height) return new Float32Array();
  const scale = Math.min(1, 1200 / box.width);
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(box.width * scale);
  canvas.height = Math.ceil(box.height * scale);
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return new Float32Array();
  ctx.scale(scale, scale);
  ctx.fillStyle = "white";
  ctx.textBaseline = "alphabetic";
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  let node: Node | null;
  while ((node = walker.nextNode())) {
    if (node.parentElement?.closest(".ed-semantic-text")) continue;
    const style = getComputedStyle(node.parentElement!);
    ctx.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    const range = document.createRange();
    for (let i = 0; i < (node.textContent?.length ?? 0); i++) {
      range.setStart(node, i);
      range.setEnd(node, i + 1);
      const rect = range.getBoundingClientRect();
      const metrics = ctx.measureText(node.textContent![i]);
      const ascent =
        metrics.fontBoundingBoxAscent || parseFloat(style.fontSize) * 0.8;
      const descent =
        metrics.fontBoundingBoxDescent || parseFloat(style.fontSize) * 0.2;
      ctx.fillText(
        node.textContent![i],
        rect.left - box.left,
        rect.top - box.top + (rect.height - ascent - descent) / 2 + ascent,
      );
    }
  }
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  const candidates: number[] = [];
  for (let y = 1; y < canvas.height; y += 2)
    for (let x = 1; x < canvas.width; x += 2) {
      if (pixels[(y * canvas.width + x) * 4 + 3] > 160)
        candidates.push(x / scale, y / scale);
    }
  const count = Math.min(budget, candidates.length / 2);
  const result = new Float32Array(count * 2);
  for (let i = 0; i < count; i++) {
    const index = Math.floor((i * candidates.length) / 2 / count) * 2;
    result[i * 2] = candidates[index];
    result[i * 2 + 1] = candidates[index + 1];
  }
  return result;
}
export function glyphGroups(element: HTMLElement, points: Float32Array) {
  const box = element.getBoundingClientRect();
  const characters = element.matches(".ed-title span,.ed-human-type");
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  const rects: {
    left: number;
    right: number;
    top: number;
    bottom: number;
    group: number;
  }[] = [];
  let node: Node | null;
  let group = 0;
  while ((node = walker.nextNode())) {
    if (node.parentElement?.closest(".ed-semantic-text")) continue;
    const expression = characters ? /[^\s]/gu : /\S+/gu;
    for (const match of (node.textContent ?? "").matchAll(expression)) {
      const range = document.createRange();
      range.setStart(node, match.index!);
      range.setEnd(node, match.index! + match[0].length);
      for (const r of range.getClientRects())
        rects.push({
          left: r.left - box.left,
          right: r.right - box.left,
          top: r.top - box.top,
          bottom: r.bottom - box.top,
          group,
        });
      group++;
    }
  }
  const result = new Float32Array(points.length / 2);
  for (let i = 0; i < result.length; i++) {
    const x = points[i * 2],
      y = points[i * 2 + 1];
    let best = Infinity,
      index = 0;
    for (const r of rects) {
      const dx = Math.max(r.left - x, 0, x - r.right),
        dy = Math.max(r.top - y, 0, y - r.bottom),
        distance = dx * dx + dy * dy;
      if (distance < best) {
        best = distance;
        index = r.group;
      }
    }
    result[i] = index / Math.max(1, group - 1);
  }
  element.dataset.glyphGrouping = characters ? "characters" : "words";
  return result;
}
export function useEditorialTextMotion(reduced: boolean, enabled: boolean) {
  const store = useRef<TextMotionStore>({
    targets: [],
    pointer: { x: -1000, y: -1000, active: 0 },
    revision: 0,
    ready: false,
    cinematic: createCinematicState(),
  });
  useLayoutEffect(() => {
    if (!enabled) return;
    const current = store.current;
    const root = document.querySelector<HTMLElement>(".editorial-document");
    if (!root) return;
    const preview = root.closest<HTMLElement>(".editorial-preview")!;
    const headings = [
      ...root.querySelectorAll<HTMLElement>(
        "h1 > span,h2:not(.ed-author-name),.ed-author-name > span,.ed-territories > span,.ed-act-heading,.ed-this-is-mine,.ed-large-quote,.ed-closing",
      ),
    ];
    const bodies = [
      ...root.querySelectorAll<HTMLElement>(
        "p:not(.ed-act-heading):not(.ed-this-is-mine):not(.ed-large-quote):not(.ed-closing),.ed-text-button,.ed-scroll,h3",
      ),
      ...document.querySelectorAll<HTMLElement>(
        ".ed-footer > span,.ed-footer > a,.ed-inspection-controls button",
      ),
    ];
    for (const list of [headings, bodies])
      for (let i = list.length - 1; i >= 0; i--)
        if (list[i].closest(".ed-route")) list.splice(i, 1);
    const original = new Map<HTMLElement, string>();
    [...headings, ...bodies].forEach(
      (e) => e.tagName !== "BUTTON" && original.set(e, e.innerHTML),
    );
    root.querySelectorAll<HTMLElement>("h1,h2").forEach((e) => {
      e.dataset.glitterHeading = "true";
    });
    let active = true,
      measured = false,
      introStart = -1,
      introElapsed = 0,
      introTick = 0,
      burstStart = -Infinity,
      wasHover = 0;
    let cachedAuthorTop = 0,
      cachedAuthorBottom = 0,
      cachedHumanTop = 0;
    const mounted = performance.now();
    const params = new URLSearchParams(location.search);
    const frozenArrival =
      import.meta.env.DEV &&
      params.get("calibrate") === "1" &&
      params.has("arrival")
        ? Math.max(0, Math.min(1, Number(params.get("arrival"))))
        : null;
    preview.dataset.arrivalState = reduced ? "static" : "waiting";
    preview.style.setProperty("--arrival-nav", reduced ? "1" : "0.18");
    preview.style.setProperty("--stage-light", reduced ? "1" : "0");
    if (!reduced)
      [...headings, ...bodies].forEach((e) => {
        e.style.opacity = "0";
      });
    // Canvas fallback children exist in the DOM even when WebGL works, but
    // have no rendered box. Only a displayed fallback should reveal static text.
    const visibleFallback = () =>
      [...document.querySelectorAll<HTMLElement>(".ed-static-artwork")].some(
        (e) => {
          return !e.closest("canvas") && getComputedStyle(e).display !== "none";
        },
      );
    const tokens = new Map<
      HTMLElement,
      { ink: HTMLElement; group: number }[]
    >();
    // Measured advances retain approved line breaks, spacing and inline italics.
    // <i> wrappers avoid existing layout selectors that intentionally address spans.
    const prepareTokens = (element: HTMLElement, characters: boolean) => {
      const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT),
        nodes: Node[] = [];
      let node: Node | null;
      while ((node = walker.nextNode())) nodes.push(node);
      const all: { ink: HTMLElement; group: number }[] = [];
      let group = 0;
      for (const text of nodes) {
        const fragment = document.createDocumentFragment();
        let offset = 0;
        for (const part of (text.textContent ?? "").match(/\s+|\S+/gu) ?? []) {
          if (/^\s+$/u.test(part)) {
            fragment.append(document.createTextNode(part));
            offset += part.length;
            continue;
          }
          const word = document.createElement("i");
          word.className = "ed-motion-word";
          // Script lettering must stay whole: splitting it breaks joins and clips swashes.
          const split =
            characters &&
            !element.closest(".ed-author-name,.ed-author-signature");
          const units = split ? [...part] : [part];
          for (const unit of units) {
            const range = document.createRange();
            range.setStart(text, offset);
            range.setEnd(text, offset + unit.length);
            const width = range.getBoundingClientRect().width;
            const mask = document.createElement("i"),
              ink = document.createElement("i");
            mask.className = "ed-char-mask";
            ink.className = "ed-char-ink";
            if (split && width) mask.style.width = `${width}px`;
            ink.textContent = unit;
            mask.append(ink);
            word.append(mask);
            all.push({ ink, group: group++ });
            offset += unit.length;
          }
          fragment.append(word);
        }
        text.parentNode?.replaceChild(fragment, text);
      }
      all.forEach((t) => {
        t.group /= Math.max(1, group - 1);
      });
      tokens.set(element, all);
      element.classList.add("ed-motion-display");
    };
    const prepareLines = (element: HTMLElement) => {
      const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
      const lines: {
        top: number;
        start: Node;
        offset: number;
        end: Node;
        endOffset: number;
      }[] = [];
      let node: Node | null;
      while ((node = walker.nextNode())) {
        for (let i = 0; i < (node.textContent?.length ?? 0); i++) {
          const range = document.createRange();
          range.setStart(node, i);
          range.setEnd(node, i + 1);
          const r = range.getBoundingClientRect();
          if (!r.height) continue;
          const line = lines.find((l) => Math.abs(l.top - r.top) < 4);
          if (line) {
            line.end = node;
            line.endOffset = i + 1;
          } else
            lines.push({
              top: r.top,
              start: node,
              offset: i,
              end: node,
              endOffset: i + 1,
            });
        }
      }
      if (!lines.length) return;
      const visual = document.createElement("span");
      visual.className = "ed-lines";
      visual.setAttribute("aria-hidden", "true");
      lines.forEach((line, i) => {
        const range = document.createRange();
        range.setStart(line.start, line.offset);
        range.setEnd(line.end, line.endOffset);
        const mask = document.createElement("span"),
          ink = document.createElement("span");
        mask.className = "ed-line-mask";
        ink.className = "ed-line-ink";
        ink.style.setProperty("--line", String(i));
        ink.append(range.cloneContents());
        mask.append(ink);
        visual.append(mask);
      });
      const semantic = document.createElement("span");
      semantic.className = "ed-semantic-text";
      semantic.innerHTML = original.get(element)!;
      element.replaceChildren(semantic, visual);
    };
    const rectCache = new Map<HTMLElement, DOMRect>();
    const lineCache = new Map<HTMLElement, HTMLElement[]>();
    const noLines: HTMLElement[] = [];
    const shieldElements = [
      ...root.querySelectorAll<HTMLElement>(".ed-copy,.ed-preface-act"),
    ];
    const readingShields: [number, number, number, number][] = [];
    const phaseResult = { entrance: 0, exit: 0, dispersion: 0 };
    const controlTokens = new Map<
      HTMLElement,
      { ink: HTMLElement; group: number }[]
    >();
    const noTokens: { ink: HTMLElement; group: number }[] = [];
    let documentHeight = 0;
    let portraitElement: HTMLElement | null = null;
    let forceUpdate = true;
    let lastScroll = Number.NaN;
    let lastPointerX = Number.NaN;
    let lastPointerY = Number.NaN;
    let lastPointerActive = Number.NaN;
    let lastReady: boolean | undefined;
    let lastStaticText: boolean | undefined;
    let lastLoaderWaiting: boolean | undefined;
    let lastHeroTarget = Number.NaN;
    current.readingShields = readingShields;
    const update = () => {
      if (!active || !measured) return;
      const now = performance.now(),
        h = innerHeight,
        scroll = window.scrollY;
      const loaderWaiting =
        !!document.getElementById("mg-cinematic-loader") &&
        document.documentElement.dataset.cinematicLoaderLifted !== "true";
      const fallback =
        !current.ready && (visibleFallback() || now - mounted > 8000);
      const staticText =
        !loaderWaiting &&
        (reduced || fallback || !!document.querySelector(".ed-asset-error"));
      const pointer = current.pointer;
      const heroTarget = current.cinematic.heroTarget;
      const introCanStart =
        current.ready &&
        current.cinematic.preparedFrames >= 2 &&
        introStart < 0 &&
        document.documentElement.dataset.cinematicLoaderLifted === "true" &&
        document.querySelector('canvas[data-cover="ready"]');
      const changed =
        forceUpdate ||
        scroll !== lastScroll ||
        pointer.x !== lastPointerX ||
        pointer.y !== lastPointerY ||
        pointer.active !== lastPointerActive ||
        current.ready !== lastReady ||
        staticText !== lastStaticText ||
        loaderWaiting !== lastLoaderWaiting ||
        heroTarget !== lastHeroTarget;
      const introAnimating = introStart >= 0 && introElapsed < 4800;
      const burstAnimating = now - burstStart < 1100;
      if (!changed && !introCanStart && !introAnimating && !burstAnimating)
        return;
      forceUpdate = false;
      lastScroll = scroll;
      lastPointerX = pointer.x;
      lastPointerY = pointer.y;
      lastPointerActive = pointer.active;
      lastReady = current.ready;
      lastStaticText = staticText;
      lastLoaderWaiting = loaderWaiting;
      lastHeroTarget = heroTarget;
      current.scrollY = scroll;
      if (introCanStart) {
        introStart = now;
        introTick = now;
      }
      if (introStart >= 0) {
        introElapsed = Math.min(
          4800,
          introElapsed + Math.min(500, Math.max(0, now - introTick)),
        );
        introTick = now;
      }
      if ((staticText || scroll > 24) && frozenArrival === null) {
        introStart = now - 4800;
        introElapsed = 4800;
      }
      const arrival =
        frozenArrival !== null
          ? frozenArrival
          : staticText || scroll > 24
            ? 1
            : introStart < 0
              ? 0
              : Math.min(1, introElapsed / 4800);
      current.cinematic.arrival = arrival;
      preview.dataset.arrivalState = staticText
        ? "static"
        : introStart < 0 && frozenArrival === null
          ? "waiting"
          : arrival === 1
            ? "settled"
            : "arriving";
      preview.style.setProperty(
        "--arrival-nav",
        String(staticText ? 1 : 0.18 + 0.82 * smooth((arrival - 0.69) / 0.29)),
      );
      preview.style.setProperty(
        "--stage-light",
        String(staticText ? 1 : smooth(arrival / 0.22)),
      );
      if (current.cinematic.heroTarget > wasHover) burstStart = now;
      wasHover = current.cinematic.heroTarget;
      const burst = smooth((now - burstStart) / 1100);
      let shieldCount = 0;
      if (innerWidth < 700) {
        for (const element of shieldElements) {
          const r = rectCache.get(element);
          if (!r) continue;
          const top = r.top - scroll;
          const bottom = top + r.height;
          if (bottom > 0 && top < h) {
            const bounds =
              readingShields[shieldCount] ??
              (readingShields[shieldCount] = [0, 0, 0, 0]);
            bounds[0] = r.left;
            bounds[1] = top;
            bounds[2] = r.right;
            bounds[3] = bottom;
            shieldCount++;
          }
        }
      }
      readingShields.length = shieldCount;
      const heroDeparture = smooth((scroll / h - 0.3) / 0.54);
      preview.style.setProperty("--hero-departure", String(heroDeparture));
      preview.dataset.heroDeparted = String(heroDeparture > 0.995);
      const authorTop = cachedAuthorTop - scroll;
      const authorBottom = cachedAuthorBottom - scroll;
      const humanTop = cachedHumanTop - scroll;
      for (const target of current.targets) {
        const element = target.element,
          cached = rectCache.get(element);
        if (!cached) continue;
        const rTop = cached.top - scroll,
          rBottom = rTop + cached.height,
          rWidth = cached.width;
        const p = textPhaseInto(rTop, rBottom, h, phaseResult);
        let enter = p.entrance,
          exit = p.exit;
        if (element.closest("#arrival")) {
          const delay = element.classList.contains("ed-my") ? 0.16 : 0.3;
          enter = Math.min(smooth((arrival - delay) / 0.38), burst);
          exit = smooth((scroll / h - 0.3) / 0.54);
        } else if (element.classList.contains("ed-human-type")) {
          exit = Math.max(exit, smooth((-humanTop / h - 0.22) / 0.54));
        } else if (element.matches(".ed-author-name > span:first-child")) {
          enter = smooth((h * 0.85 - authorTop) / (h * 0.7));
          exit = smooth((-authorTop / h - 0.28) / 0.6);
        }
        if (staticText) {
          enter = 1;
          exit = 0;
        }
        const phase = Math.min(1, 1 - enter + exit);
        target.left = cached.left;
        target.top = rTop;
        target.width = rWidth;
        target.height = cached.height;
        target.phase = staticText ? 0 : phase;
        const wasVisible = target.alpha > 0;
        target.alpha = rBottom > -h * 0.3 && rTop < h * 1.25 ? 1 : 0;
        if (!target.alpha) {
          if (wasVisible) element.style.opacity = "0";
          continue;
        }
        if (!wasVisible) element.style.opacity = "1";
        element.style.setProperty("--ed-sweep", String(enter));
        element.dataset.motionRole = "display";
        element.dataset.textPhase = staticText
          ? "static"
          : exit > 0.025
            ? "dispersion"
            : enter < 0.999
              ? "convergence"
              : "settled";
        element.dataset.entrance = enter.toFixed(3);
        element.dataset.exit = exit.toFixed(3);
        for (const t of tokens.get(element) ?? []) {
          const e = staggerProgress(enter, t.group, 0.32),
            x = staggerProgress(exit, t.group, 0.3);
          t.ink.style.setProperty("--char-y", `${(1 - e) * 125 - x * 120}%`);
          t.ink.style.setProperty(
            "--char-x",
            `${(1 - e) * (t.group - 0.5) * 32 + x * (12 + t.group * 26)}px`,
          );
          t.ink.style.setProperty("--char-alpha", String(e * (1 - x)));
          t.ink.style.setProperty(
            "--char-light",
            String(
              1 +
                (staticText
                  ? 0
                  : Math.exp(
                      -Math.pow((enter - t.group * 0.8 - 0.1) / 0.13, 2),
                    ) * 0.65),
            ),
          );
        }
        const localX = pointer.x - cached.left,
          localY = pointer.y - rTop;
        const near =
          !staticText &&
          pointer.active &&
          localX > -40 &&
          localX < rWidth + 40 &&
          localY > -30 &&
          localY < cached.height + 30;
        element.style.maskImage = near
          ? `radial-gradient(circle at ${localX}px ${localY}px, transparent 0px, transparent 30px, #000 105px)`
          : "none";
      }
      bodies.forEach((element, index) => {
        const cached = rectCache.get(element);
        if (!cached) return;
        const rTop = cached.top - scroll,
          rBottom = rTop + cached.height,
          control = element.tagName === "BUTTON" || element.tagName === "A";
        if (rBottom <= -h * 0.3 || rTop >= h * 1.25) {
          if (element.style.opacity !== "0") element.style.opacity = "0";
          return;
        }
        if (element.style.opacity) element.style.removeProperty("opacity");
        const p = textPhaseInto(rTop, rBottom, h, phaseResult);
        const hero = !!element.closest("#arrival");
        let enter = staticText
          ? 1
          : hero
            ? smooth((arrival - 0.65) / 0.3)
            : p.entrance;
        let exit = staticText
          ? 0
          : hero
            ? smooth((scroll / h - 0.38) / 0.46)
            : p.exit;
        if (!staticText && element.closest(".ed-footer")) {
          const remaining = documentHeight - h - scroll;
          enter = Math.max(enter, smooth(1 - remaining / (h * 0.22)));
        }
        if (!staticText && element.classList.contains("ed-human-intro"))
          exit = smooth((-humanTop / h - 0.1) / 0.35);
        element.dataset.motionRole = control
          ? "control"
          : element.classList.contains("ed-kicker")
            ? "support"
            : "body";
        element.dataset.textPhase = staticText
          ? "static"
          : exit > 0.025
            ? "dispersion"
            : enter < 0.999
              ? "convergence"
              : "settled";
        element.style.setProperty(
          "--ed-reveal",
          String(control ? 0.86 + 0.14 * enter * (1 - exit) : 1),
        );
        element.style.setProperty("--ed-rise", "0px");
        const lines = lineCache.get(element) ?? noLines;
        lines.forEach((line, i) => {
          const top = rTop + (i * cached.height) / lines.length;
          const e = staticText
            ? 1
            : hero
              ? staggerProgress(enter, i / Math.max(1, lines.length - 1), 0.18)
              : smooth(
                  (h * 0.88 - top) / (h * 0.27) -
                    Math.min((index % 3) * 0.025, 0.05),
                );
          const x = staticText
            ? 0
            : hero || element.classList.contains("ed-human-intro")
              ? staggerProgress(exit, i / Math.max(1, lines.length - 1), 0.2)
              : smooth((h * 0.25 - top) / (h * 0.19));
          line.style.setProperty("--line-reveal", String(e * (1 - x)));
          line.style.setProperty(
            "--line-offset",
            `${(1 - e) * 125 - x * 120}%`,
          );
        });
        for (const t of tokens.get(element) ??
          controlTokens.get(element) ??
          noTokens) {
          const e = staggerProgress(enter, t.group, 0.26),
            x = staggerProgress(exit, t.group, 0.22);
          t.ink.style.setProperty("--char-y", `${(1 - e) * 120 - x * 120}%`);
          t.ink.style.setProperty("--char-x", "0px");
          t.ink.style.setProperty("--char-alpha", String(e * (1 - x)));
        }
      });
      const portrait = portraitElement;
      if (portrait) {
        const e = staticText ? 1 : smooth((h * 0.92 - authorTop) / (h * 0.8));
        const x = staticText
          ? 0
          : smooth((h * 0.62 - authorBottom) / (h * 0.6));
        portrait.style.translate = `${staticText ? 0 : (1 - e) * 36 - x * 26}px ${staticText ? 0 : (1 - e) * 110 - x * 90}px`;
        portrait.style.scale = String(
          staticText ? 1 : 0.9 + 0.1 * e - x * 0.06,
        );
        portrait.style.opacity = String(e * (1 - x));
        portrait.dataset.textPhase =
          x > 0 ? "dispersion" : e < 1 ? "convergence" : "settled";
      }
    };
    const measure = () => {
      if (!active) return;
      forceUpdate = true;
      original.forEach((html, e) => {
        e.innerHTML = html;
      });
      tokens.clear();
      for (const element of headings) {
        element.style.removeProperty("font-size");
        element.style.maskImage = "none";
        const range = document.createRange();
        range.selectNodeContents(element);
        const width = range.getBoundingClientRect().width,
          available = Math.min(
            innerWidth * 0.92,
            element.clientWidth || innerWidth * 0.92,
          );
        if (
          width > available &&
          element.matches(
            ".ed-title > span,.ed-human-type,.ed-author-name > span,.ed-territories > span",
          )
        )
          element.style.fontSize = `${(parseFloat(getComputedStyle(element).fontSize) * available) / width}px`;
        prepareTokens(
          element,
          element.matches(
            ".ed-title > span,.ed-human-type,.ed-territories > span",
          ),
        );
      }
      bodies.forEach((e) => {
        if (e.tagName === "BUTTON") return;
        const label = e.matches(
          ".ed-kicker,.ed-author-caption,h3,.ed-footer > span,.ed-footer > a,.ed-scroll,.ed-text-button,.ed-inspection-controls button",
        );
        if (label) prepareTokens(e, false);
        else if (e.tagName === "P" && !e.querySelector("button,a"))
          prepareLines(e);
      });
      controlTokens.clear();
      bodies.forEach((element) => {
        if (tokens.has(element)) return;
        const inks = element.querySelectorAll<HTMLElement>(
          ".ed-control-word-ink",
        );
        if (!inks.length) return;
        const all = [...inks];
        controlTokens.set(
          element,
          all.map((ink, i) => ({
            ink,
            group: i / Math.max(1, all.length - 1),
          })),
        );
      });
      current.targets = headings.map((element) => {
        const points = reduced
          ? new Float32Array()
          : sampleGlyphs(element, innerWidth < 700 ? 3200 : 8500);
        return {
          element,
          points,
          groups: reduced ? new Float32Array() : glyphGroups(element, points),
          top: 0,
          left: 0,
          width: 0,
          height: 0,
          phase: 1,
          alpha: 0,
          intensity: element.matches(
            ".ed-title > span,.ed-human-type,.ed-author-name > span,.ed-closing",
          )
            ? 1
            : 0.88,
        };
      });
      lineCache.clear();
      bodies.forEach((element) => {
        const lines = [
          ...element.querySelectorAll<HTMLElement>(".ed-line-ink"),
        ];
        if (lines.length) lineCache.set(element, lines);
      });
      current.revision++;
      measured = true;
      rectCache.clear();
      const cacheRect = (element: HTMLElement) => {
        const r = element.getBoundingClientRect();
        rectCache.set(
          element,
          new DOMRect(r.left, r.top + window.scrollY, r.width, r.height),
        );
      };
      [...headings, ...bodies].forEach(cacheRect);
      root
        .querySelectorAll<HTMLElement>(".ed-copy,.ed-preface-act")
        .forEach(cacheRect);
      documentHeight = document.documentElement.scrollHeight;
      portraitElement = root.querySelector<HTMLElement>(".ed-author-portrait");
      const author = document.getElementById("author")?.getBoundingClientRect();
      const human = document.getElementById("human")?.getBoundingClientRect();
      if (author) {
        cachedAuthorTop = author.top + window.scrollY;
        cachedAuthorBottom = author.bottom + window.scrollY;
      }
      if (human) cachedHumanTop = human.top + window.scrollY;
      update();
    };
    const pointer = (e: PointerEvent) => {
      current.pointer = {
        x: e.clientX,
        y: e.clientY,
        active: e.pointerType === "mouse" ? 1 : 0,
      };
    };
    const leave = () => {
      current.pointer.active = 0;
    };
    void document.fonts.ready.then(measure);
    window.addEventListener("resize", measure);
    window.addEventListener("pointermove", pointer, { passive: true });
    document.addEventListener("pointerleave", leave);
    gsap.ticker.add(update);
    return () => {
      active = false;
      gsap.ticker.remove(update);
      window.removeEventListener("resize", measure);
      window.removeEventListener("pointermove", pointer);
      document.removeEventListener("pointerleave", leave);
      original.forEach((html, e) => {
        e.innerHTML = html;
        e.style.removeProperty("opacity");
        e.style.removeProperty("mask-image");
        e.classList.remove("ed-motion-display");
        delete e.dataset.textPhase;
      });
      current.targets = [];
      current.ready = false;
      readingShields.length = 0;
      delete preview.dataset.arrivalState;
    };
  }, [enabled, reduced]);
  return store;
}
