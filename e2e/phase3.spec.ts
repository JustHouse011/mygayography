import { test, expect } from "@playwright/test";
test("production editorial, real Inter Black, transparent author, reversible glitter and reader", async ({
  page,
}, info) => {
  test.setTimeout(300000);
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "My Gayography", exact: true }),
  ).toBeVisible({ timeout: 45000 });
  await page.evaluate(() => document.fonts.ready);
  const font = await page.locator("h1.ed-title").evaluate((e) => ({
    family: getComputedStyle(e).fontFamily,
    weight: getComputedStyle(e).fontWeight,
    loaded: document.fonts.check("900 24px Inter"),
  }));
  expect(font.family).toContain("Inter");
  expect(font.weight).toBe("900");
  expect(font.loaded).toBe(true);
  await expect(
    page.getByRole("heading", {
      name: "A Love Letter to My Queers",
      exact: true,
    }),
  ).toHaveCount(1);
  await expect(page.getByRole("button", { name: "Get your copy" })).toHaveCount(
    0,
  );
  const canvas = page.locator("canvas");
  await expect(canvas).toHaveAttribute("data-cover", "ready", {
    timeout: 90000,
  });
  await expect(page.locator("#mg-cinematic-loader")).toHaveCount(0, {
    timeout: 15000,
  });
  const identity = await canvas.getAttribute("data-book-instance");
  for (const id of ["human", "author", "story", "human", "arrival"]) {
    await page.locator(`#${id}`).evaluate((e) =>
      window.scrollTo({
        top: e.getBoundingClientRect().top + scrollY,
        behavior: "instant",
      }),
    );
    await expect(page.locator(".editorial-preview")).toHaveAttribute(
      "data-active-chapter",
      id,
      { timeout: 30000 },
    );
    await expect(canvas).toHaveAttribute("data-editorial-chapter", id, {
      timeout: 30000,
    });
  }
  expect(await canvas.getAttribute("data-book-instance")).toBe(identity);
  await expect(canvas).toHaveCount(1);
  const human = page.locator("#human-title");
  const heading = await human.evaluate((e) => ({
    top: e.getBoundingClientRect().top + scrollY,
    height: e.getBoundingClientRect().height,
    viewport: innerHeight,
  }));
  await page.evaluate(
    (top) => window.scrollTo({ top, behavior: "instant" }),
    heading.top - heading.viewport * 0.9,
  );
  await expect(human).toHaveAttribute("data-text-phase", "convergence");
  await page.evaluate(
    (top) => window.scrollTo({ top, behavior: "instant" }),
    heading.top + heading.height + heading.viewport * 0.1,
  );
  await expect(human).toHaveAttribute("data-text-phase", "dispersion");
  await page.locator("#human").evaluate((e) =>
    window.scrollTo({
      top: e.getBoundingClientRect().top + scrollY,
      behavior: "instant",
    }),
  );
  await expect(human).toHaveAttribute("data-text-phase", "settled");
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await expect(canvas).toHaveAttribute("data-editorial-chapter", "arrival");
  if (info.project.name === "desktop") {
    await page.mouse.move(250, 350);
    await expect
      .poll(async () =>
        Number(await canvas.getAttribute("data-glitter-pointer")),
      )
      .toBeGreaterThan(0.5);
    await page.mouse.move(1400, 900);
    await expect
      .poll(async () =>
        Number(await canvas.getAttribute("data-glitter-points")),
      )
      .toBeGreaterThan(0);
  }
  await page.locator("#author").scrollIntoViewIfNeeded();
  await expect
    .poll(async () => Number(await canvas.getAttribute("data-glitter-points")))
    .toBeGreaterThan(0);
  const portrait = page.locator(".ed-author-portrait");
  await expect(portrait).toHaveAttribute("src", /transparent.webp/);
  const alpha = await portrait.evaluate(async (e) => {
    const image = e as HTMLImageElement;
    await image.decode();
    const c = document.createElement("canvas");
    c.width = image.naturalWidth;
    c.height = image.naturalHeight;
    const ctx = c.getContext("2d")!;
    ctx.drawImage(image, 0, 0);
    return ctx.getImageData(0, 0, 1, 1).data[3];
  });
  expect(alpha).toBe(0);
  await page.locator("#preface").scrollIntoViewIfNeeded();
  await page.getByRole("button", { name: /Read the full Preface/ }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("button", { name: /Close reading mode/ }).click();
  await page.reload();
  await expect(page.locator("#main")).toBeVisible();
});
test("responsive text fits six viewports with static accessible fallback", async ({
  page,
}) => {
  test.setTimeout(300000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = (() =>
      null) as typeof HTMLCanvasElement.prototype.getContext;
  });
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);
  await expect(
    page.locator(".ed-author-name > span .ed-char-ink"),
  ).toHaveCount(2);
  for (const [width, height] of [
    [1920, 1080],
    [1440, 1000],
    [1280, 800],
    [820, 1180],
    [390, 844],
    [844, 390],
  ]) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(250);
    const overflow = await page.evaluate(() => ({
      page: document.documentElement.scrollWidth > innerWidth,
      words: [
        ...document.querySelectorAll<HTMLElement>(
          ".ed-title span,.ed-human-type,.ed-author-name span,.ed-territories span",
        ),
      ]
        .filter((e) => {
          const r = document.createRange();
          r.selectNodeContents(e);
          const b = r.getBoundingClientRect();
          return b.left < -2 || b.right > innerWidth + 2;
        })
        .map((e) => e.textContent),
    }));
    expect(overflow, `${width}x${height}`).toEqual({ page: false, words: [] });
  }
  await expect(
    page.getByRole("heading", {
      name: "A Love Letter to My Queers",
      exact: true,
    }),
  ).toHaveCSS("opacity", "1");
});
