import { expect, test } from "@playwright/test";
import { mkdir } from "node:fs/promises";

test("capture all book spreads at desktop and mobile sizes", async ({
  page,
}) => {
  test.setTimeout(300000);
  const output =
    "C:\\Users\\Bongani Nombamba\\.copilot\\session-state\\30d9d3b1-cbcb-4811-aa1c-3c5ba7a63b75\\files\\book-pages";
  await mkdir(output, { recursive: true });

  for (const [label, viewport] of [
    ["desktop", { width: 1440, height: 1000 }],
    ["mobile", { width: 390, height: 844 }],
  ] as const) {
    await page.setViewportSize(viewport);
    await page.goto("/");
    const canvas = page.locator("canvas[data-cover='ready']");
    await expect(canvas).toHaveCount(1, { timeout: 90000 });
    await expect(page.locator("#mg-cinematic-loader")).toHaveCount(0, {
      timeout: 30000,
    });

    for (let spread = 0; spread <= 8; spread++) {
      const location =
        spread <= 4
          ? {
              section: "becoming",
              fraction: 0.1 + (spread / 4) * 0.55,
              chapter: "becoming",
            }
          : {
              section: "preface",
              fraction: 0.26 + ((spread - 4) / 4) * 0.51,
              chapter: "preface",
            };
      await page.locator(`#${location.section}`).evaluate(
        (section, fraction) => {
          window.scrollTo({
            top: section.getBoundingClientRect().top + window.scrollY +
              section.clientHeight * fraction,
            behavior: "instant",
          });
        },
        location.fraction,
      );
      await expect(canvas).toHaveAttribute(
        "data-editorial-chapter",
        location.chapter,
      );
      await expect
        .poll(async () => Number(await canvas.getAttribute("data-book-open")))
        .toBeGreaterThan(0.7);
      await page.waitForTimeout(300);
      await page.screenshot({
        path: `${output}\\${label}-spread-${String(spread).padStart(2, "0")}.png`,
      });
    }
  }
});
