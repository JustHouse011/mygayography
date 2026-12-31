import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { test, expect } from "@playwright/test";
import expected from "../docs/phase-3d-preservation.json" with { type: "json" };
test("preserves original hardcover implementation, cover and both approved portraits byte-for-byte", () => {
  for (const [path, digest] of Object.entries(expected))
    expect(
      createHash("sha256").update(readFileSync(path)).digest("hex"),
      path,
    ).toBe(digest);
});
