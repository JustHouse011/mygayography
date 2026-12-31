import { useEffect, useState, useRef } from "react";
import { compositions, type Composition } from "../../../config/experience";
import {
  type ProfileRequest,
  type ProfileResult,
  type ProfileEvent,
} from "./profile";
type Props = {
  open: boolean;
  composition: Composition;
  quality: string;
  reduced: boolean;
  request: ProfileRequest | null;
  onRequest: (request: ProfileRequest | null) => void;
  onComposition: (id: Composition) => void;
  onStart: () => void;
  onClose: () => void;
};
export default function ProfilePanel(p: Props) {
  const { onRequest } = p;
  const panel = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!p.open) return;
    const prior = document.activeElement as HTMLElement | null;
    panel.current?.focus();
    return () => {
      if (prior?.isConnected && prior !== document.body) prior.focus();
    };
  }, [p.open]);
  const [seconds, setSeconds] = useState(30);
  const [warmup, setWarmup] = useState(5);
  const [event, setEvent] = useState<ProfileEvent | null>(null);
  const [results, setResults] = useState<ProfileResult[]>([]);
  useEffect(() => {
    const receive = (e: Event) => {
      const detail = (e as CustomEvent<ProfileEvent>).detail;
      setEvent(detail);
      if (detail.status === "complete" && detail.result) {
        setResults((old) => [detail.result!, ...old]);
        onRequest(null);
      } else if (detail.status === "interrupted") onRequest(null);
    };
    document.addEventListener("lab-profile", receive);
    return () => document.removeEventListener("lab-profile", receive);
  }, [onRequest]);
  useEffect(() => {
    if (!p.request) return;
    const watchdog = window.setTimeout(
      () => {
        onRequest(null);
        setEvent({
          status: "interrupted",
          progress: 0,
          message:
            "No complete rendered-frame interval received. Check WebGL and keep the tab visible, then retry.",
        });
      },
      (p.request.seconds + p.request.warmupSeconds + 20) * 1000,
    );
    return () => clearTimeout(watchdog);
  }, [p.request, onRequest]);
  const result = results[0];
  const download = () => {
    const blob = new Blob([JSON.stringify(results, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "my-gayography-render-profiles.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return (
    <section
      ref={panel}
      tabIndex={-1}
      className="profile-panel"
      hidden={!p.open}
      aria-label="Hardware profiling tools"
    >
      <header>
        <h2>Hardware profiling</h2>
        <button onClick={p.onClose} aria-label="Close profiling tools">
          ×
        </button>
      </header>
      <p>
        Use your normal local browser. Results identify software,
        hardware-reported or unknown renderers; they do not assume acceleration.
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const canvas = document.querySelector('canvas[data-ready="true"]');
          if (!canvas || document.hidden) {
            setEvent({
              status: "interrupted",
              progress: 0,
              message:
                "3D is not ready or this tab is hidden. Restore the 3D view and retry.",
            });
            return;
          }
          p.onStart();
          setEvent({ status: "warming", progress: 0 });
          onRequest({
            id: crypto.randomUUID(),
            composition: p.composition,
            seconds,
            warmupSeconds: warmup,
            quality: p.quality,
            motion: p.reduced
              ? "reduced-motion static scene"
              : "animated scene",
          });
        }}
      >
        <label>
          Composition
          <select
            aria-label="Profile composition"
            value={p.composition}
            disabled={!!p.request}
            onChange={(e) => p.onComposition(e.target.value as Composition)}
          >
            {compositions.map((c) => (
              <option key={c.id} value={c.id}>
                {c.letter} — {c.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Measured interval
          <select
            aria-label="Profile interval"
            value={seconds}
            disabled={!!p.request}
            onChange={(e) => setSeconds(+e.target.value)}
          >
            {[10, 30, 60, 120].map((s) => (
              <option key={s} value={s}>
                {s} seconds
              </option>
            ))}
          </select>
        </label>
        <label>
          Warm-up
          <select
            aria-label="Profile warm-up"
            value={warmup}
            disabled={!!p.request}
            onChange={(e) => setWarmup(+e.target.value)}
          >
            {[3, 5, 10].map((s) => (
              <option key={s} value={s}>
                {s} seconds
              </option>
            ))}
          </select>
        </label>
        <p>
          Tier: {p.quality}. The selected composition stays independent;
          automatic touring stops. Changes to the view, quality, viewport,
          visibility or playback interrupt the run.
        </p>
        <div className="profile-actions">
          <button type="submit" disabled={!!p.request}>
            Start sustained profile
          </button>
          <button
            type="button"
            disabled={!p.request}
            onClick={() => {
              onRequest(null);
              setEvent({
                status: "interrupted",
                progress: 0,
                message: "Stopped by reviewer; no completed result saved.",
              });
            }}
          >
            Stop profile
          </button>
        </div>
      </form>
      <div role="status" aria-live="polite">
        {event && (
          <>
            <p>
              {event.status === "warming"
                ? "Warming up"
                : event.status === "measuring"
                  ? "Measuring rendered frames"
                  : event.status === "complete"
                    ? "Profile complete"
                    : "Profile interrupted"}
              {event.message && ` — ${event.message}`}
            </p>
            {p.request && (
              <progress
                aria-label="Profile progress"
                max={1}
                value={event.progress}
              />
            )}
          </>
        )}
      </div>
      {result && (
        <div className="profile-result" data-testid="profile-result">
          <h3>
            {result.request.composition} — {result.renderer.classification}
          </h3>
          <p>{result.renderer.unmaskedRenderer ?? result.renderer.renderer}</p>
          <dl>
            <dt>Average FPS</dt>
            <dd>{result.averageFPS.toFixed(2)}</dd>
            <dt>Median FPS</dt>
            <dd>{result.medianFPS.toFixed(2)}</dd>
            <dt>95th-percentile frame time</dt>
            <dd>{result.frameTimeMs.p95.toFixed(2)} ms</dd>
            <dt>Measured interval</dt>
            <dd>
              {(result.elapsedMs / 1000).toFixed(2)} s / {result.frames} frames
            </dd>
            <dt>Draw calls (mean / max)</dt>
            <dd>
              {result.drawCalls.mean.toFixed(1)} / {result.drawCalls.max}
            </dd>
            <dt>Triangles (mean / max)</dt>
            <dd>
              {result.triangles.mean.toFixed(0)} / {result.triangles.max}
            </dd>
            <dt>Textures (peak)</dt>
            <dd>{result.textureCount.max}</dd>
            <dt>Active DPR (min–max)</dt>
            <dd>
              {result.dpr.min}–{result.dpr.max}
            </dd>
            <dt>Rendering quality tier</dt>
            <dd>{result.request.quality}</dd>
          </dl>
          <table>
            <caption>Frame-time distribution</caption>
            <thead>
              <tr>
                <th scope="col">Frame time</th>
                <th scope="col">Frames</th>
                <th scope="col">Share</th>
              </tr>
            </thead>
            <tbody>
              {result.histogram.map((bin) => (
                <tr key={bin.fromMs}>
                  <th scope="row">
                    {bin.fromMs.toFixed(1)}–{bin.toMs?.toFixed(1) ?? "∞"} ms
                  </th>
                  <td>{bin.frames}</td>
                  <td>{((bin.frames / result.frames) * 100).toFixed(1)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
          <details>
            <summary>Renderer information and measurement limits</summary>
            <p>{result.renderer.note}</p>
            <p>
              {result.renderer.vendor} /{" "}
              {result.renderer.unmaskedVendor ?? "Unmasked vendor unavailable"}{" "}
              / {result.renderer.version}
            </p>
            <ul>
              {result.limitations.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          </details>
          <button onClick={download}>
            Export {results.length} profile{results.length === 1 ? "" : "s"} as
            JSON
          </button>
        </div>
      )}
    </section>
  );
}
