import { describe, it, expect } from "vitest";
import {
  chapterIds,
  makeKeyframes,
  samplePose,
  samplePoseInto,
  type Chapter,
} from "../features/editorial/timeline";
import { PlaneGeometry } from "three";
import { createBackPageGeometry } from "../experience/geometry/OpeningPages";
import content from "../content/editorial.json";
import placeholders from "../content/book-placeholders.json";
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
  it("stages the reversible chapter turns, page opening, author close, and final spin", () => {
    const keys = makeKeyframes(tops, heights, false);
    const at = (chapter: Chapter, fraction: number) =>
      samplePose(tops[chapter] + heights[chapter] * fraction, keys);
    expect(at("story", 0.38).ry).toBeCloseTo(Math.PI);
    expect(at("story", 0.48).ry).toBeCloseTo(Math.PI);
    expect(at("human", 0.48).rx).toBeCloseTo(Math.PI);
    expect(at("human", 0.82).rx).toBeCloseTo(Math.PI * 2);
    expect(at("human", 0.82).ry).toBeCloseTo(Math.PI * 2);
    expect(at("becoming", 0.1).open).toBeCloseTo(0.85);
    expect(at("becoming", 0.9).open).toBe(0);
    expect(at("preface", 0.26).open).toBe(1);
    expect(at("author", 0.7).open).toBe(0);
    expect(at("copy", 0.45).ry).toBeCloseTo(Math.PI * 4 - 0.5);
    expect(at("copy", 0.7).ry).toBeCloseTo(Math.PI * 4);
  });
  it("clamps outside the sequence and never mutates its keyframe atlas", () => {
    const keys = makeKeyframes(tops, heights, false);
    const before = JSON.stringify(keys);
    expect(samplePose(-10, keys)).toEqual(keys[0].pose);
    expect(samplePose(1e6, keys)).toEqual(keys.at(-1)?.pose);
    expect(JSON.stringify(keys)).toBe(before);
  });
  it("samples into a reusable pose object", () => {
    const keys = makeKeyframes(tops, heights, false);
    const target = { ...keys[0].pose };
    const result = samplePoseInto(tops.story + 450, keys, target);
    expect(result).toBe(target);
    expect(result.ry).toBeCloseTo(Math.PI);
  });
  it("retains all supplied editorial paragraphs and signature independently from WebGL", () => {
    expect(content.about).toHaveLength(6);
    expect(content.preface).toHaveLength(16);
    expect(content.preface[0]).toBe("There is a geography to every life.");
    expect(content.preface.at(-2)).toBe("This is mine.");
    expect(content.preface.at(-1)).toBe("Thami Dish");
  });
  it("keeps all replaceable lorem copy in the shared placeholder source", () => {
    expect(placeholders.backCover).toMatch(/^Lorem ipsum/i);
    expect(placeholders.insidePages).toHaveLength(17);
    expect(placeholders.insidePages.map((page) => page.type)).toEqual([
      "preface",
      "contents",
      "foreword",
      ...Array.from({ length: 14 }, () => "chapter"),
    ]);
    const chapters = placeholders.insidePages.slice(3);
    expect(
      chapters.map((page) =>
        "number" in page && "title" in page
          ? `${page.number}. ${page.title}`
          : "",
      ),
    ).toEqual([
      "1. Mgane Wanga, Nova?",
      "2. Love and Family and Love",
      "3. Hold onto the Bravery",
      "4. Africa’s Not for Sissies",
      "5. Falling in Love with Lebo Mathosa",
      "6. Eyes of Fear",
      "7. Change Begins with Me",
      "8. Alone in New York",
      "9. This Thing Called Friendship",
      "10. The Feathers",
      "11. The Rise and Rise of Us",
      "12. Twenty Six Months of Trauma",
      "13. Covidia",
      "14. Dear One",
    ]);
    expect(
      chapters.every(
        (page) =>
          "paragraphs" in page &&
          Array.isArray(page.paragraphs) &&
          page.paragraphs.length >= 2 &&
          page.paragraphs.length <= 3 &&
          page.paragraphs.every((paragraph) => /^Lorem ipsum/i.test(paragraph)),
      ),
    ).toBe(true);
    expect(placeholders.insidePages[1].entries).toHaveLength(15);
    expect(placeholders.insideBackCover.heading).toBe("Thank you");
    expect(Math.ceil((placeholders.insidePages.length - 1) / 2)).toBe(8);
  });
  it("rotates reverse-face UVs to keep page text upright and unmirrored", () => {
    const front = new PlaneGeometry(2, 3, 8, 4);
    const back = createBackPageGeometry(front);
    expect(back.attributes.position).toBe(front.attributes.position);
    for (let i = 0; i < front.attributes.uv.count; i++) {
      expect(back.attributes.uv.getX(i)).toBeCloseTo(
        1 - front.attributes.uv.getX(i),
      );
      expect(back.attributes.uv.getY(i)).toBeCloseTo(
        1 - front.attributes.uv.getY(i),
      );
    }
    back.dispose();
    front.dispose();
  });
});
