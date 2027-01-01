const loader = document.getElementById("mg-cinematic-loader");
const drawing = loader?.querySelector<HTMLElement>(".mg-loader-drawing");

if (!loader || !drawing) {
  throw new Error("The cinematic loader markup is missing.");
}

const root = document.documentElement;
root.classList.add("mg-loader-active");
root.dataset.cinematicLoaderStartedAt = String(performance.now());

let booted = false;
let drawingComplete = false;
let drawingTimer = 0;
const controller = new AbortController();

const startApp = () => {
  if (booted) return;
  booted = true;
  void import("./main").catch((error: unknown) => {
    console.error("Unable to start My Gayography.", error);
  });
};

const forceEntry = () => {
  root.dataset.cinematicLoaderForceEntry = "true";
  controller.abort();
  if (!drawingComplete) finishDrawing(true);
  if (!loader.isConnected) return;
  window.dispatchEvent(new Event("mg-loader-force-entry"));
  window.requestAnimationFrame(() => {
    if (!loader.isConnected || loader.classList.contains("is-lifting")) return;
    loader.classList.remove("is-drawing");
    loader.classList.add("is-drawn", "is-lifting");
    root.dataset.cinematicLoaderLifted = "true";
    root.dataset.cinematicLoaderLifting = "true";
    window.setTimeout(() => {
      loader.remove();
      root.classList.remove("mg-loader-active");
      root.style.overflow = "";
      document.body.style.overflow = "";
      root.dataset.cinematicLoaderLifting = "false";
    }, 300);
  });
};

const finishDrawing = (failed = false) => {
  if (drawingComplete) return;
  drawingComplete = true;
  window.clearTimeout(drawingTimer);
  loader.classList.remove("is-drawing");
  loader.classList.add("is-drawn");
  root.dataset.cinematicLoaderDrawingComplete = "true";
  if (failed) root.dataset.cinematicLoaderError = "asset";
  window.dispatchEvent(new Event("mg-loader-drawing-complete"));
};

window.setTimeout(forceEntry, 10000);
startApp();

void fetch("/thami-line-drawing.svg", { signal: controller.signal })
  .then((response) => {
    if (!response.ok) throw new Error("Portrait line drawing unavailable");
    return response.text();
  })
  .then((source) => {
    const parsed = new DOMParser().parseFromString(source, "image/svg+xml");
    const svg = parsed.documentElement;
    const paths = [...svg.querySelectorAll("path")];
    if (
      svg.localName !== "svg" ||
      parsed.querySelector("parsererror") ||
      paths.length === 0
    ) {
      throw new Error("Portrait line drawing is invalid");
    }

    const inline = document.importNode(svg, true);
    inline.setAttribute("aria-hidden", "true");
    inline.setAttribute("shape-rendering", "optimizeSpeed");
    drawing.replaceChildren(inline);

    const repeat = root.classList.contains("mg-loader-repeat");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (repeat || reduced) {
      finishDrawing();
      return;
    }

    const batches = new Map<string, SVGGElement>();
    for (const path of inline.querySelectorAll("path")) {
      const delay = path.style.animationDelay || "0s";
      let batch = batches.get(delay);
      if (!batch) {
        batch = document.createElementNS(
          "http://www.w3.org/2000/svg",
          "g",
        );
        batch.classList.add("mg-draw-batch");
        batch.style.animationDelay = delay;
        batches.set(delay, batch);
      }
      batch.append(path);
    }
    inline.append(...batches.values());

    const maxDelay = paths.reduce((latest, path) => {
      const delay = Number.parseFloat(path.style.animationDelay) * 1000;
      return Math.max(latest, Number.isFinite(delay) ? delay : 0);
    }, 0);

    loader.classList.add("is-drawing");
    drawingTimer = window.setTimeout(
      () => finishDrawing(),
      maxDelay + 1250,
    );
  })
  .catch((error: unknown) => {
    if (controller.signal.aborted) return;
    console.error("Unable to load the cinematic line drawing.", error);
    finishDrawing(true);
    forceEntry();
  });
