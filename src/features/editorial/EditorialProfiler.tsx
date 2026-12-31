import { useEffect } from "react";
import { addAfterEffect, useThree } from "@react-three/fiber";
import {
  readRenderer,
  summarize,
  type FrameSample,
} from "../lab/review/profile";

/** Development-only event API; never installs a production overlay or navigation. */
export function EditorialProfiler() {
  const { gl } = useThree();
  useEffect(() => {
    let request: {
      seconds: number;
      chapter: string;
      start: number;
      previous: number;
      samples: FrameSample[];
    } | null = null;
    const start = (event: Event) => {
      const seconds = Number((event as CustomEvent).detail?.seconds ?? 30);
      request = {
        seconds: Math.max(10, Math.min(120, seconds)),
        chapter: gl.domElement.dataset.editorialChapter ?? "arrival",
        start: performance.now(),
        previous: 0,
        samples: [],
      };
    };
    const visibility = () => {
      if (document.hidden && request) {
        request = null;
        window.dispatchEvent(
          new CustomEvent("editorial-profile-result", {
            detail: { interrupted: true, reason: "Tab became hidden." },
          }),
        );
      }
    };
    const stop = addAfterEffect(() => {
      if (!request) return;
      const now = performance.now();
      if (
        document.hidden ||
        gl.getContext().isContextLost() ||
        gl.domElement.dataset.editorialChapter !== request.chapter
      ) {
        window.dispatchEvent(
          new CustomEvent("editorial-profile-result", {
            detail: {
              interrupted: true,
              reason: "Visibility, context or chapter changed.",
            },
          }),
        );
        request = null;
        return;
      }
      if (now - request.start < 2000) {
        request.previous = now;
        return;
      }
      if (request.previous)
        request.samples.push({
          ms: now - request.previous,
          calls: gl.info.render.calls,
          triangles: gl.info.render.triangles,
          textures: gl.info.memory.textures,
          dpr: gl.getPixelRatio(),
        });
      request.previous = now;
      if (
        now - request.start >= (request.seconds + 2) * 1000 &&
        request.samples.length
      ) {
        const result = {
          ...summarize(request.samples),
          chapter: request.chapter,
          geometryCount: gl.info.memory.geometries,
          activeParticles:
            Number(gl.domElement.dataset.glitterPoints ?? 0) +
            Number(gl.domElement.dataset.trailParticles ?? 0),
          glyphParticles: Number(gl.domElement.dataset.glitterPoints ?? 0),
          wakeParticles: Number(gl.domElement.dataset.trailParticles ?? 0),
          trailEchoes: Number(gl.domElement.dataset.trailEchoes ?? 0),
          trailVertices: Number(gl.domElement.dataset.trailVertices ?? 0),
          renderer: readRenderer(gl.getContext()),
          quality:
            gl.getPixelRatio() < 1
              ? "adaptive"
              : innerWidth < 700
                ? "mobile"
                : "desktop",
          viewport: { width: innerWidth, height: innerHeight },
          frameTimesMs: request.samples.map((s) => s.ms),
          limitations: [
            "Browser-rendered frame intervals, not GPU timer queries.",
            "Draw counts describe the final render pass; environment/shadow passes may add work.",
            "Software rendering does not establish physical-device performance.",
          ],
        };
        request = null;
        window.dispatchEvent(
          new CustomEvent("editorial-profile-result", { detail: result }),
        );
      }
    });
    window.addEventListener("editorial-profile-request", start);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      request = null;
      stop();
      window.removeEventListener("editorial-profile-request", start);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [gl]);
  return null;
}
