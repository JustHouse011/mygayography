import { test, expect, type Page } from "@playwright/test";
async function ready(page: Page) {
  await page.goto("/");
  await expect(page.locator("canvas")).toHaveAttribute("data-cover", "ready", {
    timeout: 90000,
  });
  await page.evaluate(() => document.fonts.ready);
  await expect(page.locator(".editorial-preview")).toHaveAttribute(
    "data-arrival-state",
    /settled|static/,
    { timeout: 60000 },
  );
  await page.waitForTimeout(250);
}
test("hero reveals the title with a stable region, touch/keyboard parity and restored textured artwork", async ({
  page,
}, info) => {
  test.setTimeout(180000);
  await ready(page);
  const canvas = page.locator("canvas");
  expect(
    await page
      .locator(".ed-hero-caption .ed-line-ink")
      .evaluateAll((lines) =>
        lines.every((line) => getComputedStyle(line).opacity === "1"),
      ),
  ).toBe(true);
  const initial = JSON.parse(
    (await canvas.getAttribute("data-editorial-pose"))!,
  );
  if (info.project.name === "desktop") {
    const region = JSON.parse((await canvas.getAttribute("data-hero-region"))!);
    await page.mouse.move(
      (region[0] + region[2]) / 2,
      (region[1] + region[3]) / 2,
    );
    await expect
      .poll(async () => Number(await canvas.getAttribute("data-hero-reveal")), {
        timeout: 30000,
      })
      .toBeGreaterThan(0.7);
    const revealed = JSON.parse(
      (await canvas.getAttribute("data-editorial-pose"))!,
    );
    expect(revealed.x).toBeGreaterThan(initial.x + 0.3);
    await page.waitForTimeout(600);
    await expect
      .poll(async () => Number(await canvas.getAttribute("data-hero-reveal")))
      .toBeGreaterThan(0.7);
    await page.mouse.move(5, 5);
  } else {
    await page.getByRole("button", { name: /Reveal title behind book/ }).tap();
    await expect
      .poll(async () => Number(await canvas.getAttribute("data-hero-reveal")), {
        timeout: 30000,
      })
      .toBeGreaterThan(0.7);
    await page.getByRole("button", { name: /Restore layered title/ }).tap();
  }
  await expect
    .poll(async () => Number(await canvas.getAttribute("data-hero-reveal")), {
      timeout: 30000,
    })
    .toBeLessThan(0.04);
  await page.keyboard.press("Tab");
  await page.getByRole("button", { name: /Reveal title behind book/ }).focus();
  await expect
    .poll(async () => Number(await canvas.getAttribute("data-hero-reveal")), {
      timeout: 30000,
    })
    .toBeGreaterThan(0.7);
  await page.keyboard.press("Escape");
  await expect
    .poll(async () => Number(await canvas.getAttribute("data-hero-reveal")), {
      timeout: 30000,
    })
    .toBeLessThan(0.04);
  await expect(canvas).toHaveAttribute("data-primary-textured", "true");
  await expect(canvas).toHaveAttribute("data-cover", "ready");
  await expect(
    page.getByRole("heading", { name: "My Gayography", exact: true }),
  ).toBeVisible();
});
test("wireframe echoes follow translation, rotation and reversal, remain bounded and decay at rest", async ({
  page,
}) => {
  test.setTimeout(240000);
  await ready(page);
  const canvas = page.locator("canvas"),
    identity = await canvas.getAttribute("data-book-instance");
  const samples = await page.evaluate(async () => {
    const canvas = document.querySelector("canvas")!;
    const top = document.getElementById("story")!.offsetTop;
    const end = document.getElementById("preface")!.offsetTop;
    const result: {
      echoes: number;
      angular: number;
      history: number;
      textured: string | undefined;
    }[] = [];
    for (const direction of [1, -1])
      for (let i = 0; i <= 15; i++) {
        window.scrollTo({
          top: top + (end - top) * (direction === 1 ? i / 15 : 1 - i / 15),
          behavior: "instant",
        });
        await new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(resolve)),
        );
        result.push({
          echoes: Number(canvas.dataset.trailEchoes),
          angular: Number(canvas.dataset.trailAngular),
          history: Number(canvas.dataset.trailHistory),
          textured: canvas.dataset.primaryTextured,
        });
      }
    return result;
  });
  expect(Math.max(...samples.map((s) => s.echoes))).toBeGreaterThan(0);
  expect(Math.max(...samples.map((s) => s.angular))).toBeGreaterThan(0.03);
  expect(Math.max(...samples.map((s) => s.history))).toBeLessThanOrEqual(18);
  expect(samples.every((s) => s.textured === "true")).toBe(true);
  await expect
    .poll(async () => Number(await canvas.getAttribute("data-trail-echoes")), {
      timeout: 30000,
    })
    .toBe(0);
  await expect(canvas).toHaveAttribute("data-book-instance", identity!);
});
test("all cinematic headings and editorial text have motion roles while reading mode stays calm", async ({
  page,
}) => {
  test.setTimeout(180000);
  await ready(page);
  const coverage = await page.evaluate(() => ({
    headings: [
      ...document.querySelectorAll<HTMLElement>(
        ".editorial-document h1,.editorial-document h2",
      ),
    ]
      .filter((e) => e.dataset.glitterHeading !== "true")
      .map((e) => e.id),
    paragraphs: [
      ...document.querySelectorAll<HTMLElement>(".editorial-document p"),
    ]
      .filter((e) => !e.dataset.motionRole)
      .map((e) => e.textContent?.slice(0, 30)),
    footer: [
      ...document.querySelectorAll<HTMLElement>(".ed-footer span,.ed-footer a"),
    ].every((e) => e.dataset.motionRole),
  }));
  expect(coverage).toEqual({ headings: [], paragraphs: [], footer: true });
  await page.getByRole("button", { name: /Read the full Preface/ }).click();
  const reader = page.getByRole("dialog");
  await expect(reader).toBeVisible();
  expect(await reader.locator(".ed-lines,[data-motion-role]").count()).toBe(0);
  const selected = await reader
    .locator("p")
    .first()
    .evaluate((e) => {
      const range = document.createRange();
      range.selectNodeContents(e);
      const selection = getSelection()!;
      selection.removeAllRanges();
      selection.addRange(range);
      return selection.toString();
    });
  expect(selected.length).toBeGreaterThan(3);
  await page.getByRole("button", { name: /Close reading mode/ }).click();
  await expect(reader).not.toBeVisible();
});
test("reduced motion offers a simple reveal without trails and fallback retains readable content", async ({
  page,
}) => {
  test.setTimeout(180000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await ready(page);
  const canvas = page.locator("canvas");
  await page.getByRole("button", { name: /Reveal title behind book/ }).click();
  await expect
    .poll(async () => Number(await canvas.getAttribute("data-hero-reveal")), {
      timeout: 30000,
    })
    .toBeGreaterThan(0.9);
  await expect(canvas).toHaveAttribute("data-trail-echoes", "0");
  await expect(page.locator("#human-title")).toHaveAttribute(
    "data-text-phase",
    "static",
  );
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = (() =>
      null) as typeof HTMLCanvasElement.prototype.getContext;
  });
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "My Gayography", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("3D is unavailable.", { exact: false }),
  ).toBeVisible();
  await page.getByRole("button", { name: /Reveal title behind book/ }).click();
  await expect(page.locator(".editorial-preview")).toHaveAttribute(
    "data-hero-pinned",
    "true",
  );
  await page.getByRole("button", { name: /Read the full Preface/ }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
});
