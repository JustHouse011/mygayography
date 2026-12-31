import { chromium } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
import process from "node:process";
const out = "docs/previews/phase-3e/states";
await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  args: ["--use-angle=swiftshader", "--enable-webgl"],
});
const samples = [];
const layouts = [];
try {
  for (const [device, viewport, mobile] of [
    ["desktop", { width: 1280, height: 800 }, false],
    ["mobile", { width: 390, height: 844 }, true],
  ]) {
    const page = await browser.newPage({
      viewport,
      isMobile: mobile,
      hasTouch: mobile,
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const draw = async (label, y = 0) => {
      await page.evaluate(
        (y) => globalThis.scrollTo({ top: y, behavior: "instant" }),
        y,
      );
      await page.evaluate(
        () =>
          new Promise((resolve) =>
            globalThis.requestAnimationFrame(() =>
              globalThis.requestAnimationFrame(resolve),
            ),
          ),
      );
      await page.screenshot({
        path: `${out}/${device}-${label}.png`,
        timeout: 120000,
      });
      samples.push({
        device,
        label,
        scroll: y,
        headings: await page
          .locator("[data-motion-role=display]")
          .evaluateAll((es) =>
            es
              .filter((e) => {
                const r = e.getBoundingClientRect();
                return r.bottom > 0 && r.top < globalThis.innerHeight;
              })
              .map((e) => ({
                text: e.textContent,
                entrance: e.dataset.entrance,
                exit: e.dataset.exit,
                phase: e.dataset.textPhase,
              })),
          ),
        errors: [...errors],
      });
      process.stdout.write(`${device}: ${label}\n`);
    };
    for (const [label, arrival] of [
      ["concealed", 0],
      ["forming", 0.45],
      ["settled", 1],
    ]) {
      await page.goto(`http://127.0.0.1:5174/?calibrate=1&arrival=${arrival}`, {
        timeout: 120000,
      });
      await page
        .locator('canvas[data-cover="ready"]')
        .waitFor({ timeout: 120000 });
      await page.evaluate(() => globalThis.document.fonts.ready);
      await draw(`hero-${label}`);
    }
    layouts.push({
      device,
      viewport,
      maxScroll: await page.evaluate(
        () =>
          globalThis.document.documentElement.scrollHeight -
          globalThis.innerHeight,
      ),
      chapters: await page
        .locator(".ed-section")
        .evaluateAll((es) =>
          es.map((e) => ({
            id: e.id,
            top: e.offsetTop,
            height: e.offsetHeight,
          })),
        ),
    });
    const h = viewport.height;
    if (mobile) {
      const top = await page
        .locator("#story-title")
        .evaluate((e) => e.getBoundingClientRect().top + globalThis.scrollY);
      for (const [label, offset] of [
        ["concealed", 0.98],
        ["forming", 0.72],
        ["settled", 0.5],
        ["exiting", 0.08],
      ])
        await draw(`story-h2-${label}`, top - h * offset);
    }
    if (!mobile) {
      const human = await page.locator("#human").evaluate((e) => e.offsetTop);
      for (const [label, offset] of [
        ["concealed", -0.85],
        ["forming", -0.35],
        ["settled", 0],
        ["exiting", 0.5],
      ])
        await draw(`human-${label}`, human + h * offset);
      for (const [name, selector] of [
        ["story-h2", "#story-title"],
        ["preface-h2", "#preface-title"],
        ["closing-h2", "#copy-title"],
        ["keyword", ".ed-identity"],
        ["body-lines", ".ed-story-frame .ed-lead"],
      ]) {
        await page.evaluate(() =>
          globalThis.scrollTo({ top: 0, behavior: "instant" }),
        );
        const top = await page
          .locator(selector)
          .first()
          .evaluate((e) => e.getBoundingClientRect().top + globalThis.scrollY);
        for (const [label, offset] of [
          ["concealed", 0.98],
          ["forming", 0.72],
          ["settled", 0.5],
          ["exiting", 0.08],
        ])
          await draw(`${name}-${label}`, top - h * offset);
      }
      const author = await page.locator("#author").evaluate((e) => e.offsetTop);
      for (const [label, offset] of [
        ["concealed", -0.9],
        ["forming", -0.5],
        ["settled", 0],
        ["exiting", 0.6],
      ])
        await draw(`author-${label}`, author + h * offset);
    }
    for (const id of [
      "story",
      "human",
      "becoming",
      "preface",
      "author",
      "copy",
    ]) {
      const top = await page.locator(`#${id}`).evaluate((e) => e.offsetTop);
      await draw(`${id}-scene`, top);
    }
    await draw(
      "footer-settled",
      await page.evaluate(
        () =>
          globalThis.document.documentElement.scrollHeight -
          globalThis.innerHeight,
      ),
    );
    await page.getByRole("button", { name: /Read the full Preface/ }).click();
    await page.screenshot({
      path: `${out}/${device}-calm-preface-reader.png`,
      timeout: 120000,
    });
    await page.close();
  }
} finally {
  await browser.close();
}
await writeFile(
  `${out}/state-samples.json`,
  JSON.stringify(
    {
      method:
        "Actual main-route browser captures. Only hero stills use the development-only arrival freeze; all other states use real scroll positions.",
      samples,
      layouts,
    },
    null,
    2,
  ),
);
