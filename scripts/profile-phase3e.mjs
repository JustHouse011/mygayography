import { chromium } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
import process from "node:process";
const stage = process.env.PHASE3E_STAGE ?? "after";
const output = "docs/previews/phase-3e";
await mkdir(output, { recursive: true });
const browser = await chromium.launch({
  args: ["--use-angle=swiftshader", "--enable-webgl"],
});
const results = [];
try {
  for (const [name, viewport, isMobile] of [
    ["desktop", { width: 1280, height: 800 }, false],
    ["mobile", { width: 390, height: 844 }, true],
  ]) {
    const context = await browser.newContext({
      viewport,
      isMobile,
      hasTouch: isMobile,
    });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.addInitScript(() => {
      globalThis.__reviewLongTasks = [];
      try {
        new globalThis.PerformanceObserver((list) =>
          globalThis.__reviewLongTasks.push(
            ...list.getEntries().map((e) => e.duration),
          ),
        ).observe({ type: "longtask", buffered: true });
      } catch {
        /* Not supported on every browser. */
      }
    });
    const session = await context.newCDPSession(page);
    await session.send("Performance.enable");
    const start = Date.now();
    await page.goto("http://127.0.0.1:5174/");
    await page
      .locator('canvas[data-cover="ready"]')
      .waitFor({ timeout: 120000 });
    await page.evaluate(() => globalThis.document.fonts.ready);
    const loadMs = Date.now() - start;
    const initial = (await session.send("Performance.getMetrics")).metrics;
    const max = await page.evaluate(
      () =>
        globalThis.document.documentElement.scrollHeight -
        globalThis.innerHeight,
    );
    const motionSamples = [];
    for (const direction of [1, -1])
      for (let i = 0; i <= 24; i++) {
        await page.evaluate(
          (top) => globalThis.scrollTo({ top, behavior: "instant" }),
          max * (direction === 1 ? i / 24 : 1 - i / 24),
        );
        await page.waitForTimeout(90);
        if (i % 3 === 0)
          motionSamples.push(
            await page.locator("canvas").evaluate((e) => ({
              echoes: Number(e.dataset.trailEchoes ?? 0),
              glyphs: Number(e.dataset.glitterPoints ?? 0),
              wake: Number(e.dataset.trailParticles ?? 0),
              angular: Number(e.dataset.trailAngular ?? 0),
            })),
          );
      }
    await page.locator("#human").evaluate((e) =>
      globalThis.scrollTo({
        top: e.getBoundingClientRect().top + globalThis.scrollY,
        behavior: "instant",
      }),
    );
    await page.waitForFunction(
      () =>
        globalThis.document.querySelector("canvas")?.dataset
          .editorialChapter === "human",
      {},
      { timeout: 60000 },
    );
    await page.waitForTimeout(1000);
    const profile = await page.evaluate(
      () =>
        new Promise((resolve) => {
          globalThis.addEventListener(
            "editorial-profile-result",
            (e) => resolve(e.detail),
            { once: true },
          );
          globalThis.dispatchEvent(
            new globalThis.CustomEvent("editorial-profile-request", {
              detail: { seconds: 10 },
            }),
          );
        }),
    );
    const activeProfile = await page.evaluate(
      () =>
        new Promise((resolve) => {
          const top = globalThis.document.getElementById("human").offsetTop;
          const h = globalThis.innerHeight,
            start = globalThis.performance.now();
          const movement = globalThis.setInterval(() => {
            const cycle = ((globalThis.performance.now() - start) / 6000) % 2;
            const wave = cycle < 1 ? cycle : 2 - cycle;
            globalThis.scrollTo({
              top: top - h * 0.2 + h * 1.1 * wave,
              behavior: "instant",
            });
          }, 40);
          globalThis.addEventListener(
            "editorial-profile-result",
            (e) => {
              globalThis.clearInterval(movement);
              resolve(e.detail);
            },
            { once: true },
          );
          globalThis.dispatchEvent(
            new globalThis.CustomEvent("editorial-profile-request", {
              detail: { seconds: 10 },
            }),
          );
        }),
    );
    const metrics = (await session.send("Performance.getMetrics")).metrics;
    const longTasks = await page.evaluate(() => globalThis.__reviewLongTasks);
    results.push({
      name,
      viewport,
      emulatedMobile: isMobile,
      physicalDevice: false,
      loadMs,
      initialMetrics: initial,
      finalMetrics: metrics,
      longTasks,
      motionSamples,
      profile,
      activeProfile,
      errors,
    });
    await context.close();
    process.stdout.write(
      `${stage} ${name} active transitions: ${activeProfile.averageFPS?.toFixed(2)} FPS\n`,
    );
    process.stdout.write(
      `${stage} ${name}: ${profile.averageFPS?.toFixed(2)} FPS (${profile.renderer?.classification})\n`,
    );
  }
} finally {
  await browser.close();
}
await writeFile(
  `${output}/${stage}-performance.json`,
  JSON.stringify(results, null, 2),
);
