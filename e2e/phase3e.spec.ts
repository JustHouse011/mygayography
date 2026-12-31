import { test, expect } from "@playwright/test";

test("actual glyph masks conceal, assemble, settle and visibly exit inside the composition, then reverse", async ({
  page,
}) => {
  test.setTimeout(240000);
  await page.addInitScript(() => {
    let last = "";
    new MutationObserver(() => {
      const e = document.querySelector<HTMLElement>(".editorial-preview");
      if (e && e.dataset.arrivalState !== last) {
        last = e.dataset.arrivalState ?? "";
        document.documentElement.dataset.startupStates =
          (document.documentElement.dataset.startupStates ?? "") + last + ",";
      }
    }).observe(document, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ["data-arrival-state"],
    });
  });
  await page.goto("/");
  await expect(page.locator('canvas[data-cover="ready"]')).toHaveCount(1, {
    timeout: 90000,
  });
  await expect(page.locator(".editorial-preview")).toHaveAttribute(
    "data-arrival-state",
    "settled",
    { timeout: 60000 },
  );
  expect(
    await page.evaluate(() => document.documentElement.dataset.startupStates),
  ).not.toContain("static");
  const top = await page.locator("#human").evaluate((e) => e.offsetTop),
    h = await page.evaluate(() => innerHeight);
  const inks = page.locator("#human-title .ed-char-ink");
  const at = async (y: number) => {
    await page.evaluate((y) => scrollTo({ top: y, behavior: "instant" }), y);
    await page.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(resolve)),
        ),
    );
    await page.waitForTimeout(250);
    return inks.evaluateAll((es) =>
      es.map((e) => ({
        opacity: Number(getComputedStyle(e).opacity),
        transform: getComputedStyle(e).transform,
      })),
    );
  };
  const concealed = await at(top - h * 0.85);
  expect(concealed.length).toBe(5);
  expect(concealed.every((e) => e.opacity === 0)).toBe(true);
  const forming = await at(top - h * 0.35);
  expect(forming.some((e) => e.opacity > 0 && e.opacity < 1)).toBe(true);
  expect(new Set(forming.map((e) => e.opacity)).size).toBeGreaterThan(1);
  const settled = await at(top);
  expect(settled.every((e) => e.opacity === 1)).toBe(true);
  const exiting = await at(top + h * 0.5);
  expect(exiting.some((e) => e.opacity < 0.9)).toBe(true);
  const box = await page.locator("#human-title").boundingBox();
  expect(box!.y).toBeGreaterThan(0);
  expect(box!.y).toBeLessThan(h * 0.6);
  const reconstructed = await at(top);
  expect(reconstructed).toEqual(settled);
  await expect(page.locator("#human-title")).toHaveText("HUMAN");
  await expect(page.locator("canvas")).toHaveAttribute(
    "data-primary-textured",
    "true",
  );
  expect(await page.locator(".ed-copy .ed-line-mask").count()).toBeGreaterThan(
    10,
  );
  await page
    .getByRole("button", { name: /Read the full Preface/ })
    .click({ force: true });
  await expect(page.locator("dialog[open]")).toBeVisible();
  await expect(
    page.locator("dialog .ed-char-ink,dialog .ed-line-mask"),
  ).toHaveCount(0);
  await page.getByRole("button", { name: /Close reading mode/ }).click();
  await page.evaluate(() =>
    scrollTo({
      top: document.documentElement.scrollHeight - innerHeight,
      behavior: "instant",
    }),
  );
  await page.evaluate(
    () =>
      new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      ),
  );
  expect(
    await page
      .locator(".ed-footer .ed-char-ink")
      .evaluateAll((es) =>
        es.every((e) => getComputedStyle(e).opacity === "1"),
      ),
  ).toBe(true);
});
