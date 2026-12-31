import { useEffect, useRef, useCallback } from "react";
import {
  compositions,
  type Composition,
  type View,
} from "../../../config/experience";
export type ReviewMotion = { enabled: boolean; time: { current: number } };
export function useReviewPlayback({
  enabled,
  playing,
  reduced,
  autoTour,
  profiling,
  composition,
  onComposition,
  onView,
}: {
  enabled: boolean;
  playing: boolean;
  reduced: boolean;
  autoTour: boolean;
  profiling: boolean;
  composition: Composition;
  onComposition: (id: Composition) => void;
  onView: (view: View) => void;
}) {
  const time = useRef(0);
  const chapterTime = useRef(0);
  const inspectionStep = useRef(-1);
  useEffect(() => {
    chapterTime.current = 0;
    inspectionStep.current = -1;
  }, [composition]);
  useEffect(() => {
    if (!enabled || !playing || reduced) return;
    let last = performance.now();
    let id = 0;
    const tick = (now: number) => {
      const delta = document.hidden ? 0 : Math.min((now - last) / 1000, 0.5);
      last = now;
      time.current += delta;
      chapterTime.current += delta;
      if (composition === "inspection" && !profiling) {
        const views: View[] = [
          "front",
          "spine",
          "pages",
          "back",
          "three-quarter",
        ];
        const step = Math.min(4, Math.floor(chapterTime.current / 5));
        if (step !== inspectionStep.current) {
          inspectionStep.current = step;
          onView(views[step]);
        }
      }
      if (autoTour && chapterTime.current >= 26) {
        chapterTime.current = 0;
        const index = compositions.findIndex((c) => c.id === composition);
        onComposition(compositions[(index + 1) % compositions.length].id);
      }
      id = requestAnimationFrame(tick);
    };
    const visibility = () => {
      last = performance.now();
    };
    document.addEventListener("visibilitychange", visibility);
    id = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(id);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [
    enabled,
    playing,
    reduced,
    autoTour,
    profiling,
    composition,
    onComposition,
    onView,
  ]);
  const replay = useCallback(() => {
    time.current = 0;
    chapterTime.current = 0;
    inspectionStep.current = -1;
  }, []);
  return { time, replay };
}
