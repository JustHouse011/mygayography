import { chromium } from "@playwright/test";
import { spawn } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { once } from "node:events";
import process from "node:process";
const output = process.env.EDITORIAL_OUTPUT ?? "docs/previews/phase-2b";
await mkdir(output, { recursive: true });
const hardware = process.env.EDITORIAL_HARDWARE === "1";
const ffmpeg =
  process.env.FFMPEG_PATH ??
  `${process.env.LOCALAPPDATA}/ms-playwright/ffmpeg-1013/ffmpeg-win64.exe`;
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
    });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(process.env.EDITORIAL_URL ?? "http://127.0.0.1:5174/lab/editorial");
    await page.bringToFront();
    await page
      .locator('canvas[data-cover="ready"]')
      .waitFor({ timeout: 60000 });
    process.stdout.write(
      `${name}: approved book ready; capturing forward/reverse frames.\n`,
    );
    const path = `${output}/${name}-forward-reverse-software.webm`;
    const encoder = spawn(
      ffmpeg,
      [
        "-y",
        "-f",
        "image2pipe",
        "-c:v",
        "mjpeg",
        "-framerate",
        "8",
        "-i",
        "pipe:0",
        "-an",
        "-c:v",
        "libvpx-vp9",
        "-deadline",
        "realtime",
        "-cpu-used",
        "8",
        "-b:v",
        "1600k",
        path,
      ],
      { windowsHide: true, stdio: ["pipe", "ignore", "pipe"] },
    );
    let stderr = "";
    encoder.stderr.on("data", (data) => {
      stderr += data;
    });
    const finished = new Promise((resolve, reject) => {
      encoder.on("error", reject);
      encoder.on("close", (code) =>
        code === 0 ? resolve() : reject(Error(stderr)),
      );
    });
    encoder.stdin.on("error", () => {});
    const frameTimes = [];
    const started = Date.now();
    const max = await page.evaluate(
      () =>
        globalThis.document.documentElement.scrollHeight -
        globalThis.innerHeight,
    );
    const frame = async (top) => {
      await page.evaluate(
        (top) => globalThis.scrollTo({ top, behavior: "instant" }),
        top,
      );
      const data = await page.screenshot({
        type: "jpeg",
        quality: 88,
        timeout: 30000,
      });
      frameTimes.push(Date.now() - started);
      if (!encoder.stdin.write(data)) await once(encoder.stdin, "drain");
    };
    for (let i = 0; i < 5; i++) await frame(0);
    for (let i = 1; i <= 72; i++) {
      await frame((max * i) / 72);
      if (i % 18 === 0)
        process.stdout.write(
          `${name}: forward ${Math.round((i / 72) * 100)}%\n`,
        );
    }
    for (let i = 0; i < 5; i++) await frame(max);
    for (let i = 1; i <= 56; i++) {
      await frame(max * (1 - i / 56));
      if (i % 14 === 0)
        process.stdout.write(
          `${name}: reverse ${Math.round((i / 56) * 100)}%\n`,
        );
    }
    for (let i = 0; i < 8; i++) await frame(0);
    encoder.stdin.end();
    await finished;
    const renderer = JSON.parse(
      await page.locator("canvas").getAttribute("data-renderer"),
    );
    const pose = JSON.parse(
      await page.locator("canvas").getAttribute("data-editorial-pose"),
    );
    await writeFile(
      `${output}/${name}-walkthrough.json`,
      JSON.stringify(
        {
          path,
          viewport,
          renderer,
          errors,
          captureMethod:
            "Sampled actual browser screenshots encoded at 8 FPS. Time-lapse scroll-path demonstration; not real-time motion or a hardware frame-rate benchmark.",
          encodedFPS: 8,
          forwardFrames: 72,
          reverseFrames: 56,
          actualCaptureFrameTimesMs: frameTimes,
          captureElapsedMs: Date.now() - started,
          finalPose: pose,
          audio: "None",
        },
        null,
        2,
      ),
    );
    await context.close();
    process.stdout.write(`${name} sampled walkthrough saved: ${path}\n`);
    if (errors.length) throw Error(errors.join("\n"));
  }
} finally {
  await browser.close();
}
