import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  book,
  bookDimensions,
  parseAssets,
  type Assets,
  type View,
} from "../../config/experience";
import { useImageAsset } from "../../hooks/useImageAsset";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { useEditorialScroll } from "./useEditorialScroll";
import { useHeroReveal } from "./useHeroReveal";
import { useEditorialTextMotion } from "./useEditorialTextMotion";
import StaticArtworkFallback from "./StaticArtworkFallback";
import content from "../../content/editorial.json";
import CinematicLoader from "../loading/CinematicLoader";
import "./editorial.css";
const World = lazy(() => import("./EditorialCanvas"));
function ControlWords({ text }: { text: string }) {
  const words = text.split(" ");
  return (
    <span className="ed-control-words">
      {words.map((word, i) => (
        <i className="ed-char-mask" key={`${i}-${word}`}>
          <i className="ed-char-ink ed-control-word-ink">
            {word}
            {i < words.length - 1 ? " " : ""}
          </i>
        </i>
      ))}
    </span>
  );
}
export default function Editorial() {
  const reduced = useReducedMotion();
  const [loaderDrawingComplete, setLoaderDrawingComplete] = useState(
    () =>
      document.documentElement.dataset.cinematicLoaderDrawingComplete ===
      "true",
  );
  const loaderCompletionHandled = useRef(false);
  const textMotion = useEditorialTextMotion(reduced, loaderDrawingComplete);
  const { motion, chapter } = useEditorialScroll(
    reduced,
    loaderDrawingComplete,
  );
  const hero = useHeroReveal(textMotion, reduced, chapter);
  const [assets, setAssets] = useState<Assets | null>(null);
  const [failure, setFailure] = useState("");
  const [webglUnavailable, setWebglUnavailable] = useState(false);
  const [menu, setMenu] = useState(false);
  const [reading, setReading] = useState(false);
  const reader = useRef<HTMLDialogElement>(null);
  const [view, setView] = useState<View>("three-quarter");
  const [reset, setReset] = useState(0);
  const [inspect, setInspect] = useState(false);
  const cover = useImageAsset(assets?.frontCover ?? null);
  const portrait = useImageAsset(
    assets?.transparentPortrait ?? assets?.portrait ?? null,
  );
  const back = useImageAsset(assets?.backCover ?? null);
  const spine = useImageAsset(assets?.spine ?? null);
  const onLoaderDrawingComplete = useCallback(
    () => {
      if (loaderCompletionHandled.current) return;
      loaderCompletionHandled.current = true;
      setLoaderDrawingComplete(true);
      const canvas = document.createElement("canvas");
      const context =
        canvas.getContext("webgl2") ?? canvas.getContext("webgl");
      if (!context) {
        setWebglUnavailable(true);
        window.dispatchEvent(new Event("mg-webgl-failed"));
        return;
      }
      context.getExtension("WEBGL_lose_context")?.loseContext();
    },
    [],
  );
  useEffect(() => {
    if (document.documentElement.dataset.cinematicLoaderForceEntry !== "true")
      return;
    const frame = requestAnimationFrame(onLoaderDrawingComplete);
    return () => cancelAnimationFrame(frame);
  }, [onLoaderDrawingComplete]);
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
  useEffect(() => {
    const abort = new AbortController();
    fetch("/assets.json", { signal: abort.signal })
      .then((r) => {
        if (!r.ok) throw Error("Unavailable");
        return r.json();
      })
      .then((v) => setAssets(parseAssets(v)))
      .catch((e) => {
        if (e.name !== "AbortError")
          setFailure("Approved artwork configuration could not be loaded.");
      });
    return () => abort.abort();
  }, []);
  useEffect(() => {
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenu(false);
        setInspect(false);
      }
    };
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, []);
  const openReader = () => {
    reader.current?.showModal();
    setReading(true);
  };
  const links = [
    ["story", "The story"],
    ["preface", "Preface"],
    ["author", "Thami Dish"],
    ["copy", "The book"],
  ];
  return (
    <div
      className="editorial-preview"
      data-active-chapter={chapter}
      data-hero-pinned={hero.pinned}
      data-inspecting={inspect && chapter === "copy"}
    >
      <CinematicLoader onDrawingComplete={onLoaderDrawingComplete} />
      <header className="ed-header">
        <a className="ed-wordmark" href="#arrival">
          THAMI DISH<span>MY GAYOGRAPHY</span>
        </a>
        <button
          className="ed-menu-toggle"
          aria-expanded={menu}
          aria-controls="editorial-navigation"
          onClick={() => setMenu(!menu)}
        >
          {menu ? "Close index" : "Index +"}
        </button>
        <nav
          id="editorial-navigation"
          aria-label="Editorial chapters"
          data-open={menu}
        >
          {links.map(([id, label]) => (
            <a
              key={id}
              href={`#${id}`}
              aria-current={chapter === id ? "location" : undefined}
              onClick={() => {
                setMenu(false);
                setInspect(false);
              }}
            >
              {label}
            </a>
          ))}
        </nav>
      </header>
      <div
        className={`editorial-world ${chapter === "copy" && inspect ? "is-interactive" : ""}`}
        aria-label="Continuous three-dimensional book journey"
      >
        {loaderDrawingComplete &&
          (webglUnavailable ? (
            <StaticArtworkFallback cover={cover.image} />
          ) : (
            <Suspense
              fallback={
                <p className="ed-world-loading" role="status">
                  Preparing the book…
                </p>
              }
            >
              <World
                textMotion={textMotion}
                motion={motion}
                chapter={chapter}
                reduced={reduced}
                cover={cover.image}
                back={back.image}
                spine={spine.image}
                dimensions={dimensions}
                view={view}
                reset={reset}
                interactive={inspect}
                paused={reading}
              />
            </Suspense>
          ))}
      </div>
      <main id="main" className="editorial-document">
        <section
          id="arrival"
          className="ed-section ed-arrival"
          aria-labelledby="arrival-title"
        >
          <div className="ed-hero-stage">
            <h1
              aria-label="My Gayography"
              id="arrival-title"
              className="ed-title"
              data-ed-parallax
            >
              <span className="ed-my">MY</span>
              <span className="ed-gayography">GAYOGRAPHY</span>
            </h1>
            <button
              className="ed-hero-reveal"
              aria-pressed={hero.pinned}
              onClick={hero.toggle}
              onFocus={hero.focus}
              onBlur={hero.blur}
            >
              {hero.pinned
                ? "Restore layered title"
                : "Reveal title behind book"}
              <span aria-hidden="true"> ↗</span>
            </button>
            <div className="ed-hero-caption">
              <p className="ed-kicker">LOVE LETTERS TO MY QUEERS.</p>
              <p>
                Every life has a geography.
                <br />
                This is mine.
              </p>
            </div>
            <p className="ed-hero-aside">
              The geography
              <br />
              <em>of becoming.</em>
            </p>
            <a href="#story" className="ed-scroll">
              SCROLL TO BECOME <span aria-hidden="true">↓</span>
            </a>
          </div>
        </section>
        <section
          id="story"
          className="ed-section ed-story"
          aria-labelledby="story-title"
        >
          <div className="ed-story-frame ed-story-right">
            <div className="ed-copy">
              <p className="ed-kicker">01 / THE STORY</p>
              <h2 id="story-title">A Love Letter to My Queers</h2>
              <p className="ed-lead">
                An exploration of identity, belonging and the courage to become.
              </p>
              {content.about.slice(0, 2).map((p) => (
                <p key={p}>{p}</p>
              ))}
            </div>
          </div>
          <div className="ed-story-frame ed-story-left">
            <div className="ed-copy">
              <p className="ed-kicker">BEYOND EXPECTATION</p>
              <p className="ed-large-quote">
                The courage
                <br />
                to <em>exist.</em>
              </p>
              {content.about.slice(2, 4).map((p) => (
                <p key={p}>{p}</p>
              ))}
            </div>
          </div>
          <div className="ed-story-frame ed-story-right ed-story-final">
            <div className="ed-copy">
              <p className="ed-kicker">A CONVERSATION ABOUT HUMANITY</p>
              {content.about.slice(4).map((p) => (
                <p className="ed-lead" key={p}>
                  {p}
                </p>
              ))}
            </div>
          </div>
        </section>
        <section
          id="human"
          className="ed-section ed-human"
          aria-labelledby="human-title"
        >
          <div className="ed-human-stage">
            <p className="ed-human-intro">
              Ultimately, My Gayography is not simply
              <br />a story about being gay.
            </p>
            <h2 id="human-title" className="ed-human-type" data-ed-parallax>
              HUMAN
            </h2>
            <p className="ed-human-outro">
              It is a story about
              <br />
              <em>being human.</em>
            </p>
          </div>
        </section>
        <section
          id="becoming"
          className="ed-section ed-becoming"
          aria-labelledby="becoming-title"
        >
          <div className="ed-becoming-intro">
            <p className="ed-kicker">03 / THE GEOGRAPHY</p>
            <h2 id="becoming-title">
              The geography
              <br />
              <em>of becoming.</em>
            </h2>
          </div>
          <div className="ed-territories" aria-label="Territories of becoming">
            <span className="ed-identity" data-ed-parallax>
              IDENTITY
            </span>
            <span className="ed-love" data-ed-parallax>
              Love
            </span>
            <span className="ed-belonging">BELONGING</span>
            <span className="ed-vulnerability">Vulnerability</span>
            <span className="ed-courage" data-ed-parallax>
              COURAGE
            </span>
            <span className="ed-freedom">Freedom.</span>
          </div>
        </section>
        <section
          id="preface"
          className="ed-section ed-preface"
          aria-labelledby="preface-title"
        >
          <div className="ed-preface-intro">
            <p className="ed-kicker">04 / THE PREFACE</p>
            <h2 id="preface-title">
              There is a geography
              <br />
              to <em>every life.</em>
            </h2>
            <button className="ed-text-button" onClick={openReader}>
              <ControlWords text="Read the full Preface" />{" "}
              <span aria-hidden="true">↗</span>
            </button>
          </div>
          <div className="ed-preface-act ed-act-one">
            <p>
              A collection of places, people, experiences and moments that shape
              who we are, how we see ourselves and how we navigate the world
              around us.
            </p>
            <p className="ed-act-heading">
              Without
              <br />
              <em>a map.</em>
            </p>
          </div>
          <div className="ed-preface-act ed-act-two">
            <p className="ed-act-heading">
              A space
              <br />
              for <em>honesty.</em>
            </p>
            <p>
              A space where vulnerability is not weakness, where identity is not
              a limitation, and where the pursuit of authenticity is recognised
              as an act of courage.
            </p>
          </div>
          <p className="ed-this-is-mine" data-ed-parallax>
            This is <em>mine.</em>
          </p>
        </section>
        <section
          id="author"
          className="ed-section ed-author"
          aria-labelledby="author-title"
        >
          <h2
            id="author-title"
            className="ed-author-name"
            aria-label="Thami Dish"
          >
            <span data-ed-parallax>Thami</span>
            <span>Dish</span>
          </h2>
          {portrait.image && (
            <img
              className="ed-author-portrait"
              src={portrait.image.src}
              width={1024}
              height={1536}
              alt="Thami Dish in silver chainmail, smiling playfully, with photographed chrome hoops"
            />
          )}
          <p className="ed-author-caption">
            <span className="ed-author-subhead">BEHIND THE WORDS</span>
            <br />
            <span className="ed-author-subhead ed-author-signature">
              Thami Dish
            </span>
            <br />
            <span className="ed-author-bio">
              <em>Author of My Gayography.</em>
            </span>
          </p>
        </section>
        <section
          id="copy"
          className="ed-section ed-own-copy"
          aria-labelledby="copy-title"
        >
          <div className="ed-copy-product">
            <p className="ed-kicker">06 / THE BOOK</p>
            <h2 id="copy-title">
              Own your
              <br />
              <em>copy.</em>
            </h2>
            <p>
              My Gayography
              <br />
              <em>Love Letters to My Queers.</em>
              <br />
              By Thami Dish
            </p>
            <div
              className="ed-inspection-controls"
              aria-label="Book inspection views"
            >
              {(["front", "spine", "pages", "back"] as View[]).map((v) => (
                <button
                  key={v}
                  aria-pressed={view === v}
                  onClick={() => {
                    setView(v);
                    if (innerWidth < 700)
                      document.getElementById("copy")?.scrollIntoView({
                        behavior: reduced ? "instant" : "smooth",
                      });
                    setReset((n) => n + 1);
                  }}
                >
                  <ControlWords
                    text={
                      v === "pages"
                        ? "Page edges"
                        : v[0].toUpperCase() + v.slice(1)
                    }
                  />
                </button>
              ))}
              <button
                onClick={() => {
                  setView("three-quarter");
                  setReset((n) => n + 1);
                  setInspect(false);
                }}
              >
                <ControlWords text="Reset" />
              </button>
            </div>
            <button
              className="ed-text-button"
              aria-pressed={inspect}
              onClick={() => setInspect(!inspect)}
            >
              <ControlWords
                text={inspect ? "Exit book interaction" : "Inspect the book"}
              />{" "}
              <span aria-hidden="true">↗</span>
            </button>
            {inspect && (
              <p className="ed-inspection-note">
                Drag to rotate. Exit book interaction or press Escape to resume
                touch scrolling.
              </p>
            )}
            {import.meta.env.DEV && location.pathname.startsWith("/lab") && (
              <>
                <button className="ed-purchase" disabled>
                  Get your copy
                </button>
                <p className="ed-purchase-note">
                  Ordering information has not been supplied.
                </p>
              </>
            )}
          </div>
          <p className="ed-closing">
            Beyond the labels. Beyond the boundaries.
            <br />
            <em>We are all becoming.</em>
          </p>
        </section>
      </main>
      {(failure || cover.status === "error" || portrait.status === "error") && (
        <aside className="ed-asset-error" role="alert">
          {failure ||
            "An approved image could not be loaded. The complete editorial text remains available."}
          <button onClick={() => window.location.reload()}>
            Retry artwork
          </button>
        </aside>
      )}
      <dialog
        ref={reader}
        className="ed-reading-dialog"
        aria-labelledby="reader-title"
        onClose={() => setReading(false)}
      >
        <button
          className="ed-reader-close"
          onClick={() => reader.current?.close()}
        >
          Close reading mode ×
        </button>
        <p className="ed-kicker">LOVE LETTERS TO MY QUEERS</p>
        <h2 id="reader-title">Preface</h2>
        {content.preface.map((p, i) => (
          <p
            key={i}
            className={
              i === 0 ||
              p === "This book is a space for honesty." ||
              p === "This is mine."
                ? "ed-reader-emphasis"
                : undefined
            }
          >
            {p}
          </p>
        ))}
      </dialog>
      <footer className="ed-footer">
        <span>THAMI DISH</span>
        <span>MY GAYOGRAPHY</span>
        <a href="#arrival">Return to the beginning ↑</a>
        <span>
          Developed by{" "}
          <a href="https://www.locate.africa" target="_blank" rel="noopener">
            Bongani Nombamba
          </a>
        </span>
      </footer>
    </div>
  );
}
