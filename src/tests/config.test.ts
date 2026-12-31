import { describe, it, expect } from "vitest";
import { angles, book, views } from "../config/experience";
describe("inspection configuration", () => {
  it("provides a bounded camera composition for each accessible view", () => {
    for (const view of views) {
      expect(angles[view]).toHaveLength(3);
      expect(angles[view].every(Number.isFinite)).toBe(true);
    }
  });
  it("preserves a positive hardcover and page block", () => {
    expect(book.depth).toBeGreaterThan(0.08);
    expect(book.height).toBeGreaterThan(book.width);
  });
});
