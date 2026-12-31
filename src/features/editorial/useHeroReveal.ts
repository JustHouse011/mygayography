import { useEffect, useState } from "react";
import type { TextMotionStore } from "./useEditorialTextMotion";
import type { Chapter } from "./timeline";
export function useHeroReveal(
  storeRef: { current: TextMotionStore },
  reduced: boolean,
  chapter: Chapter,
) {
  const [pinned, setPinned] = useState(false);
  const redraw = () => {
    window.dispatchEvent(new Event("editorial-invalidate"));
    window.dispatchEvent(new Event("editorial-hero-change"));
  };
  useEffect(() => {
    const state = storeRef.current.cinematic;
    const move = (event: PointerEvent) => {
      if (chapter !== "arrival" || reduced || event.pointerType !== "mouse")
        return;
      const r = state.heroRegion;
      const inside =
        !!r &&
        event.clientX > r[0] - 22 &&
        event.clientX < r[2] + 22 &&
        event.clientY > r[1] - 22 &&
        event.clientY < r[3] + 22;
      state.heroTarget = inside || state.heroPinned || state.heroFocus ? 1 : 0;
    };
    const leave = () => {
      state.heroTarget = state.heroPinned || state.heroFocus ? 1 : 0;
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        state.heroPinned = false;
        state.heroFocus = false;
        state.heroTarget = 0;
        setPinned(false);
        window.dispatchEvent(new Event("editorial-invalidate"));
      }
    };
    window.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("pointerleave", leave);
    window.addEventListener("keydown", escape);
    state.heroTarget =
      chapter === "arrival" && (state.heroPinned || state.heroFocus) ? 1 : 0;
    return () => {
      window.removeEventListener("pointermove", move);
      document.removeEventListener("pointerleave", leave);
      window.removeEventListener("keydown", escape);
      state.heroTarget = 0;
    };
  }, [storeRef, reduced, chapter]);
  return {
    pinned,
    toggle: () => {
      const state = storeRef.current.cinematic;
      state.heroPinned = !state.heroPinned;
      if (!state.heroPinned) state.heroFocus = false;
      state.heroTarget = state.heroPinned ? 1 : 0;
      setPinned(state.heroPinned);
      redraw();
    },
    focus: () => {
      storeRef.current.cinematic.heroFocus = true;
      storeRef.current.cinematic.heroTarget = 1;
      redraw();
    },
    blur: () => {
      storeRef.current.cinematic.heroFocus = false;
      storeRef.current.cinematic.heroTarget = storeRef.current.cinematic
        .heroPinned
        ? 1
        : 0;
      redraw();
    },
  };
}
