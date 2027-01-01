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

export default function CinematicLoader({
  onLiftStart,
}: {
  onLiftStart: () => void;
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
    let finishTimer = 0;
    let forceTimer = 0;
    let drawnAt = 0;
    const startedAt =
      Number(document.documentElement.dataset.cinematicLoaderStartedAt) ||
      performance.now();
    const ready = {
      font: false,
      drawing: loader.classList.contains("is-drawn"),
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
      onLiftStart();
      document.documentElement.dataset.cinematicLoaderLifting = "true";
      document.documentElement.dataset.cinematicLoaderLifted = "true";
      loader.classList.add("is-lifting");
      finishTimer = window.setTimeout(
        () => {
          loader.remove();
          document.documentElement.dataset.cinematicLoaderLifting = "false";
          restoreScroll();
        },
        repeat || reduced ? 400 : 1100,
      );
    };
    const completeDrawing = () => {
      ready.drawing = true;
      // Start the build-up once the portrait has finished drawing.
      if (!repeat && !reduced && !finished) {
        drawnAt ||= performance.now();
        loader.classList.add("is-finale");
      }
      maybeLift();
    };
    const maybeLift = () => {
      if (
        !ready.font ||
        !ready.drawing ||
        !ready.frame ||
        finished
      )
        return;
      if (finishTimer) window.clearTimeout(finishTimer);
      const minimum = repeat || reduced ? 0 : 3500;
      const now = performance.now();
      const remaining = Math.max(
        0,
        minimum - (now - startedAt),
        drawnAt ? 2600 - (now - drawnAt) : 0,
      );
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
      Math.max(0, 14000 - (performance.now() - startedAt)),
    );

    const onFirstFrame = () => {
      ready.frame = true;
      maybeLift();
    };
    const onDrawingComplete = () => completeDrawing();
    const onFailure = () => forceEntry();
    const onForceEntry = () => forceEntry();
    window.addEventListener("mg-first-3d-frame", onFirstFrame, { once: true });
    window.addEventListener(
      "mg-loader-drawing-complete",
      onDrawingComplete,
      { once: true },
    );
    window.addEventListener("mg-webgl-failed", onFailure, { once: true });
    window.addEventListener("mg-asset-failed", onFailure, { once: true });
    window.addEventListener("mg-loader-force-entry", onForceEntry, {
      once: true,
    });

    void Promise.all([
      document.fonts.ready,
      document.fonts.load('400 64px "Great Vibes"'),
      document.fonts.load("900 64px Inter"),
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

    return () => {
      active = false;
      window.clearTimeout(forceTimer);
      window.clearTimeout(finishTimer);
      window.removeEventListener("mg-first-3d-frame", onFirstFrame);
      window.removeEventListener(
        "mg-loader-drawing-complete",
        onDrawingComplete,
      );
      window.removeEventListener("mg-webgl-failed", onFailure);
      window.removeEventListener("mg-asset-failed", onFailure);
      window.removeEventListener("mg-loader-force-entry", onForceEntry);
      restoreScroll();
    };
  }, [onLiftStart]);

  return null;
}
