import { describe, expect, it } from "vitest";
import {
  smooth,
  textPhase,
  staggerProgress,
} from "../features/editorial/useEditorialTextMotion";
import { parseAssets } from "../config/experience";
import assets from "../../public/assets.json";
describe("reversible text choreography", () => {
  it("clamps and smoothly settles entrances", () => {
    expect(smooth(-1)).toBe(0);
    expect(smooth(2)).toBe(1);
    expect(textPhase(1000, 1100, 1000).dispersion).toBe(1);
    expect(textPhase(500, 600, 1000).dispersion).toBe(0);
  });
  it("disperses on exit and reconstructs at the same reverse position", () => {
    const exit = textPhase(-300, -200, 1000);
    expect(exit.exit).toBe(1);
    expect(textPhase(500, 600, 1000).dispersion).toBe(0);
    expect(textPhase(-300, -200, 1000)).toEqual(exit);
  });
  it("has no accumulated state after rapid direction changes", () => {
    const expected = textPhase(850, 950, 1000);
    for (let i = 0; i < 100; i++) {
      textPhase(-400, -300, 1000);
      textPhase(1400, 1500, 1000);
    }
    expect(textPhase(850, 950, 1000)).toEqual(expected);
  });
  it("conceals before arrival, settles for reading and exits while letters remain inside the viewport", () => {
    expect(textPhase(940, 1040, 1000).entrance).toBe(0);
    expect(textPhase(500, 650, 1000).dispersion).toBe(0);
    expect(textPhase(100, 250, 1000).exit).toBeGreaterThan(0.25);
    expect(textPhase(-40, 110, 1000).exit).toBe(1);
  });
  it("staggered groups emerge progressively and completely reconstruct", () => {
    expect(staggerProgress(0.4, 0)).toBeGreaterThan(staggerProgress(0.4, 1));
    expect(staggerProgress(0, 0.5)).toBe(0);
    expect(staggerProgress(1, 1)).toBe(1);
  });
  it("keeps the original and transparent portraits separately configured", () => {
    const value = parseAssets(assets);
    expect(value.transparentPortrait).toContain("transparent.webp");
    expect(value.portrait).toContain("chainmail-portrait.webp");
    expect(value.frontCover).toContain("my-gayography-cover.webp");
  });
  it("rejects an invalid transparent portrait path", () => {
    expect(() => parseAssets({ ...assets, transparentPortrait: 42 })).toThrow(
      "Invalid transparentPortrait",
    );
  });
});
