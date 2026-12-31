import {
  lazy,
  Suspense,
  useEffect,
  useState,
  useMemo,
  useCallback,
  useRef,
} from "react";
import { Link, useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "motion/react";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import {
  views,
  viewLabels,
  compositions,
  bookDimensions,
  book,
  parseAssets,
  type Composition,
  type Assets,
  type View,
} from "../../config/experience";
import { useImageAsset } from "../../hooks/useImageAsset";
import ProfilePanel from "./review/ProfilePanel";
import PresentationToolbar from "./review/PresentationToolbar";
import { useReviewPlayback } from "./review/useReviewPlayback";
import { type ProfileRequest } from "./review/profile";
const Experience = lazy(() => import("../../experience/canvas/Experience"));
export default function Lab() {
  const reduced = useReducedMotion();
  const [search, setSearch] = useSearchParams();
  const presentation = search.get("mode") === "presentation";
  const [profileVisible, setProfileVisible] = useState(false);
  const profileOpen = profileVisible || search.get("mode") === "profile";
  const [profileRequest, setProfileRequest] = useState<ProfileRequest | null>(
    null,
  );
  const [autoTour, setAutoTour] = useState(true);
  const [telemetry, setTelemetry] = useState(false);
  const [composition, setComposition] = useState<Composition>("hero");
  const [resetKey, setResetKey] = useState(0);
  const [quality, setQuality] = useState<"adaptive" | "detail">("adaptive");
  const [metrics, setMetrics] = useState("Collecting rendered-frame samples…");
  const [view, setView] = useState<View>("three-quarter");
  const [playing, setPlaying] = useState(true);
  const [light, setLight] = useState(0.6);
  const [zoom, setZoom] = useState(1);
  const [assets, setAssets] = useState<Assets | null>(null);
  const [error, setError] = useState("");
  const cover = useImageAsset(assets?.frontCover ?? null);
  const portrait = useImageAsset(assets?.portrait ?? null);
  const back = useImageAsset(assets?.backCover ?? null);
  const spine = useImageAsset(assets?.spine ?? null);
  const dimensions = useMemo(
    () =>
      cover.image
        ? bookDimensions(cover.image.naturalWidth, cover.image.naturalHeight, {
            ...book,
            ...assets?.book,
          })
        : book,
    [cover.image, assets?.book],
  );
  const selected = compositions.find((c) => c.id === composition)!;
  const labSnapshot = useRef({ composition, view, zoom, playing });
  const chooseComposition = useCallback((id: Composition) => {
    setProfileRequest(null);
    setComposition(id);
    setView("three-quarter");
    setZoom(1);
  }, []);
  const reviewPlayback = useReviewPlayback({
    enabled: presentation,
    playing,
    reduced,
    autoTour,
    profiling: !!profileRequest,
    composition,
    onComposition: chooseComposition,
    onView: setView,
  });
  const review = useMemo(
    () => ({ enabled: presentation, time: reviewPlayback.time }),
    [presentation, reviewPlayback.time],
  );
  const exitPresentation = useCallback(() => {
    setSearch((params) => {
      const next = new URLSearchParams(params);
      next.delete("mode");
      return next;
    });
    setProfileRequest(null);
    setProfileVisible(false);
    setComposition(labSnapshot.current.composition);
    setView(labSnapshot.current.view);
    setZoom(labSnapshot.current.zoom);
    setPlaying(labSnapshot.current.playing);
    if (document.fullscreenElement)
      void document.exitFullscreen().catch(() => {});
  }, [setSearch]);
  const enterPresentation = () => {
    labSnapshot.current = { composition, view, zoom, playing };
    reviewPlayback.replay();
    setSearch((params) => {
      const next = new URLSearchParams(params);
      next.set("mode", "presentation");
      return next;
    });
    setPlaying(true);
  };

  useEffect(() => {
    const receive = (event: Event) => {
      const m = (event as CustomEvent).detail;
      setMetrics(
        `${m.fps} rendered FPS · ${m.drawCalls} draw calls · ${m.triangles.toLocaleString()} triangles · DPR ${m.dpr}`,
      );
    };
    document.addEventListener("lab-metrics", receive);
    return () => document.removeEventListener("lab-metrics", receive);
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/assets.json", { signal: controller.signal })
      .then((r) => {
        if (!r.ok) throw Error("Asset configuration unavailable");
        return r.json();
      })
      .then((value) => setAssets(parseAssets(value)))
      .catch((e) => {
        if (e.name !== "AbortError")
          setError(
            "Asset configuration could not be loaded. The material study remains available.",
          );
      });
    return () => controller.abort();
  }, []);
  return (
    <div
      className={`lab ${presentation ? "presentation-mode" : ""}`}
      data-review-mode={presentation ? "presentation" : "laboratory"}
    >
      <header className="masthead">
        <Link to="/" className="wordmark">
          THAMI DISH<span>MY GAYOGRAPHY</span>
        </Link>
        <span className="study-label">THE GEOGRAPHY OF BECOMING</span>
        <a href="#controls" className="lab-tag">
          <i /> MATERIAL LAB — 02A
        </a>
      </header>
      <main id="main">
        <div className="review-launch" aria-label="Creative review tools">
          <button onClick={enterPresentation}>Cinematic presentation</button>
          <button
            onClick={() =>
              setSearch((params) => {
                const next = new URLSearchParams(params);
                next.set("mode", "profile");
                return next;
              })
            }
          >
            Hardware profiling
          </button>
          <span>Development review only</span>
        </div>
        <nav className="composition-nav" aria-label="Cinematic compositions">
          {compositions.map((c) => (
            <button
              key={c.id}
              aria-pressed={composition === c.id}
              onClick={() => chooseComposition(c.id)}
            >
              <span>{c.letter}</span>
              {c.name}
            </button>
          ))}
        </nav>
        <section
          className={`stage composition-${composition}`}
          aria-label="Book and chrome material study"
        >
          <div
            className="scene"
            aria-label="Interactive 3D book. Drag to rotate; use the controls below for alternative views."
          >
            <Suspense
              fallback={
                <p className="scene-status" role="status">
                  Preparing the environment…
                </p>
              }
            >
              <Experience
                view={view}
                playing={playing && !reduced}
                light={light}
                zoom={zoom}
                composition={composition}
                reduced={reduced}
                cover={cover.image}
                portrait={portrait.image}
                back={back.image}
                spine={spine.image}
                dimensions={dimensions}
                quality={quality}
                resetKey={resetKey}
                review={review}
                profileRequest={profileRequest}
              />
            </Suspense>
            <AnimatePresence>
              {composition === "portrait" && portrait.image && (
                <motion.img
                  initial={reduced ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: reduced ? 0 : 0.6 }}
                  exit={presentation ? { opacity: 0 } : undefined}
                  className="portrait-artwork"
                  src={portrait.image.src}
                  width={1024}
                  height={1536}
                  alt="Thami Dish in silver chainmail, smiling playfully, surrounded by photographed chrome hoops"
                />
              )}
            </AnimatePresence>
          </div>
          <motion.div
            className="editorial"
            key={presentation ? composition : "lab-editorial"}
            initial={presentation && !reduced ? { opacity: 0.3, y: 8 } : false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reduced ? 0 : 0.55 }}
          >
            <motion.p
              className="eyebrow"
              initial={reduced ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
            >
              A STUDY IN IDENTITY & MATTER
            </motion.p>
            <h1 hidden={composition !== "hero"}>
              Bound by
              <br />
              <em>nothing.</em>
            </h1>
            {composition !== "hero" && (
              <h1 className="composition-title">
                {composition === "portrait" ? (
                  <>
                    Behind
                    <br />
                    <em>the words.</em>
                  </>
                ) : composition === "inspection" ? (
                  <>
                    Every
                    <br />
                    <em>detail.</em>
                  </>
                ) : composition === "geography" ? (
                  <>
                    A world
                    <br />
                    <em>within.</em>
                  </>
                ) : (
                  <>
                    An object
                    <br />
                    <em>of becoming.</em>
                  </>
                )}
              </h1>
            )}
            <p className="composition-description" aria-live="polite">
              {selected.description}
            </p>
            <p className="intro" hidden={composition !== "hero"}>
              An exploration of the objects,
              <br />
              reflections and spaces we become.
            </p>
            <div className="hairline" />
            <p className="caption">
              MY GAYOGRAPHY
              <br />
              <span>Love Letters to My Queers.</span>
            </p>
          </motion.div>
          <div className="vertical-note">CHROME / PAPER / LIGHT / SELF</div>
          <div className="stage-bottom">
            <span>01 — THE OBJECT</span>
            <span>
              DRAG TO EXPLORE <span aria-hidden="true">↔</span>
            </span>
            <span>APPROVED ARTWORK / PROVISIONAL BINDING</span>
          </div>
        </section>
        <section
          id="controls"
          className="control-section"
          aria-label="Material laboratory controls"
        >
          <div className="control-intro">
            <p className="eyebrow">THE MATERIAL LIBRARY</p>
            <h2>A closer look.</h2>
            <p>
              Black binding. Silver edges.
              <br />A little light, a different perspective.
            </p>
          </div>
          <div className="controls" inert={!!profileRequest}>
            <fieldset>
              <legend>01 / INSPECTION VIEW</legend>
              <div className="view-options">
                {views.map((v) => (
                  <button
                    key={v}
                    aria-pressed={view === v}
                    onClick={() => setView(v)}
                  >
                    {viewLabels[v]}
                  </button>
                ))}
              </div>
            </fieldset>
            <label>
              02 / SPECTRAL LIGHT{" "}
              <input
                aria-label="Spectral light"
                type="range"
                min="0"
                max="1"
                step=".05"
                value={light}
                onChange={(e) => setLight(+e.target.value)}
              />
            </label>
            <label>
              03 / PROXIMITY{" "}
              <input
                aria-label="Proximity"
                type="range"
                min=".8"
                max="1.6"
                step=".05"
                value={zoom}
                onChange={(e) => setZoom(+e.target.value)}
              />
            </label>
            <label>
              04 / RENDERING QUALITY
              <select
                aria-label="Rendering quality"
                value={quality}
                onChange={(e) =>
                  setQuality(e.target.value as "adaptive" | "detail")
                }
              >
                <option value="adaptive">Adaptive</option>
                <option value="detail">Cover detail</option>
              </select>
            </label>
            <div className="actions">
              <button onClick={() => setPlaying(!playing)} disabled={reduced}>
                {reduced
                  ? "Reduced motion active"
                  : playing
                    ? "Pause movement"
                    : "Resume movement"}
              </button>
              <button
                onClick={() => {
                  setView("three-quarter");
                  setZoom(1);
                  setLight(0.6);
                  setResetKey((n) => n + 1);
                }}
              >
                Reset study ↺
              </button>
            </div>
          </div>
          <aside className="asset-note" role="status">
            <span className="status-dot" />
            {cover.status === "ready" && portrait.status === "ready"
              ? "Approved cover and portrait loaded. Original 2:3 artwork preserved. Binding dimensions remain provisional."
              : "Loading approved artwork…"}
            {cover.status === "error" && (
              <p role="alert">
                Approved cover could not be loaded. Check the asset path or
                retry.
              </p>
            )}
            {portrait.status === "error" && (
              <p role="alert">
                Approved portrait could not be loaded. Check the asset path or
                retry.
              </p>
            )}
            {error && <p role="alert">{error}</p>}
            {(error ||
              cover.status === "error" ||
              portrait.status === "error") && (
              <button onClick={() => window.location.reload()}>
                Retry assets
              </button>
            )}
            <details className="performance">
              <summary>Rendering observations</summary>
              <output>{metrics}</output>
              <p>
                Browser-rendered samples; hardware and software rendering are
                not comparable. Paused views render on demand.
              </p>
            </details>
            <details className="artwork-gallery">
              <summary>Accessible approved artwork gallery</summary>
              {cover.image && (
                <a href={cover.image.src} target="_blank" rel="noreferrer">
                  <img
                    src={cover.image.src}
                    alt="My Gayography — complete approved cover, Thami Dish, Love Letters to My Queers"
                    width={1024}
                    height={1536}
                  />
                </a>
              )}
              {portrait.image && (
                <a href={portrait.image.src} target="_blank" rel="noreferrer">
                  <img
                    src={portrait.image.src}
                    alt="Approved clean portrait of Thami Dish in chainmail"
                    width={1024}
                    height={1536}
                  />
                </a>
              )}
            </details>
          </aside>
        </section>
      </main>
      {presentation && (
        <PresentationToolbar
          composition={composition}
          playing={playing}
          reduced={reduced}
          autoTour={autoTour}
          telemetry={telemetry}
          metrics={metrics}
          profiling={!!profileRequest}
          onComposition={(id) => {
            setAutoTour(false);
            chooseComposition(id);
          }}
          onPlay={() => {
            setProfileRequest(null);
            setPlaying((p) => !p);
          }}
          onReplay={() => {
            setProfileRequest(null);
            reviewPlayback.replay();
            setResetKey((n) => n + 1);
            if (autoTour) chooseComposition("hero");
            else
              setView(composition === "inspection" ? "front" : "three-quarter");
            setPlaying(true);
          }}
          onTour={() => {
            reviewPlayback.replay();
            setAutoTour((p) => !p);
          }}
          onTelemetry={() => setTelemetry((t) => !t)}
          onProfile={() => setProfileVisible((p) => !p)}
          onExit={exitPresentation}
        />
      )}
      <ProfilePanel
        open={profileOpen}
        composition={composition}
        quality={quality}
        reduced={reduced}
        request={profileRequest}
        onRequest={setProfileRequest}
        onComposition={chooseComposition}
        onStart={() => {
          setAutoTour(false);
          setPlaying(true);
        }}
        onClose={() => {
          setProfileVisible(false);
          if (search.get("mode") === "profile")
            setSearch((params) => {
              const next = new URLSearchParams(params);
              next.delete("mode");
              return next;
            });
        }}
      />
      <footer>
        <span>MY GAYOGRAPHY — THAMI DISH</span>
        <span>CREATIVE DEVELOPMENT / PHASE 02A</span>
        <a href="#main">Back to the object ↑</a>
      </footer>
    </div>
  );
}
