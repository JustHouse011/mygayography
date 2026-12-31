import { describe, it, expect } from "vitest";
import {
  summarize,
  quantile,
  classifyRenderer,
  type FrameSample,
} from "../features/lab/review/profile";
const sample = (ms: number): FrameSample => ({
  ms,
  calls: 12,
  triangles: 20000,
  textures: 8,
  dpr: 1.5,
});
describe("sustained profile statistics", () => {
  it("uses total rendered time for average FPS and median instantaneous FPS for median FPS", () => {
    const r = summarize([10, 10, 100].map(sample));
    expect(r.averageFPS).toBe(25);
    expect(r.medianFPS).toBe(100);
    expect(r.elapsedMs).toBe(120);
    expect(r.frameTimeMs.p95).toBeCloseTo(91);
  });
  it("includes every frame exactly once in the distribution, including threshold boundaries", () => {
    const r = summarize([1, 8.333, 16.667, 33.333, 50, 100, 500].map(sample));
    expect(r.histogram.reduce((n, b) => n + b.frames, 0)).toBe(7);
    expect(r.histogram.at(-1)?.frames).toBe(2);
  });
  it("reports varying DPR and resource ranges instead of claiming a fixed tier", () => {
    const r = summarize([
      { ...sample(16), dpr: 0.8, calls: 8 },
      { ...sample(17), dpr: 1.75, calls: 20 },
    ]);
    expect(r.dpr).toEqual({ mean: 1.275, min: 0.8, max: 1.75 });
    expect(r.drawCalls.max).toBe(20);
  });
  it("rejects absent, zero and non-finite frame data", () => {
    for (const data of [[], [sample(0)], [sample(NaN)]])
      expect(() => summarize(data)).toThrow();
  });
  it("does not sort or mutate recorded raw timing samples", () => {
    const values = [100, 10, 20];
    expect(quantile(values, 0.5)).toBe(20);
    expect(values).toEqual([100, 10, 20]);
  });
  it("identifies software even when a renderer string also names a hardware vendor", () => {
    expect(classifyRenderer("ANGLE NVIDIA SwiftShader")).toBe("software");
    expect(classifyRenderer("Mesa llvmpipe")).toBe("software");
  });
  it("labels device names as hardware-reported, not proven acceleration", () => {
    expect(classifyRenderer("ANGLE Intel Iris Xe")).toBe("hardware-reported");
    expect(classifyRenderer("Apple M2")).toBe("hardware-reported");
  });
  it("retains unknown classification for masked or unavailable device information", () => {
    expect(classifyRenderer("WebKit WebGL")).toBe("unknown");
    expect(classifyRenderer("ANGLE")).toBe("unknown");
  });
});
