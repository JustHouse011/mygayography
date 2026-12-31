import { renderHook, act, cleanup } from "@testing-library/react";
import { it, expect, vi, beforeEach, afterEach } from "vitest";
import { useReviewPlayback } from "../features/lab/review/useReviewPlayback";
let now = 0;
let next = 0;
const callbacks = new Map<number, FrameRequestCallback>();
beforeEach(() => {
  now = 0;
  next = 0;
  callbacks.clear();
  vi.spyOn(performance, "now").mockImplementation(() => now);
  vi.spyOn(document, "hidden", "get").mockReturnValue(false);
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
    callbacks.set(++next, callback);
    return next;
  });
  vi.stubGlobal("cancelAnimationFrame", (id: number) => callbacks.delete(id));
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
function advance(seconds: number) {
  act(() => {
    for (let i = 0; i < seconds * 4; i++) {
      now += 250;
      const pending = [...callbacks.values()];
      callbacks.clear();
      pending.forEach((cb) => cb(now));
    }
  });
}
const defaults = () => ({
  enabled: true,
  playing: true,
  reduced: false,
  autoTour: true,
  profiling: false,
  composition: "hero" as const,
  onComposition: vi.fn(),
  onView: vi.fn(),
});
it("advances the five-composition tour only while playing and cancels its animation callback", () => {
  const props = defaults();
  const { result, rerender, unmount } = renderHook(
    (p) => useReviewPlayback(p),
    { initialProps: props },
  );
  advance(26);
  expect(props.onComposition).toHaveBeenCalledWith("exhibition");
  rerender({ ...props, playing: false });
  const paused = result.current.time.current;
  advance(5);
  expect(result.current.time.current).toBe(paused);
  expect(callbacks.size).toBe(0);
  rerender(props);
  advance(1);
  expect(result.current.time.current).toBeGreaterThan(paused);
  act(() => result.current.replay());
  expect(result.current.time.current).toBe(0);
  unmount();
  expect(callbacks.size).toBe(0);
});
it("disables automatic camera/tour timing for reduced motion", () => {
  const props = { ...defaults(), reduced: true };
  const { result } = renderHook(() => useReviewPlayback(props));
  advance(30);
  expect(result.current.time.current).toBe(0);
  expect(props.onComposition).not.toHaveBeenCalled();
});
it("sequences inspection surfaces but holds the selected surface while profiling", () => {
  const props = {
    ...defaults(),
    composition: "inspection" as const,
    autoTour: false,
  };
  const { rerender } = renderHook((p) => useReviewPlayback(p), {
    initialProps: props,
  });
  advance(1);
  expect(props.onView).toHaveBeenLastCalledWith("front");
  advance(5);
  expect(props.onView).toHaveBeenLastCalledWith("spine");
  props.onView.mockClear();
  rerender({ ...props, profiling: true });
  advance(15);
  expect(props.onView).not.toHaveBeenCalled();
  expect(props.onComposition).not.toHaveBeenCalled();
});
