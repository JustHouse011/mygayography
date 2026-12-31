import { chromium } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
import process from "node:process";
const out = "docs/previews/phase-3e/arrival";
await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  args: ["--use-angle=swiftshader", "--enable-webgl"],
});
try {
  for (const [device, viewport, mobile] of [
    ["desktop", { width: 1280, height: 800 }, false],
    ["mobile", { width: 390, height: 844 }, true],
  ]) {
    const size = mobile ? viewport : { width: 800, height: 500 };
    const context = await browser.newContext({
      viewport,
      isMobile: mobile,
      hasTouch: mobile,
      recordVideo: { dir: out, size },
    });
    const page = await context.newPage();
    const start = Date.now(),
      errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.addInitScript(() => {
      globalThis.__startupStates = [];
      let last = "";
      new globalThis.MutationObserver(() => {
        const e = globalThis.document.querySelector(".editorial-preview");
        if (e && e.dataset.arrivalState !== last) {
          last = e.dataset.arrivalState;
          globalThis.__startupStates.push({
            time: globalThis.performance.now(),
            state: last,
          });
        }
      }).observe(globalThis.document, {
        subtree: true,
        childList: true,
        attributes: true,
        attributeFilter: ["data-arrival-state"],
      });
    });
    await page.goto("http://127.0.0.1:5174/", { timeout: 120000 });
    await page
      .locator('canvas[data-cover="ready"]')
      .waitFor({ timeout: 120000 });
    await page
      .locator('.editorial-preview[data-arrival-state="settled"]')
      .waitFor({ timeout: 60000 });
    await page.waitForTimeout(1200);
    const settledAt = (Date.now() - start) / 1000;
    process.stdout.write(
      `${device}: arrival settled; recording hover and restoration\n`,
    );
    const region = JSON.parse(
      await page.locator("canvas").getAttribute("data-hero-region"),
    );
    if (mobile)
      await page
        .getByRole("button", { name: /Reveal title behind book/ })
        .tap();
    else
      await page.mouse.move(
        (region[0] + region[2]) / 2,
        (region[1] + region[3]) / 2,
      );
    await page.waitForFunction(()=>Number(globalThis.document.querySelector("canvas")?.getAttribute("data-hero-reveal"))>.92,null,{timeout:60000});
    await page.waitForTimeout(1000);
    if (mobile)
      await page.getByRole("button", { name: /Restore layered title/ }).tap();
    else await page.mouse.move(2, 2);
    await page.waitForFunction(()=>Number(globalThis.document.querySelector("canvas")?.getAttribute("data-hero-reveal"))<.025,null,{timeout:60000});
    await page.waitForTimeout(1000);
    const states = await page.evaluate(() => globalThis.__startupStates);
    const end = (Date.now() - start) / 1000;
    const video = page.video();
    const timer = globalThis.setInterval(
      () => process.stdout.write(`${device}: flushing arrival recording\n`),
      30000,
    );
    try {
      await context.close();
    } finally {
      globalThis.clearInterval(timer);
    }
    await video.saveAs(`${out}/${device}-arrival-hover-normal-speed.webm`);
    await video.delete();
    await writeFile(
      `${out}/${device}-arrival.json`,
      JSON.stringify(
        {
          viewport,
          size,
          settledAt,
          end,
          states,
          errors,
          timing: "Native wall-clock browser video; no retiming.",
          audio: "Silent",
        },
        null,
        2,
      ),
    );
    process.stdout.write(`${device}: arrival video saved\n`);
  }
} finally {
  await browser.close();
}
