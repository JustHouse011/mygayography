import { test, expect } from "@playwright/test";
import { writeFile, mkdir } from "node:fs/promises";
const compositions = [
  ["hero", "The Hero"],
  ["exhibition", "Luxury Product Exhibition"],
  ["geography", "The Geography of Becoming"],
  ["portrait", "Behind the Words"],
  ["inspection", "Book Inspection"],
];
test("approved artwork, five compositions and review captures", async ({
  page,
}, info) => {
  test.setTimeout(360000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/lab");
  const canvas = page.locator("canvas");
  await expect(canvas).toHaveAttribute("data-cover", "ready", {
    timeout: 60000,
  });
  expect(Number(await canvas.getAttribute("data-cover-ratio"))).toBeCloseTo(
    2 / 3,
    12,
  );
  await expect(
    page.getByText("Approved cover and portrait loaded.", { exact: false }),
  ).toBeVisible();
  const observations = [];
  for (const [id, name] of compositions) {
    await page
      .getByRole("navigation", { name: "Cinematic compositions" })
      .getByRole("button", { name })
      .click();
    await expect(canvas).toHaveAttribute("data-composition", id);
    await expect(canvas).toHaveAttribute("data-settled", "true", {
      timeout: 60000,
    });
    await expect(canvas).toHaveAttribute("data-view-settled", "true", {
      timeout: 60000,
    });
    if (id === "portrait") {
      await expect(
        page.getByRole("img", {
          name: "Thami Dish in silver chainmail",
          exact: false,
        }),
      ).toBeVisible();
      expect(
        await page
          .locator(".portrait-artwork")
          .evaluate((i: HTMLImageElement) => i.naturalWidth / i.naturalHeight),
      ).toBe(2 / 3);
    }
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.locator(".stage").screenshot({
      path: `docs/previews/phase-2a/${info.project.name}-${id}.png`,
    });
    await page.waitForFunction((id) => {
      const m = document.querySelector("canvas")?.getAttribute("data-metrics");
      return m && JSON.parse(m).composition === id;
    }, id);
    observations.push(JSON.parse((await canvas.getAttribute("data-metrics"))!));
  }
  await page.getByLabel("Rendering quality").selectOption("detail");
  await page.getByRole("button", { name: "Front", exact: true }).click();
  await page.getByLabel("Proximity").fill("1.55");
  await expect(canvas).toHaveAttribute("data-view", "front");
  await expect(canvas).toHaveAttribute("data-view-settled", "true");
  await expect(canvas).toHaveAttribute("data-settled", "true");
  await canvas.screenshot({
    path: `docs/previews/phase-2a/${info.project.name}-cover-closeup.png`,
  });
  for (const [view, name] of [
    ["spine", "Spine"],
    ["pages", "Page edges"],
  ]) {
    await page.getByLabel("Proximity").fill("1.2");
    await page.getByRole("button", { name, exact: true }).click();
    await expect(canvas).toHaveAttribute("data-view", view);
    await expect(canvas).toHaveAttribute("data-view-settled", "true");
    await canvas.screenshot({
      path: `docs/previews/phase-2a/${info.project.name}-${view}-closeup.png`,
    });
  }
  await mkdir("docs/previews/phase-2a", { recursive: true });
  await writeFile(
    `docs/previews/phase-2a/${info.project.name}-software-rendering.json`,
    JSON.stringify(
      {
        renderer: "Chromium SwiftShader (software)",
        viewport: page.viewportSize(),
        observations,
      },
      null,
      2,
    ),
  );
  expect(errors).toEqual([]);
});
test("failed artwork has visible error and retry", async ({ page }) => {
  await page.route("**/assets/book/*.webp", (r) => r.abort());
  await page.goto("/lab");
  await expect(page.getByRole("alert")).toContainText(
    "Approved cover could not be loaded",
  );
  await expect(
    page.getByRole("button", { name: "Retry assets" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Bound by nothing." }),
  ).toBeVisible();
});
test("portrait failure preserves the book study", async ({ page }) => {
  await page.route("**/assets/portraits/*.webp", (r) => r.abort());
  await page.goto("/lab");
  await expect(page.getByRole("alert")).toContainText(
    "Approved portrait could not be loaded",
  );
  await expect(page.locator("canvas")).toHaveAttribute("data-cover", "ready", {
    timeout: 60000,
  });
});
test("WebGL unavailable retains approved static artwork", async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      type: string,
      ...args: unknown[]
    ) {
      if (type.includes("webgl")) return null;
      return Reflect.apply(original, this, [type, ...args]);
    } as typeof original;
  });
  await page.goto("/lab");
  await expect(page.getByTestId("webgl-fallback")).toBeVisible({
    timeout: 60000,
  });
  await expect(
    page.getByTestId("webgl-fallback").getByRole("img"),
  ).toBeVisible();
  await page.getByRole("button", { name: /Behind the Words/ }).click();
  await expect(page.locator(".portrait-artwork")).toBeVisible();
});

test("pointer and touch orbit reset even when preset values are unchanged", async ({
  page,
}, info) => {
  await page.goto("/lab");
  const canvas = page.locator("canvas");
  await expect(canvas).toHaveAttribute("data-settled", "true", {
    timeout: 60000,
  });
  const initial = JSON.parse(
    (await canvas.getAttribute("data-camera"))!,
  ) as number[];
  await canvas.scrollIntoViewIfNeeded();
  const bounds = (await canvas.boundingBox())!;
  const x = bounds.x + bounds.width * 0.5;
  const y = bounds.y + bounds.height * 0.5;
  if (info.project.name === "mobile") {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x, y }],
    });
    for (let i = 1; i <= 4; i++)
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [{ x: x + i * 20, y }],
      });
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
  } else {
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 100, y, { steps: 8 });
    await page.mouse.up();
  }
  await expect
    .poll(
      async () =>
        Math.abs(
          JSON.parse((await canvas.getAttribute("data-camera"))!)[0] -
            initial[0],
        ),
      { timeout: 30000 },
    )
    .toBeGreaterThan(0.1);
  await page.getByRole("button", { name: "Reset study" }).click();
  await expect
    .poll(
      async () =>
        Math.abs(JSON.parse((await canvas.getAttribute("data-camera"))!)[0]),
      { timeout: 30000 },
    )
    .toBeLessThan(0.01);
});
