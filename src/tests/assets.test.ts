import { describe, it, expect } from "vitest";
import { bookDimensions, parseAssets } from "../config/experience";
import { imageTexture } from "../experience/materials/textures";
import { SRGBColorSpace } from "three";
import assets from "../../public/assets.json";
describe("approved asset fidelity", () => {
  it("derives physical front proportions from the supplied image", () => {
    const d = bookDimensions(1024, 1536);
    expect(d.width / d.height).toBeCloseTo(2 / 3, 12);
    expect(d.depth).toBe(0.32);
  });
  it("supports provisional physical dimensions without changing artwork ratio", () => {
    const d = bookDimensions(1024, 1536, { width: 1, height: 3.3, depth: 0.4 });
    expect(d.width).toBeCloseTo(2.2, 12);
    expect(d.height).toBe(3.3);
    expect(d.depth).toBe(0.4);
  });
  it("rejects invalid dimensions and configuration", () => {
    expect(() => bookDimensions(0, 1536)).toThrow();
    expect(() =>
      parseAssets({ ...assets, book: { height: 3, depth: -1 } }),
    ).toThrow();
    expect(() => parseAssets({ ...assets, portrait: 32 })).toThrow();
  });
  it("accepts configured approved local artwork", () => {
    expect(parseAssets(assets).frontCover).toContain(
      "my-gayography-cover.webp",
    );
    expect(parseAssets(assets).portrait).toContain(
      "thami-dish-chainmail-portrait.webp",
    );
  });
  it("uses complete UV range, upright HTML image orientation and sRGB", () => {
    const t = imageTexture(new Image());
    expect(t.colorSpace).toBe(SRGBColorSpace);
    expect(t.flipY).toBe(true);
    expect(t.repeat.toArray()).toEqual([1, 1]);
    expect(t.offset.toArray()).toEqual([0, 0]);
    expect(t.rotation).toBe(0);
    t.dispose();
  });
});
