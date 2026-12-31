import { chromium } from "@playwright/test";
import { writeFile } from "node:fs/promises";
import process from "node:process";
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ reducedMotion: "reduce" });
  await page.addInitScript(() => {
    globalThis.HTMLCanvasElement.prototype.getContext = () => null;
  });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("http://127.0.0.1:5185/");
  await page.locator("#arrival-title").waitFor({ timeout: 120000 });
  await page.evaluate(() => globalThis.document.fonts.ready);
  const home = await page.evaluate(() => ({
    title: globalThis.document.querySelector("h1")?.getAttribute("aria-label"),
    sections: globalThis.document.querySelectorAll(".ed-section").length,
    font: globalThis.getComputedStyle(globalThis.document.querySelector("h1"))
      .fontFamily,
    weight: globalThis.getComputedStyle(globalThis.document.querySelector("h1"))
      .fontWeight,
    laboratoryLinks:
      globalThis.document.querySelectorAll('a[href^="/lab"]').length,
    purchasePlaceholders: globalThis.document.querySelectorAll(
      ".ed-purchase,.ed-purchase-note",
    ).length,
  }));
  await page.reload();
  await page.locator("#arrival-title").waitFor();
  const laboratories = [];
  for (const path of ["/lab", "/lab/editorial"]) {
    await page.goto(`http://127.0.0.1:5185${path}`);
    await page.getByRole("heading", { name: "Uncharted territory." }).waitFor();
    laboratories.push({ path, unavailable: true });
  }
  const result = {
    url: "http://127.0.0.1:5185/",
    home,
    refresh: true,
    laboratories,
    errors,
  };
  await writeFile(
    "docs/previews/phase-3/production-smoke.json",
    JSON.stringify(result, null, 2),
  );
  if (
    home.sections !== 7 ||
    home.weight !== "900" ||
    home.laboratoryLinks ||
    home.purchasePlaceholders ||
    errors.length
  )
    throw Error(JSON.stringify(result));
  process.stdout.write(JSON.stringify(result, null, 2) + "\n");
} finally {
  await browser.close();
}
