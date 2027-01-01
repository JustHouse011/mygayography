import { useEffect } from "react";

const SESSION_KEY = "mygayography-loader-seen";

function readRepeatVisit() {
  try {
    return sessionStorage.getItem(SESSION_KEY) === "1";
  } catch {
    return false;
  }
}

function markVisit() {
  try {
    sessionStorage.setItem(SESSION_KEY, "1");
  } catch {
    // Storage may be unavailable in restricted browser contexts.
  }
}

function preloadImage(url: string) {
  return new Promise<void>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve();
    image.onerror = () => reject(new Error(`Unable to load ${url}`));
    image.src = url;
  });
}

export default function CinematicLoader({
  onDrawingComplete,
}: {
  onDrawingComplete: () => void;
}) {
  useEffect(() => {
    const loader = document.getElementById("mg-cinematic-loader");
    if (!loader) return;

    const repeat = readRepeatVisit();
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (repeat) document.documentElement.classList.add("mg-loader-repeat");

    const htmlOverflow = document.documentElement.style.overflow;
    const bodyOverflow = document.body.style.overflow;
    const scrollX = window.scrollX;
    const scrollY = window.scrollY;
    document.documentElement.style.overflow = "hidden";
    document.body.style.overflow = "hidden";

    let active = true;
    let finished = false;
    let drawingNotified = false;
    let finishTimer = 0;
    let forceTimer = 0;
    const startedAt =
      Number(document.documentElement.dataset.cinematicLoaderStartedAt) ||
      performance.now();
    const ready = {
      font: false,
      drawing: loader.classList.contains("is-drawn"),
      cover: false,
      portrait: false,
      frame: false,
    };

    const restoreScroll = () => {
      document.documentElement.classList.remove("mg-loader-active");
      document.documentElement.style.overflow = htmlOverflow;
      document.body.style.overflow = bodyOverflow;
      window.scrollTo(scrollX, scrollY);
    };

    const lift = () => {
      if (!active || finished) return;
      finished = true;
      markVisit();
      document.documentElement.dataset.cinematicLoaderLifting = "true";
      document.documentElement.dataset.cinematicLoaderLifted = "true";
      loader.classList.add("is-lifting");
      finishTimer = window.setTimeout(
        () => {
          loader.remove();
          document.documentElement.dataset.cinematicLoaderLifting = "false";
          restoreScroll();
        },
        repeat || reduced ? 400 : 800,
      );
    };
    const completeDrawing = () => {
      ready.drawing = true;
      if (!drawingNotified) {
        drawingNotified = true;
        onDrawingComplete();
      }
      maybeLift();
    };
    const maybeLift = () => {
      if (
        !ready.font ||
        !ready.drawing ||
        !ready.cover ||
        !ready.portrait ||
        !ready.frame ||
        finished
      )
        return;
      if (finishTimer) window.clearTimeout(finishTimer);
      const minimum = repeat || reduced ? 0 : 3500;
      const remaining = Math.max(0, minimum - (performance.now() - startedAt));
      finishTimer = window.setTimeout(lift, remaining);
    };

    const forceEntry = () => {
      if (finished) return;
      window.clearTimeout(forceTimer);
      window.clearTimeout(finishTimer);
      loader.classList.remove("is-drawing");
      loader.classList.add("is-drawn");
      completeDrawing();
      lift();
    };
    forceTimer = window.setTimeout(
      forceEntry,
      Math.max(0, 10000 - (performance.now() - startedAt)),
    );

    const onFirstFrame = () => {
      ready.frame = true;
      maybeLift();
    };
    const onFailure = () => forceEntry();
    const onForceEntry = () => forceEntry();
    window.addEventListener("mg-first-3d-frame", onFirstFrame, { once: true });
    window.addEventListener("mg-webgl-failed", onFailure, { once: true });
    window.addEventListener("mg-asset-failed", onFailure, { once: true });
    window.addEventListener("mg-loader-force-entry", onForceEntry, {
      once: true,
    });

    void Promise.all([
      document.fonts.ready,
      document.fonts.load('400 64px "Great Vibes"'),
    ])
      .then(() => {
        ready.font = true;
        maybeLift();
      })
      .catch(onFailure);

    if (ready.drawing) completeDrawing();
    if (
      document.documentElement.dataset.cinematicLoaderError === "asset" ||
      document.documentElement.dataset.cinematicLoaderForceEntry === "true"
    )
      forceEntry();

    void fetch("/assets.json")
      .then((response) => {
        if (!response.ok) throw new Error("Asset configuration unavailable");
        return response.json();
      })
      .then(
        (assets: {
          frontCover?: string | null;
          portrait?: string | null;
          transparentPortrait?: string | null;
        }) => {
          const cover = assets.frontCover;
          const portrait = assets.transparentPortrait ?? assets.portrait;
          if (!cover || !portrait)
            throw new Error("Approved loader assets unavailable");
          return Promise.all([preloadImage(cover), preloadImage(portrait)]);
        },
      )
      .then(() => {
        ready.cover = true;
        ready.portrait = true;
        maybeLift();
      })
      .catch(onFailure);

    if (
      document.querySelector(
        'canvas[data-editorial-ready="true"][data-cover="ready"]',
      )
    ) {
      ready.frame = true;
      maybeLift();
    }

    return () => {
      active = false;
      window.clearTimeout(forceTimer);
      window.clearTimeout(finishTimer);
      window.removeEventListener("mg-first-3d-frame", onFirstFrame);
      window.removeEventListener("mg-webgl-failed", onFailure);
      window.removeEventListener("mg-asset-failed", onFailure);
      window.removeEventListener("mg-loader-force-entry", onForceEntry);
      restoreScroll();
    };
  }, [onDrawingComplete]);

  return null;
}
