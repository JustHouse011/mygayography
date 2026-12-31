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

export default function CinematicLoader() {
  useEffect(() => {
    const loader = document.getElementById("mg-cinematic-loader");
    if (!loader) return;

    const repeat = readRepeatVisit();
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (repeat) loader.classList.add("mg-repeat");

    try {
      const probe = document.createElement("canvas");
      if (
        !probe.getContext("webgl2") &&
        !probe.getContext("webgl") &&
        !probe.getContext("experimental-webgl")
      ) {
        window.setTimeout(() => forceEntry(), 0);
      }
    } catch {
      window.setTimeout(() => forceEntry(), 0);
    }

    const htmlOverflow = document.documentElement.style.overflow;
    const bodyOverflow = document.body.style.overflow;
    const scrollX = window.scrollX;
    const scrollY = window.scrollY;
    document.documentElement.style.overflow = "hidden";
    document.body.style.overflow = "hidden";
    window.scrollTo(scrollX, scrollY);

    const rings = [...loader.querySelectorAll<SVGEllipseElement>("ellipse")];
    rings.forEach((ring) => {
      ring.style.animation = "none";
      ring.style.strokeDasharray = "520";
      ring.style.strokeDashoffset = "520";
    });

    let progress = 0;
    let finished = false;
    let forced = false;
    let finishTimer = 0;
    const startedAt = performance.now();

    const setProgress = (value: number) => {
      progress = Math.max(progress, Math.min(1, value));
      rings.forEach((ring, index) => {
        const ringProgress = Math.max(0, Math.min(1, progress * 3 - index));
        ring.style.strokeDashoffset = String(520 * (1 - ringProgress));
        ring.style.opacity =
          progress >= index / 3 ? "1" : String(0.35 + ringProgress * 0.65);
      });
    };
    setProgress(0);

    const lift = () => {
      if (finished) return;
      finished = true;
      markVisit();
      document.documentElement.dataset.cinematicLoaderLifting = "true";
      document.documentElement.dataset.cinematicLoaderLifted = "true";
      loader.classList.add("is-lifting");
      window.setTimeout(() => {
        loader.remove();
        document.documentElement.dataset.cinematicLoaderLifting = "false";
        document.documentElement.style.overflow = htmlOverflow;
        document.body.style.overflow = bodyOverflow;
        window.scrollTo(scrollX, scrollY);
      }, repeat || reduced ? 400 : 800);
    };

    const finish = () => {
      if (finishTimer) window.clearTimeout(finishTimer);
      const remaining = forced
        ? 0
        : Math.max(0, 1500 - (performance.now() - startedAt));
      finishTimer = window.setTimeout(lift, remaining);
    };

    const forceEntry = () => {
      if (finished) return;
      forced = true;
      setProgress(1);
      finish();
    };

    const timeout = window.setTimeout(forceEntry, 8000);

    const onFirstFrame = () => {
      setProgress(1);
      window.clearTimeout(timeout);
      finish();
    };
    const onContextFailure = () => forceEntry();
    const onAssetFailure = () => forceEntry();

    window.addEventListener("mg-first-3d-frame", onFirstFrame, { once: true });
    window.addEventListener("mg-webgl-failed", onContextFailure, { once: true });
    window.addEventListener("mg-asset-failed", onAssetFailure, { once: true });

    void document.fonts.ready
      .then(() => setProgress(0.25))
      .catch(onAssetFailure);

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
          if (!cover || !portrait) throw new Error("Approved loader assets unavailable");
          return Promise.all([
            preloadImage(cover).then(() => setProgress(0.5)),
            preloadImage(portrait).then(() => setProgress(0.75)),
          ]);
        },
      )
      .catch(onAssetFailure);

    if (
      document.querySelector<HTMLCanvasElement>(
        'canvas[data-editorial-ready="true"]',
      )
    ) {
      setProgress(1);
      window.clearTimeout(timeout);
      finish();
    }

    if (repeat) window.setTimeout(lift, 400);

    return () => {
      window.clearTimeout(timeout);
      window.clearTimeout(finishTimer);
      window.removeEventListener("mg-first-3d-frame", onFirstFrame);
      window.removeEventListener("mg-webgl-failed", onContextFailure);
      window.removeEventListener("mg-asset-failed", onAssetFailure);
      document.documentElement.style.overflow = htmlOverflow;
      document.body.style.overflow = bodyOverflow;
      window.scrollTo(scrollX, scrollY);
    };
  }, []);

  return null;
}
