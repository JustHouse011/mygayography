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
    const drawing = loader?.querySelector<HTMLElement>(".mg-loader-drawing");
    if (!loader || !drawing) return;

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
    const startedAt = performance.now();
    const ready = {
      font: false,
      drawing: false,
      cover: false,
      portrait: false,
      frame: false,
    };

    const restoreScroll = () => {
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
      loader.classList.add("is-drawn");
      lift();
    };
    forceTimer = window.setTimeout(forceEntry, 8000);

    const onFirstFrame = () => {
      ready.frame = true;
      maybeLift();
    };
    const onFailure = () => forceEntry();
    window.addEventListener("mg-first-3d-frame", onFirstFrame, { once: true });
    window.addEventListener("mg-webgl-failed", onFailure, { once: true });
    window.addEventListener("mg-asset-failed", onFailure, { once: true });

    void Promise.all([
      document.fonts.ready,
      document.fonts.load('400 64px "Great Vibes"'),
    ])
      .then(() => {
        ready.font = true;
        maybeLift();
      })
      .catch(onFailure);

    void fetch("/thami-line-drawing.svg")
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
        )
          throw new Error("Portrait line drawing is invalid");

        const inline = document.importNode(svg, true);
        inline.setAttribute("aria-hidden", "true");
        inline.removeAttribute("role");
        inline.removeAttribute("aria-label");
        inline.querySelectorAll("path").forEach((path, index) => {
          const delay = path.getAttribute("data-animation-delay");
          path.style.strokeDasharray = "1 2";
          path.style.setProperty("--draw-delay", delay ?? `${index * 100}ms`);
        });
        drawing.replaceChildren(inline);
        if (repeat || reduced) loader.classList.add("is-drawn");
        else loader.classList.add("is-drawing");
        ready.drawing = true;
        maybeLift();
      })
      .catch((error: unknown) => {
        console.error("Unable to load the cinematic line drawing.", error);
        forceEntry();
      });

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
      restoreScroll();
    };
  }, []);

  return null;
}
