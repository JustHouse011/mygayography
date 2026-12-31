import { chromium } from "@playwright/test";
import { spawn } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { once } from "node:events";
import process from "node:process";
const output = "docs/previews/phase-3";
await mkdir(output, { recursive: true });
const browser = await chromium.launch({
  args:
    process.env.EDITORIAL_HARDWARE === "1"
      ? []
      : ["--use-angle=swiftshader", "--enable-webgl"],
});
async function movie(page, name, positions, hover = false) {
  const encoder = spawn(
    `${process.env.LOCALAPPDATA}/ms-playwright/ffmpeg-1013/ffmpeg-win64.exe`,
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
      page.viewportSize().width > 700 ? "4500k" : "1600k",
      `${output}/${name}.webm`,
    ],
    { windowsHide: true, stdio: ["pipe", "ignore", "pipe"] },
  );
  let errors = "";
  encoder.stderr.on("data", (data) => {
    errors += data;
  });
  const done = new Promise((resolve, reject) => {
    encoder.on("error", reject);
    encoder.on("close", (code) =>
      code === 0 ? resolve() : reject(Error(errors)),
    );
  });
  encoder.stdin.on("error", () => {});
  const times = [];
  const start = Date.now();
  for (let i = 0; i < positions.length; i++) {
    await page.evaluate(
      (top) => globalThis.scrollTo({ top, behavior: "instant" }),
      positions[i],
    );
    if (hover)
      await page.mouse.move(100 + (i % 20) * 45, 400 + Math.sin(i * 0.35) * 55);
    await page.evaluate(
      () =>
        new Promise((resolve) =>
          globalThis.requestAnimationFrame(() =>
            globalThis.requestAnimationFrame(resolve),
          ),
        ),
    );
    const frame = await page.screenshot({
      type: "jpeg",
      quality: 88,
      timeout: 120000,
    });
    times.push(Date.now() - start);
    if (!encoder.stdin.write(frame)) await once(encoder.stdin, "drain");
    if (i % 20 === 0)
      process.stdout.write(`${name}: frame ${i + 1}/${positions.length}\n`);
  }
  encoder.stdin.end();
  await done;
  await writeFile(
    `${output}/${name}.json`,
    JSON.stringify(
      {
        encodedFPS: 8,
        frames: times.length,
        actualCaptureTimesMs: times,
        silent: true,
        method:
          "Sampled actual browser frames encoded as a time-lapse; playback rate is not rendering FPS.",
      },
      null,
      2,
    ),
  );
}
try {
  for (const [name, viewport, isMobile] of [
    ["desktop", { width: 1280, height: 800 }, false],
    ["mobile", { width: 390, height: 844 }, true],
  ]) {
    if (process.env.REVIEW_ONLY && process.env.REVIEW_ONLY !== name) continue;
    const context = await browser.newContext({
      viewport,
      isMobile,
      hasTouch: isMobile,
    });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto("http://127.0.0.1:5174/");
    await page.bringToFront();
    await page
      .locator('canvas[data-cover="ready"]')
      .waitFor({ timeout: 120000 });
    await page.evaluate(() => globalThis.document.fonts.ready);
    const chapters = await page.evaluate(() =>
      [
        "arrival",
        "story",
        "human",
        "becoming",
        "preface",
        "author",
        "copy",
      ].map((id) => {
        const e = globalThis.document.getElementById(id);
        return {
          id,
          top: e.getBoundingClientRect().top + globalThis.scrollY,
          height: e.offsetHeight,
        };
      }),
    );
    const max = await page.evaluate(
      () =>
        globalThis.document.documentElement.scrollHeight -
        globalThis.innerHeight,
    );
    const positions = [
      0,
      0,
      ...Array.from({ length: 48 }, (_, i) => (max * (i + 1)) / 48),
      max,
      max,
      ...Array.from({ length: 40 }, (_, i) => max * (1 - (i + 1) / 40)),
      0,
      0,
    ];
    await movie(page, `${name}-forward-reverse`, positions);
    for (const chapter of chapters) {
      const top =
        chapter.top + (chapter.id === "preface" ? chapter.height * 0.28 : 0);
      await page.evaluate(
        (top) => globalThis.scrollTo({ top, behavior: "instant" }),
        top,
      );
      await page.waitForTimeout(700);
      await page.screenshot({
        path: `${output}/${name}-${chapter.id}.png`,
        timeout: 120000,
      });
    }
    if (!isMobile && process.env.REVIEW_SKIP_EFFECTS !== "1") {
      const human = chapters.find((c) => c.id === "human");
      const heading = await page.locator("#human-title").evaluate((e) => ({
        top: e.getBoundingClientRect().top + globalThis.scrollY,
        height: e.getBoundingClientRect().height,
      }));
      const start = heading.top - viewport.height * 0.95,
        end = heading.top + heading.height + viewport.height * 0.1;
      const effects = [
        ...Array.from(
          { length: 22 },
          (_, i) => start + ((human.top - start) * i) / 21,
        ),
        ...Array(12).fill(human.top),
        ...Array.from(
          { length: 22 },
          (_, i) => human.top + ((end - human.top) * i) / 21,
        ),
        ...Array.from(
          { length: 22 },
          (_, i) => end + ((human.top - end) * i) / 21,
        ),
      ];
      await movie(
        page,
        "glitter-convergence-hover-dispersion-reconstruction",
        effects,
        true,
      );
      await page.evaluate(
        (top) => globalThis.scrollTo({ top, behavior: "instant" }),
        human.top,
      );
      const result = await page.evaluate(
        () =>
          new Promise((resolve) => {
            globalThis.addEventListener(
              "editorial-profile-result",
              (event) => resolve(event.detail),
              { once: true },
            );
            globalThis.dispatchEvent(
              new globalThis.CustomEvent("editorial-profile-request", {
                detail: { seconds: 30 },
              }),
            );
          }),
      );
      await writeFile(
        `${output}/integrated-human-profile.json`,
        JSON.stringify(result, null, 2),
      );
    }
    await writeFile(
      `${output}/${name}-review.json`,
      JSON.stringify(
        {
          url: "http://127.0.0.1:5174/",
          viewport,
          errors,
          renderer: JSON.parse(
            await page.locator("canvas").getAttribute("data-renderer"),
          ),
        },
        null,
        2,
      ),
    );
    await context.close();
  }
} finally {
  await browser.close();
}
