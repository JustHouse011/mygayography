import { test, expect } from "@playwright/test";

test("cinematic loader waits for assets, lifts once, and restores scrolling", async ({
  page,
  context,
}) => {
  test.setTimeout(120000);
  await context.clearCookies();
  await page.addInitScript(() =>
    sessionStorage.removeItem("mygayography-loader-seen"),
  );

  const client = await context.newCDPSession(page);
  await client.send("Network.enable");
  await client.send("Network.emulateNetworkConditions", {
    offline: false,
    latency: 120,
    downloadThroughput: 1_500_000,
    uploadThroughput: 750_000,
  });

  await page.goto("/");
  await expect(page.locator("#mg-cinematic-loader")).toBeVisible();
  const loaderShownAt = Date.now();
  await expect(page.locator("#mg-cinematic-loader")).toContainText("Loading");
  await expect(page.locator(".mg-loader-title")).toHaveText("Thami Dish");
  await expect(page.locator(".mg-loader-drawing svg path")).toHaveCount(12);
  expect(
    await page
      .locator("#mg-cinematic-loader")
      .evaluate((loader) => loader.classList.contains("is-drawing")),
  ).toBe(true);
  await expect(page.locator("#mg-cinematic-loader")).toHaveCount(0, {
    timeout: 30000,
  });
  expect(Date.now() - loaderShownAt).toBeGreaterThanOrEqual(3500);
  expect(
    await page.evaluate(
      () => getComputedStyle(document.documentElement).overflow,
    ),
  ).not.toBe("hidden");
  await expect(page.locator("canvas[data-cover='ready']")).toHaveCount(1, {
    timeout: 30000,
  });

  await expect(page.locator(".editorial-preview")).toHaveAttribute(
    "data-arrival-state",
    "settled",
  );
});

test("WebGL failure enters the readable fallback and releases scrolling", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      if (typeof type === "string" && type.startsWith("webgl")) return null;
      return original.call(this, type, ...args);
    } as typeof HTMLCanvasElement.prototype.getContext;
  });
  await page.goto("/");
  await expect(page.locator(".ed-static-artwork")).toBeVisible({
    timeout: 15000,
  });
  await expect(page.locator("#mg-cinematic-loader")).toHaveCount(0, {
    timeout: 3000,
  });
  expect(
    await page.evaluate(
      () => getComputedStyle(document.documentElement).overflow,
    ),
  ).not.toBe("hidden");
});

test("repeat visit uses the short fade and reduced motion stays static", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => {
    sessionStorage.setItem("mygayography-loader-seen", "1");
  });
  await page.goto("/");
  await expect(page.locator("#mg-cinematic-loader")).toBeVisible({
    timeout: 5000,
  });
  await expect(page.locator(".mg-loader-drawing svg path").first()).toHaveCSS(
    "stroke-dashoffset",
    "0px",
  );
  await expect(page.locator("#mg-cinematic-loader")).toHaveCount(0, {
    timeout: 10000,
  });
  await expect(page.locator("canvas[data-cover='ready']")).toHaveCount(1, {
    timeout: 30000,
  });
});
