import { chromium } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
import process from "node:process";
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ reducedMotion: "reduce" });
  await page.addInitScript(() => {
    globalThis.HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.goto("http://127.0.0.1:5174/", { timeout: 120000 });
  await page.locator("#arrival-title").waitFor({ timeout: 120000 });
  await page.evaluate(() => globalThis.document.fonts.ready);
  const results = [];
  for (const [width, height] of [
    [1920, 1080],
    [1440, 1000],
    [1280, 800],
    [820, 1180],
    [390, 844],
    [844, 390],
  ]) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(400);
    if (width === 844)
      await page.screenshot({
        path: "docs/previews/phase-3e/landscape-static.png",
        timeout: 60000,
      });
    results.push(
      await page.evaluate(() => {
        const selectors =
          ".ed-title span,.ed-human-type,.ed-author-name span,.ed-territories span";
        const words = [...globalThis.document.querySelectorAll(selectors)].map(
          (element) => {
            const range = globalThis.document.createRange();
            range.selectNodeContents(element);
            const r = range.getBoundingClientRect();
            return {
              text: element.textContent,
              left: r.left,
              right: r.right,
              top: r.top,
              bottom: r.bottom,
            };
          },
        );
        const keywords = words.filter((word) =>
          [
            "IDENTITY",
            "Love",
            "BELONGING",
            "Vulnerability",
            "COURAGE",
            "Freedom.",
          ].includes(word.text.trim()),
        );
        const collisions = [];
        for (let i = 0; i < keywords.length; i++)
          for (let j = i + 1; j < keywords.length; j++) {
            const a = keywords[i],
              b = keywords[j];
            if (
              a.left < b.right &&
              a.right > b.left &&
              a.top < b.bottom &&
              a.bottom > b.top
            )
              collisions.push([a.text, b.text]);
          }
        const textBounds = [
          ...globalThis.document.querySelectorAll(
            ".editorial-document h1,.editorial-document h2,.editorial-document p,.editorial-document button,.ed-header a,.ed-header button,.ed-footer a",
          ),
        ]
          .map((element) => {
            const visual = element.querySelector(".ed-lines") ?? element;
            const range = globalThis.document.createRange();
            range.selectNodeContents(visual);
            const r = range.getBoundingClientRect();
            return {
              text: visual.textContent.trim().slice(0, 100),
              left: r.left,
              right: r.right,
              height: r.height,
            };
          })
          .filter((item) => item.height > 0);
        return {
          viewport: [globalThis.innerWidth, globalThis.innerHeight],
          horizontalOverflow:
            globalThis.document.documentElement.scrollWidth >
            globalThis.innerWidth,
          clippedWords: words.filter(
            (word) => word.left < -2 || word.right > globalThis.innerWidth + 2,
          ),
          keywordCollisions: collisions,
          clippedEditorialText: textBounds.filter(
            (item) => item.left < -2 || item.right > globalThis.innerWidth + 2,
          ),
          editorialTextElementsChecked: textBounds.length,
          words,
        };
      }),
    );
  }
  await mkdir("docs/previews/phase-3e", { recursive: true });
  await writeFile(
    "docs/previews/phase-3e/responsive-audit.json",
    JSON.stringify(results, null, 2),
  );
  process.stdout.write(
    JSON.stringify(
      results.map(
        ({
          viewport,
          horizontalOverflow,
          clippedWords,
          keywordCollisions,
        }) => ({
          viewport,
          horizontalOverflow,
          clippedWords,
          keywordCollisions,
        }),
      ),
      null,
      2,
    ) + "\n",
  );
} finally {
  await browser.close();
}
