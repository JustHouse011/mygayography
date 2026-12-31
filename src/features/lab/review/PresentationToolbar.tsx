import { useEffect, useState } from "react";
import { compositions, type Composition } from "../../../config/experience";
type Props = {
  composition: Composition;
  playing: boolean;
  reduced: boolean;
  autoTour: boolean;
  telemetry: boolean;
  metrics: string;
  profiling: boolean;
  onComposition: (c: Composition) => void;
  onPlay: () => void;
  onReplay: () => void;
  onTour: () => void;
  onTelemetry: () => void;
  onProfile: () => void;
  onExit: () => void;
};
export default function PresentationToolbar(p: Props) {
  const { onExit } = p;
  const [visible, setVisible] = useState(true);
  const [notice, setNotice] = useState("");
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 6500);
    return () => clearTimeout(timer);
  }, [notice]);
  useEffect(() => {
    const reveal = () => setVisible(true);
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !document.fullscreenElement) onExit();
      reveal();
    };
    window.addEventListener("pointermove", reveal);
    window.addEventListener("pointerdown", reveal);
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("pointermove", reveal);
      window.removeEventListener("pointerdown", reveal);
      window.removeEventListener("keydown", key);
    };
  }, [onExit]);
  useEffect(() => {
    // Touch users cannot hover to recover controls while a delayed tap is pending.
    if (
      !visible ||
      !p.playing ||
      window.matchMedia("(hover: none), (pointer: coarse)").matches
    )
      return;
    const timeout = setTimeout(() => setVisible(false), 5000);
    return () => clearTimeout(timeout);
  }, [visible, p.playing]);
  return (
    <>
      <div
        className={`presentation-toolbar ${visible ? "is-visible" : ""}`}
        role="toolbar"
        aria-label="Cinematic presentation controls"
      >
        <label>
          Composition
          <select
            aria-label="Presentation composition"
            value={p.composition}
            disabled={p.profiling}
            onChange={(e) => p.onComposition(e.target.value as Composition)}
          >
            {compositions.map((c) => (
              <option key={c.id} value={c.id}>
                {c.letter} — {c.name}
              </option>
            ))}
          </select>
        </label>
        <button onClick={p.onPlay} disabled={p.reduced}>
          {p.reduced
            ? "Reduced motion active"
            : p.playing
              ? "Pause presentation"
              : "Resume presentation"}
        </button>
        <button onClick={p.onReplay}>Replay</button>
        <button
          aria-pressed={p.autoTour}
          disabled={p.reduced || p.profiling}
          onClick={p.onTour}
        >
          Automatic tour
        </button>
        <button
          onClick={async () => {
            try {
              if (document.fullscreenElement) await document.exitFullscreen();
              else if (document.documentElement.requestFullscreen)
                await document.documentElement.requestFullscreen();
              else throw Error("Unavailable");
            } catch {
              setNotice(
                "Native full screen is unavailable. Full-viewport presentation remains active.",
              );
            }
          }}
        >
          Full screen
        </button>
        <button aria-pressed={p.telemetry} onClick={p.onTelemetry}>
          Telemetry
        </button>
        <button onClick={p.onProfile}>Profile</button>
        <button onClick={onExit}>Exit presentation</button>
        <button onClick={() => setVisible(false)}>Hide controls</button>
      </div>
      {!visible && (
        <button
          className="reveal-review"
          onClick={() => setVisible(true)}
          aria-label="Show presentation controls"
        >
          ⋯
        </button>
      )}
      {p.telemetry && (
        <output className="presentation-telemetry">{p.metrics}</output>
      )}
      {notice && (
        <p className="fullscreen-notice" role="status">
          {notice}
        </p>
      )}
    </>
  );
}
