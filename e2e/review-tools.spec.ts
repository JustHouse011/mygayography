import { test, expect, type Page } from "@playwright/test";
import { mkdir, readFile } from "node:fs/promises";
async function reveal(page: Page) {
  await page.mouse.move(5, 5);
  await page.keyboard.press("Shift");
}
test("cinematic presentation preserves the canvas, supports manual views, pause, replay and fullscreen fallback", async ({
  page,
}, info) => {
  await page.goto("/lab?mode=presentation");
  const canvas = page.locator("canvas");
  await expect(canvas).toHaveAttribute("data-ready", "true", {
    timeout: 60000,
  });
  await expect(page.locator(".control-section")).toBeHidden();
  expect(
    await page
      .locator(".stage")
      .evaluate(
        (e) => Math.abs(e.getBoundingClientRect().height - innerHeight) < 2,
      ),
  ).toBe(true);
  await canvas.evaluate((c) =>
    c.setAttribute("data-review-identity", "persistent"),
  );
  await reveal(page);
  await page.getByLabel("Presentation composition").selectOption("portrait");
  await expect(page.locator(".portrait-artwork")).toBeVisible();
  await reveal(page);
  await page.getByLabel("Presentation composition").selectOption("inspection");
  await expect(canvas).toHaveAttribute("data-view", "front", {
    timeout: 30000,
  });
  await expect(canvas).toHaveAttribute("data-review-identity", "persistent");
  await reveal(page);
  await page
    .getByRole("button", { name: "Pause presentation", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Resume presentation" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Resume presentation" }).click();
  await reveal(page);
  await page.getByRole("button", { name: "Automatic tour" }).click();
  await page.getByRole("button", { name: "Replay", exact: true }).click();
  await expect(canvas).toHaveAttribute("data-composition", "hero");
  await page.evaluate(() => {
    HTMLElement.prototype.requestFullscreen = async () => {
      throw Error("Unavailable in test browser");
    };
  });
  await reveal(page);
  await page.getByRole("button", { name: "Full screen", exact: true }).click();
  await expect(
    page.getByText("Native full screen is unavailable.", { exact: false }),
  ).toBeVisible();
  await mkdir("docs/previews/review-tools", { recursive: true });
  await page.screenshot({
    path: `docs/previews/review-tools/${info.project.name}-presentation.png`,
  });
  await page.getByRole("button", { name: "Exit presentation" }).click();
  await expect(page.locator(".control-section")).toBeVisible();
});
test("reduced-motion presentation remains manually reviewable and Escape exits", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/lab?mode=presentation");
  await expect(
    page.getByRole("button", { name: "Reduced motion active", exact: true }),
  ).toBeDisabled();
  await expect(
    page.getByRole("button", { name: "Automatic tour" }),
  ).toBeDisabled();
  await page.getByLabel("Presentation composition").selectOption("geography");
  await expect(page.locator("canvas")).toHaveAttribute(
    "data-composition",
    "geography",
    { timeout: 60000 },
  );
  await page.keyboard.press("Escape");
  await expect(
    page.getByRole("button", { name: "Cinematic presentation", exact: true }),
  ).toBeVisible();
});
test("sustained local profile reports real frame samples, renderer classification and export", async ({
  page,
}, info) => {
  test.setTimeout(180000);
  await page.goto("/lab?mode=profile");
  await expect(page.locator("canvas")).toHaveAttribute("data-cover", "ready", {
    timeout: 60000,
  });
  await page.getByLabel("Profile interval").selectOption("10");
  await page.getByLabel("Profile warm-up").selectOption("3");
  await page.getByRole("button", { name: "Start sustained profile" }).click();
  await expect(page.getByTestId("profile-result")).toBeVisible({
    timeout: 60000,
  });
  await expect(page.getByTestId("profile-result")).toContainText(
    "95th-percentile frame time",
  );
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: /Export 1 profile/ }).click();
  const file = await download;
  await mkdir("docs/profiling", { recursive: true });
  const path = `docs/profiling/${info.project.name}-sustained-software.json`;
  await file.saveAs(path);
  const [result] = JSON.parse(await readFile(path, "utf-8"));
  expect(result.elapsedMs).toBeGreaterThanOrEqual(10000);
  expect(result.frames).toBe(result.frameTimesMs.length);
  expect(result.averageFPS).toBeGreaterThan(0);
  expect(
    result.histogram.reduce(
      (sum: number, b: { frames: number }) => sum + b.frames,
      0,
    ),
  ).toBe(result.frames);
  expect(["software", "unknown"]).toContain(result.renderer.classification);
  await page.screenshot({
    path: `docs/previews/review-tools/${info.project.name}-profile.png`,
  });
});
test("hidden-tab profile is discarded without a completed report", async ({
  page,
}) => {
  await page.goto("/lab?mode=profile");
  await expect(page.locator("canvas")).toHaveAttribute("data-ready", "true", {
    timeout: 60000,
  });
  await page.getByRole("button", { name: "Start sustained profile" }).click();
  await expect(
    page.getByRole("button", { name: "Stop profile" }),
  ).toBeEnabled();
  await page.evaluate(() => {
    Object.defineProperty(document, "hidden", {
      get: () => true,
      configurable: true,
    });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect(
    page.getByRole("region", { name: "Hardware profiling tools" }),
  ).toContainText("Profile interrupted");
  await expect(page.getByTestId("profile-result")).toHaveCount(0);
});
