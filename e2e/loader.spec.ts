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
  const requests: string[] = [];
  page.on("request", (request) => {
    if (
      request.url().includes("/src/main.tsx") ||
      request.url().endsWith("/thami-line-drawing.svg")
    )
      requests.push(request.url());
  });

  const client = await context.newCDPSession(page);
  await client.send("Network.enable");
  await client.send("Network.emulateNetworkConditions", {
    offline: false,
    latency: 120,
    downloadThroughput: 1_500_000,
    uploadThroughput: 750_000,
  });

  await page.goto("/");
  const appRequest = requests.findIndex((url) => url.includes("/src/main.tsx"));
  const drawingRequest = requests.findIndex((url) =>
    url.endsWith("/thami-line-drawing.svg"),
  );
  expect(appRequest).toBeGreaterThanOrEqual(0);
  expect(drawingRequest).toBeGreaterThanOrEqual(0);
  await expect(page.locator("#mg-cinematic-loader")).toBeVisible();
  const loaderShownAt = Date.now();
  await expect(page.locator("#mg-cinematic-loader")).toContainText("Loading");
  await expect(page.locator("#mg-cinematic-loader")).toHaveAttribute(
    "aria-label",
    "Loading My Gayography",
  );
  await expect(page.locator(".mg-loader-title")).toHaveText("My Gayography");
  const paths = page.locator(".mg-loader-drawing svg path");
  await expect(paths).toHaveCount(3325);
  const batches = page.locator(".mg-loader-drawing svg .mg-draw-batch");
  expect(await batches.count()).toBeGreaterThan(0);
  expect(await batches.count()).toBeLessThan(await paths.count());
  await expect(page.locator(".mg-loader-drawing svg")).toHaveAttribute(
    "shape-rendering",
    "optimizeSpeed",
  );
  const loaderState = await page.evaluate(() => {
    const loader = document.getElementById("mg-cinematic-loader");
    return {
      forced:
        document.documentElement.dataset.cinematicLoaderForceEntry === "true",
      drawing: loader?.classList.contains("is-drawing") ?? false,
      drawn: loader?.classList.contains("is-drawn") ?? false,
      lifting: loader?.classList.contains("is-lifting") ?? false,
    };
  });
  if (loaderState.forced) {
    expect(loaderState.drawn || loaderState.lifting || !loaderState.drawing).toBe(
      true,
    );
  }
  if (loaderState.drawing || loaderState.drawn || loaderState.lifting) {
    expect(
      await paths.first().evaluate((path) => {
        const dashArray = getComputedStyle(path)
          .strokeDasharray.split(/[ ,]+/)
          .map(Number.parseFloat);
        return dashArray.slice(0, 2);
      }),
    ).toEqual([1, 2]);
    const drawingBounds = await page
      .locator(".mg-loader-drawing svg")
      .boundingBox();
    expect(drawingBounds).not.toBeNull();
    expect(drawingBounds!.height).toBeLessThanOrEqual(
      (await page.evaluate(() => innerHeight)) * 0.72 + 1,
    );
    expect(drawingBounds!.width).toBeLessThanOrEqual(
      (await page.evaluate(() => innerWidth)) * 0.92 + 1,
    );
  } else {
    expect(loaderState.forced).toBe(true);
  }
  await expect(page.locator("#mg-cinematic-loader")).toHaveCount(0, {
    timeout: 30000,
  });
  expect(Date.now() - loaderShownAt).toBeGreaterThanOrEqual(3500);
  expect(
    await page.evaluate(
      () =>
        document.documentElement.dataset.cinematicLoaderDrawingComplete ===
        "true",
    ),
  ).toBe(true);
  expect(
    await page.evaluate(
      () => getComputedStyle(document.documentElement).overflow,
    ),
  ).not.toBe("hidden");
  const canvasReady = page.locator(
    "canvas[data-cover='ready'][data-editorial-ready='true']",
  );
  const staticFallback = page.locator(".ed-static-artwork");
  await expect
    .poll(
      async () =>
        (await canvasReady.count()) === 1 || (await staticFallback.isVisible()),
      { timeout: 90000 },
    )
    .toBe(true);

});

test("force entry lifts the loader even while the app bundle is delayed", async ({
  page,
}) => {
  test.setTimeout(45000);
  let releaseRequest!: () => void;
  const blockedRequest = new Promise<void>((resolve) => {
    releaseRequest = resolve;
  });
  await page.route("**/src/main.tsx*", async (route) => {
    await blockedRequest;
    await route.continue();
  });

  try {
    await page.goto("/");
    await expect(page.locator("#mg-cinematic-loader")).toHaveCount(0, {
      timeout: 20000,
    });
    expect(
      await page.evaluate(
        () =>
          document.documentElement.dataset.cinematicLoaderForceEntry ===
          "true",
      ),
    ).toBe(true);
    expect(
      await page.evaluate(
        () => getComputedStyle(document.documentElement).overflow,
      ),
    ).not.toBe("hidden");
  } finally {
    releaseRequest();
  }
});

test("WebGL failure enters the readable fallback and releases scrolling", async ({
  page,
}) => {
  test.setTimeout(60000);
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      if (typeof type === "string" && type.startsWith("webgl")) return null;
      return original.call(this, type, ...args);
    } as typeof HTMLCanvasElement.prototype.getContext;
  });
  await page.goto("/");
  await expect(page.locator(".ed-static-artwork")).toBeVisible({
    timeout: 30000,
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
  test.setTimeout(60000);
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
    timeout: 15000,
  });
  await expect(page.locator("canvas[data-cover='ready']")).toHaveCount(1, {
    timeout: 30000,
  });
});
