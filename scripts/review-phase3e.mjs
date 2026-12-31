import { chromium } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
import process from "node:process";

// Native browser video retains wall-clock timing, including dropped software frames.
const stage = process.env.REVIEW_STAGE ?? "after";
const out = `docs/previews/phase-3e/${stage}`;
await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  args: ["--use-angle=swiftshader", "--enable-webgl"],
});
try {
  for (const [name, viewport, mobile] of [
    ["desktop", { width: 1280, height: 800 }, false],
    ["mobile", { width: 390, height: 844 }, true],
  ]) {
    if (process.env.REVIEW_DEVICE && process.env.REVIEW_DEVICE !== name)
      continue;
    const recordingSize = mobile
      ? { width: 260, height: 562 }
      : { width: 640, height: 400 };
    const context = await browser.newContext({
      viewport,
      isMobile: mobile,
      hasTouch: mobile,
      recordVideo: { dir: out, size: recordingSize },
    });
    const page = await context.newPage(),
      events = [],
      errors = [],
      warnings = [];
    page.setDefaultTimeout(45000);
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error" && /WebGL|shader|THREE/.test(m.text()))
        errors.push(m.text());
    });
    const started = Date.now();
    const mark = (label) => {
      events.push({ label, seconds: (Date.now() - started) / 1000 });
      process.stdout.write(`${name}: ${label}\n`);
    };
    await page.goto("http://127.0.0.1:5174/", { timeout: 120000 });
    await page
      .locator('canvas[data-cover="ready"]')
      .waitFor({ timeout: 120000 });
    await page.evaluate(() => globalThis.document.fonts.ready);
    mark("arrival / typography assembly");
    await page
      .locator('.editorial-preview[data-arrival-state="settled"]')
      .waitFor({ timeout: 60000 });
    await page.waitForTimeout(1000);
    const region = JSON.parse(
      await page.locator("canvas").getAttribute("data-hero-region"),
    );
    mark("book hover reveal");
    if (mobile)
      await page
        .getByRole("button", { name: /Reveal title behind book/ })
        .tap();
    else
      await page.mouse.move(
        (region[0] + region[2]) / 2,
        (region[1] + region[3]) / 2,
      );
    await page.waitForFunction(
      () =>
        Number(
          globalThis.document
            .querySelector("canvas")
            ?.getAttribute("data-hero-reveal"),
        ) > 0.92,
      null,
      { timeout: 60000 },
    );
    await page.waitForTimeout(1000);
    mark("hover exit restoration");
    if (mobile)
      await page.getByRole("button", { name: /Restore layered title/ }).tap();
    else await page.mouse.move(3, 3);
    await page.waitForFunction(
      () =>
        Number(
          globalThis.document
            .querySelector("canvas")
            ?.getAttribute("data-hero-reveal"),
        ) < 0.025,
      null,
      { timeout: 60000 },
    );
    await page.waitForTimeout(1000);
    // Host-side duration avoids a blocked rendering RAF extending the recording indefinitely.
    const travel = async (from, to, duration, label) => {
      mark(label);
      await page.evaluate(
        ({ from, to, duration }) => {
          globalThis.clearInterval(globalThis.__reviewTravel);
          const start = globalThis.performance.now();
          globalThis.__reviewTravel = globalThis.setInterval(() => {
            const p = Math.min(
              1,
              (globalThis.performance.now() - start) / duration,
            );
            globalThis.scrollTo({
              top: from + (to - from) * p,
              behavior: "instant",
            });
            if (p === 1) globalThis.clearInterval(globalThis.__reviewTravel);
          }, 40);
        },
        { from, to, duration },
      );
      await page.waitForTimeout(duration + 500);
      await page.evaluate(
        (y) => globalThis.scrollTo({ top: y, behavior: "instant" }),
        to,
      );
    };
    const max = await page.evaluate(
      () =>
        globalThis.document.documentElement.scrollHeight -
        globalThis.innerHeight,
    );
    await travel(
      0,
      max,
      stage === "before" ? 28000 : 65000,
      "complete forward / moderate scroll",
    );
    await page.waitForTimeout(1800);
    await travel(
      max,
      0,
      stage === "before" ? 18000 : 44000,
      "complete reverse",
    );
    if (stage === "after" && !mobile) {
      const h = viewport.height;
      const human = await page.locator("#human").evaluate((e) => e.offsetTop);
      await travel(
        human - h * 0.9,
        human,
        5000,
        "HUMAN / H2 glitter and character assembly",
      );
      mark("local heading hover dispersion / reconstruction");
      await page.mouse.move(viewport.width * 0.22, h * 0.53);
      await page.waitForTimeout(1600);
      await page.mouse.move(2, 2);
      await page.waitForTimeout(900);
      await travel(
        human,
        human + h * 0.85,
        4000,
        "HUMAN visible disintegration",
      );
      await travel(
        human + h * 0.85,
        human - h * 0.65,
        3000,
        "HUMAN reverse reconstruction",
      );
      const paragraph = await page
        .locator(".ed-story-frame .ed-lead")
        .first()
        .evaluate((e) => e.getBoundingClientRect().top + globalThis.scrollY);
      await travel(
        paragraph - h * 0.98,
        paragraph - h * 0.44,
        3500,
        "body lines emerge through individual masks",
      );
      await page.waitForTimeout(1200);
      await travel(
        paragraph - h * 0.44,
        paragraph + h * 0.05,
        3500,
        "body lines visibly exit their masks",
      );
      const becoming = await page
        .locator("#becoming")
        .evaluate((e) => ({ top: e.offsetTop, height: e.offsetHeight }));
      await travel(
        becoming.top - h * 0.5,
        becoming.top + becoming.height - h * 0.3,
        11000,
        "six geography words / individual entrances and exits",
      );
      const author = await page.locator("#author").evaluate((e) => e.offsetTop);
      await travel(
        author - h * 0.6,
        author + h * 0.9,
        8000,
        "portrait / THAMI and DISH spatial assembly and exit",
      );
    }
    const story = await page.locator("#story").evaluate((e) => e.offsetTop);
    await travel(0, story, 15000, "slow departure trails");
    await travel(story, max, 5000, "fast scroll / particle dispersion");
    await page.waitForTimeout(500);
    if (stage === "after") {
      await page
        .locator("#copy")
        .evaluate((e) => e.scrollIntoView({ behavior: "instant" }));
      mark("rotational trails / spine");
      await page.getByRole("button", { name: "Spine", exact: true }).click();
      await page.waitForTimeout(1600);
      await page.getByRole("button", { name: "Front", exact: true }).click();
      await page.waitForTimeout(3500);
      mark("trail decay / settled book");
    }
    const renderer = JSON.parse(
      await page.locator("canvas").getAttribute("data-renderer"),
    );
    mark("capture finished; closing video");
    const video = page.video();
    const raw = await video.path();
    const flushing = globalThis.setInterval(
      () =>
        process.stdout.write(
          `${name}: flushing native video without retiming\n`,
        ),
      30000,
    );
    try {
      await context.close();
    } finally {
      globalThis.clearInterval(flushing);
    }
    await video.saveAs(`${out}/${name}-normal-speed.webm`);
    await video.delete();
    await writeFile(
      `${out}/${name}-recording.json`,
      JSON.stringify(
        {
          stage,
          viewport,
          recordingSize,
          renderer,
          events,
          errors,
          warnings,
          rawPath: raw,
          shutdownTimedOut: false,
          elapsedMs: Date.now() - started,
          timing:
            "Native browser recording; no speed-up or frame rescheduling; software dropped/stalled frames retained.",
          audio: "Silent",
        },
        null,
        2,
      ),
    );
    process.stdout.write(`${name}: normal-speed review saved\n`);
  }
} finally {
  await Promise.race([
    browser.close(),
    new Promise((resolve) => globalThis.setTimeout(resolve, 10000)),
  ]);
}
