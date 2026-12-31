import { useEffect, useRef } from "react";
import { addAfterEffect, useThree } from "@react-three/fiber";
import {
  readRenderer,
  summarize,
  type FrameSample,
  type ProfileRequest,
  type ProfileEvent,
} from "../../features/lab/review/profile";
export default function FrameProfiler({
  request,
  contextKey,
}: {
  request: ProfileRequest | null;
  contextKey: string;
}) {
  const { gl, size } = useThree();
  const seen = useRef<string | null>(null);
  useEffect(() => {
    if (!request || seen.current === request.id) return;
    seen.current = request.id;
    const start = performance.now();
    const startedAt = new Date().toISOString();
    const warmEnd = start + request.warmupSeconds * 1000;
    const samples: FrameSample[] = [];
    let previous: number | null = null;
    let measuredStart: number | null = null;
    let done = false;
    let emitted = 0;
    const emit = (detail: ProfileEvent) =>
      gl.domElement.dispatchEvent(
        new CustomEvent("lab-profile", { bubbles: true, detail }),
      );
    const interrupt = (message: string) => {
      if (done) return;
      done = true;
      emit({ status: "interrupted", progress: 0, message });
    };
    const visible = () => {
      if (document.hidden)
        interrupt(
          "Tab became hidden; run discarded. Keep this browser tab visible.",
        );
    };
    const lost = () => interrupt("WebGL context was lost; run discarded.");
    document.addEventListener("visibilitychange", visible);
    gl.domElement.addEventListener("webglcontextlost", lost);
    emit({ status: "warming", progress: 0 });
    const unsubscribe = addAfterEffect(() => {
      if (done) return;
      const now = performance.now();
      if (now < warmEnd) {
        if (now - emitted > 250) {
          emit({
            status: "warming",
            progress: (now - start) / (warmEnd - start),
          });
          emitted = now;
        }
        return;
      }
      if (measuredStart === null) {
        measuredStart = now;
        previous = now;
        emit({ status: "measuring", progress: 0 });
        return;
      }
      const ms = now - previous!;
      previous = now;
      if (ms > 0)
        samples.push({
          ms,
          calls: gl.info.render.calls,
          triangles: gl.info.render.triangles,
          textures: gl.info.memory.textures,
          dpr: gl.getPixelRatio(),
        });
      const progress = (now - measuredStart) / (request.seconds * 1000);
      if (progress >= 1 && samples.length) {
        done = true;
        emit({
          status: "complete",
          progress: 1,
          result: {
            ...summarize(samples),
            request,
            renderer: readRenderer(gl.getContext()),
            startedAt,
            viewport: { width: size.width, height: size.height },
            frameTimesMs: samples.map((s) => s.ms),
            limitations: [
              "Rendered-frame wall times include browser scheduling and CPU work; not isolated GPU timings.",
              "Frame telemetry itself has a small overhead. Texture count is not GPU memory in bytes.",
              "Hardware-reported device strings do not independently prove acceleration.",
              "Adaptive DPR changes are retained in the result; compare like-for-like quality and viewport.",
            ],
          },
        });
      } else if (now - emitted > 250) {
        emit({ status: "measuring", progress: Math.min(progress, 1) });
        emitted = now;
      }
    });
    return () => {
      unsubscribe();
      document.removeEventListener("visibilitychange", visible);
      gl.domElement.removeEventListener("webglcontextlost", lost);
      interrupt(
        "Run interrupted by a composition, quality, viewport or review-state change.",
      );
    };
  }, [request, contextKey, gl, size.width, size.height]);
  return null;
}
