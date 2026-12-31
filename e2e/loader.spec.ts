import { test, expect } from "@playwright/test";

test("cinematic loader waits for assets, lifts once, and restores scrolling", async ({
  page,
  context,
}) => {
  test.setTimeout(120000);
  await context.clearCookies();
  await page.addInitScript(() => sessionStorage.removeItem("mygayography-loader-seen"));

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
  await expect(page.locator("#mg-cinematic-loader")).toContainText("Loading");
  await expect(page.locator(".mg-loader-title")).toHaveText("MY GAYOGRAPHY");
  await expect(page.locator(".mg-loader-author")).toHaveText("Thami Dish");
  await expect(page.locator(".mg-loader-rings ellipse")).toHaveCount(3);

  const ringStroke = await page
    .locator(".mg-loader-rings ellipse")
    .first()
    .evaluate((element) => getComputedStyle(element).stroke);
  expect(ringStroke).not.toContain("rgb");

  await expect(page.locator("#mg-cinematic-loader")).toHaveCount(0, {
    timeout: 30000,
  });
  expect(
    await page.evaluate(() => getComputedStyle(document.documentElement).overflow),
  ).not.toBe("hidden");
  await expect(page.locator("canvas[data-cover='ready']")).toHaveCount(1, {
    timeout: 30000,
  });
  await expect(page.locator(".editorial-preview")).toHaveAttribute(
    "data-arrival-state",
    "settled",
  );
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
  await expect(page.locator(".mg-loader-rings ellipse")).toHaveCount(3);
  await expect(page.locator("#mg-cinematic-loader")).toHaveCount(0, {
    timeout: 10000,
  });
  await expect(page.locator("canvas[data-cover='ready']")).toHaveCount(1, {
    timeout: 30000,
  });
});
