import process from "node:process";
import { chromium } from "@playwright/test";
import { mkdir } from "node:fs/promises";
const browser = await chromium.launch({
  args: ["--use-angle=swiftshader", "--enable-webgl"],
});
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
page.on("pageerror", (e) => process.stdout.write("ERROR " + e.message + "\n"));
await page.goto("http://127.0.0.1:5174/");
await page.evaluate(() => globalThis.document.fonts.ready);
await page.waitForTimeout(5000);
await mkdir("docs/previews/phase-3", { recursive: true });
await page.screenshot({
  path: "docs/previews/phase-3/desktop-hero.png",
  timeout: 120000,
});
process.stdout.write(
  JSON.stringify(
    await page.evaluate(() => ({
      font: globalThis.getComputedStyle(globalThis.document.querySelector("h1"))
        .fontFamily,
      weight: globalThis.getComputedStyle(
        globalThis.document.querySelector("h1"),
      ).fontWeight,
      headings: [
        ...globalThis.document.querySelectorAll(
          "h1 span,h2,.ed-territories span,.ed-author-name span",
        ),
      ].map((e) => ({
        text: e.textContent,
        rect: e.getBoundingClientRect().toJSON(),
      })),
      canvas: globalThis.document.querySelector("canvas")?.dataset,
    })),
  ) + "\n",
);
await browser.close();
