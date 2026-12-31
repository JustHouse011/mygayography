import { test, expect, type Page } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
import content from "../src/content/editorial.json" with { type: "json" };
async function go(page: Page, id: string, fraction = 0) {
  await page.evaluate(
    ({ id, fraction }) => {
      const element = document.getElementById(id)!;
      window.scrollTo({
        top:
          element.getBoundingClientRect().top +
          scrollY +
          element.offsetHeight * fraction,
        behavior: "instant",
      });
    },
    { id, fraction },
  );
  await expect(page.locator("canvas")).toHaveAttribute(
    "data-editorial-chapter",
    id,
    { timeout: 30000 },
  );
}
test("seven compositions, persistent book, opening pages, reverse scrolling and review captures", async ({
  page,
}, info) => {
  test.setTimeout(360000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/lab/editorial");
  const canvas = page.locator("canvas");
  await expect(canvas).toHaveAttribute("data-cover", "ready", {
    timeout: 60000,
  });
  await expect(page.locator(".editorial-preview")).toHaveAttribute(
    "data-arrival-state",
    "settled",
    { timeout: 60000 },
  );
  const identity = await canvas.getAttribute("data-book-instance");
  const initial = JSON.parse(
    (await canvas.getAttribute("data-editorial-pose"))!,
  );
  const observations = [];
  await mkdir("docs/previews/phase-2b", { recursive: true });
  for (const id of [
    "arrival",
    "story",
    "human",
    "becoming",
    "preface",
    "author",
    "copy",
  ]) {
    await go(page, id, id === "preface" ? 0.28 : 0);
    await expect(canvas).toHaveAttribute("data-book-instance", identity!);
    if (id === "preface")
      await expect
        .poll(async () => Number(await canvas.getAttribute("data-book-open")), {
          timeout: 30000,
        })
        .toBeGreaterThan(0.95);
    if (id === "copy")
      await expect
        .poll(async () => Number(await canvas.getAttribute("data-book-open")), {
          timeout: 30000,
        })
        .toBeLessThan(0.01);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    ).toBe(true);
    await page.screenshot({
      path: `docs/previews/phase-2b/${info.project.name}-${id}.png`,
    });
    observations.push({
      chapter: id,
      pose: JSON.parse((await canvas.getAttribute("data-editorial-pose"))!),
      metrics: JSON.parse(
        (await canvas.getAttribute("data-editorial-metrics")) ?? "null",
      ),
    });
  }
  for (const id of [
    "author",
    "preface",
    "becoming",
    "human",
    "story",
    "arrival",
  ])
    await go(page, id);
  await expect
    .poll(
      async () => {
        const pose = JSON.parse(
          (await canvas.getAttribute("data-editorial-pose"))!,
        );
        return Math.max(
          ...["x", "z", "scale", "rx", "ry", "rz", "open"].map((k) =>
            Math.abs(pose[k] - initial[k]),
          ),
        );
      },
      { timeout: 30000 },
    )
    .toBeLessThan(0.04);
  await expect(canvas).toHaveAttribute("data-book-instance", identity!);
  await writeFile(
    `docs/previews/phase-2b/${info.project.name}-observations.json`,
    JSON.stringify(
      {
        renderer: JSON.parse((await canvas.getAttribute("data-renderer"))!),
        observations,
      },
      null,
      2,
    ),
  );
  expect(errors).toEqual([]);
});
test("complete Preface reading, mobile index and book inspection remain accessible", async ({
  page,
}, info) => {
  await page.goto("/lab/editorial");
  await expect(page.locator("canvas")).toHaveAttribute("data-cover", "ready", {
    timeout: 60000,
  });
  if (info.project.name === "mobile") {
    await page.getByRole("button", { name: "Index +" }).click();
    await expect(
      page.getByRole("navigation", { name: "Editorial chapters" }),
    ).toBeVisible();
  }
  await page
    .getByRole("navigation", { name: "Editorial chapters" })
    .getByRole("link", { name: "Preface", exact: true })
    .click();
  await page.getByRole("button", { name: "Read the full Preface" }).click();
  const dialog = page.getByRole("dialog", { name: "Preface", exact: true });
  await expect(dialog).toBeVisible();
  for (const paragraph of content.preface)
    await expect(dialog).toContainText(paragraph);
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await go(page, "copy");
  await page.getByRole("button", { name: "Front", exact: true }).click();
  await expect
    .poll(
      async () =>
        Math.abs(
          JSON.parse(
            (await page.locator("canvas").getAttribute("data-editorial-pose"))!,
          ).ry,
        ),
      { timeout: 30000 },
    )
    .toBeLessThan(0.03);
  await expect(
    page.getByRole("button", { name: "Get your copy", exact: true }),
  ).toBeDisabled();
  await page
    .getByRole("button", { name: "Inspect the book", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Exit book interaction", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("Escape");
  await expect(
    page.getByRole("button", { name: "Inspect the book", exact: true }),
  ).toHaveAttribute("aria-pressed", "false");
});
test("reduced-motion and WebGL fallback retain the full editorial experience", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      type: string,
      ...args: unknown[]
    ) {
      if (type.includes("webgl")) return null;
      return Reflect.apply(original, this, [type, ...args]);
    } as typeof original;
  });
  await page.goto("/lab/editorial");
  await expect(
    page.getByRole("heading", { name: /MY.*GAYOGRAPHY/i }),
  ).toBeVisible();
  await expect(
    page.getByText("3D is unavailable.", { exact: false }),
  ).toBeVisible({ timeout: 60000 });
  for (const paragraph of content.about)
    await expect(
      page.getByText(paragraph, { exact: true }).first(),
    ).toBeAttached();
  await page.getByRole("button", { name: "Read the full Preface" }).click();
  await expect(page.getByRole("dialog")).toContainText(content.preface.at(-2)!);
});
