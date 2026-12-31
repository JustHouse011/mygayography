import { chromium } from "@playwright/test";
import { mkdir, writeFile, copyFile } from "node:fs/promises";
import process from "node:process";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
const run = promisify(execFile);
const ffmpeg =
  process.env.FFMPEG_PATH ??
  `${process.env.LOCALAPPDATA}/ms-playwright/ffmpeg-1013/ffmpeg-win64.exe`;
const output = "docs/previews/phase-2b";
await mkdir(output, { recursive: true });
const hardware = process.env.EDITORIAL_HARDWARE === "1";
const browser = await chromium.launch({
  args: hardware ? [] : ["--use-angle=swiftshader", "--enable-webgl"],
});
try {
  for (const [name, viewport, isMobile] of [
    ["desktop", { width: 1280, height: 800 }, false],
    ["mobile", { width: 390, height: 844 }, true],
  ]) {
    const context = await browser.newContext({
      viewport,
      isMobile,
      hasTouch: isMobile,
      recordVideo: { dir: output, size: viewport },
    });
    const recordingStarted = Date.now();
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto("http://127.0.0.1:5174/lab/editorial");
    await page
      .locator('canvas[data-cover="ready"]')
      .waitFor({ timeout: 60000 });
    await page.evaluate(() => globalThis.document.fonts.ready);
    const readyOffsetSeconds = (Date.now() - recordingStarted) / 1000;
    const animate = async (reverse, duration) =>
      page.evaluate(
        async ({ reverse, duration }) => {
          const max =
            globalThis.document.documentElement.scrollHeight -
            globalThis.innerHeight;
          const start = globalThis.performance.now();
          await new Promise((resolve) => {
            const tick = (now) => {
              const p = Math.min(1, (now - start) / duration);
              globalThis.scrollTo({
                top: max * (reverse ? 1 - p : p),
                behavior: "instant",
              });
              if (p < 1) globalThis.requestAnimationFrame(tick);
              else resolve();
            };
            globalThis.requestAnimationFrame(tick);
          });
        },
        { reverse, duration },
      );
    await page.waitForTimeout(2500);
    await animate(false, 48000);
    await page.waitForTimeout(2500);
    await animate(true, 32000);
    await page.waitForTimeout(2500);
    const renderer = JSON.parse(
      await page.locator("canvas").getAttribute("data-renderer"),
    );
    const metrics = JSON.parse(
      await page.locator("canvas").getAttribute("data-editorial-metrics"),
    );
    const video = page.video();
    await context.close();
    const path = `${output}/${name}-forward-reverse-${hardware ? "reported-renderer" : "software"}.webm`;
    const rawPath = path.replace(".webm", "-raw.webm");
    await video.saveAs(rawPath);
    await video.delete();
    let trimmed = false;
    try {
      await run(
        ffmpeg,
        [
          "-y",
          "-ss",
          String(readyOffsetSeconds),
          "-i",
          rawPath,
          "-t",
          "87.5",
          "-map",
          "0:v:0",
          "-c:v",
          "copy",
          "-an",
          "-avoid_negative_ts",
          "make_zero",
          path,
        ],
        { windowsHide: true },
      );
      trimmed = true;
    } catch {
      await copyFile(rawPath, path);
    }
    await writeFile(
      `${output}/${name}-walkthrough.json`,
      JSON.stringify(
        {
          path,
          viewport,
          renderer,
          finalFrameSample: metrics,
          errors,
          readyOffsetSeconds,
          trimmed,
          trimNote: trimmed
            ? "Initial asset-loading trimmed by packet copy; cuts may align to a nearby video keyframe."
            : "Raw capture retained; initial asset readiness precedes the walkthrough.",
          forwardSeconds: 48,
          reverseSeconds: 32,
          audio: "None. Silent browser capture.",
          notes:
            "Actual browser recording. Software capture is not a hardware-motion benchmark.",
        },
        null,
        2,
      ),
    );
    process.stdout.write(`${name} walkthrough saved: ${path}\n`);
    if (errors.length) throw Error(errors.join("\n"));
  }
} finally {
  await browser.close();
}
