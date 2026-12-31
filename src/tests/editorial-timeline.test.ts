import { describe, it, expect } from "vitest";
import {
  chapterIds,
  makeKeyframes,
  samplePose,
  type Chapter,
} from "../features/editorial/timeline";
import content from "../content/editorial.json";
const tops = Object.fromEntries(
  chapterIds.map((id, i) => [id, i * 1000]),
) as Record<Chapter, number>;
const heights = Object.fromEntries(
  chapterIds.map((id) => [id, 1000]),
) as Record<Chapter, number>;
describe("reversible editorial choreography", () => {
  it("returns identical transforms when revisiting any scroll position in either direction", () => {
    const keys = makeKeyframes(tops, heights, false);
    const points = [0, 500, 1100, 1700, 2500, 3500, 4250, 5000, 6000];
    const forward = points.map((y) => samplePose(y, keys));
    expect(
      [...points]
        .reverse()
        .map((y) => samplePose(y, keys))
        .reverse(),
    ).toEqual(forward);
  });
  it("keeps the cover closed at the beginning and showroom and opens it during the Preface", () => {
    const keys = makeKeyframes(tops, heights, false);
    expect(samplePose(0, keys).open).toBe(0);
    expect(samplePose(tops.preface + 400, keys).open).toBe(1);
    expect(samplePose(tops.copy, keys).open).toBe(0);
  });
  it("recomposes mobile framing while preserving opening and all finite transforms", () => {
    const desktop = makeKeyframes(tops, heights, false);
    const mobile = makeKeyframes(tops, heights, true);
    expect(mobile[1].pose.x).not.toBe(desktop[1].pose.x);
    for (const key of mobile)
      expect(Object.values(key.pose).every(Number.isFinite)).toBe(true);
  });
  it("clamps outside the sequence and never mutates its keyframe atlas", () => {
    const keys = makeKeyframes(tops, heights, false);
    const before = JSON.stringify(keys);
    expect(samplePose(-10, keys)).toEqual(keys[0].pose);
    expect(samplePose(1e6, keys)).toEqual(keys.at(-1)?.pose);
    expect(JSON.stringify(keys)).toBe(before);
  });
  it("retains all supplied editorial paragraphs and signature independently from WebGL", () => {
    expect(content.about).toHaveLength(6);
    expect(content.preface).toHaveLength(16);
    expect(content.preface[0]).toBe("There is a geography to every life.");
    expect(content.preface.at(-2)).toBe("This is mine.");
    expect(content.preface.at(-1)).toBe("Thami Dish");
  });
});
