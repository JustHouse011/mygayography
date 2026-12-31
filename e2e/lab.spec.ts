import { test, expect } from "@playwright/test";
test("direct lab route, inspection controls and history", async ({ page }) => {
  await page.goto("/lab");
  await expect(
    page.getByRole("heading", { name: "Bound by nothing." }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Spine", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Spine", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Reset study" }).click();
  await expect(
    page.getByRole("button", { name: "Perspective" }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("link", { name: "THAMI DISH MY GAYOGRAPHY" }).click();
  await expect(
    page.getByRole("heading", { name: "My Gayography" }),
  ).toBeVisible();
  await page.goBack();
  await expect(
    page.getByRole("heading", { name: "Bound by nothing." }),
  ).toBeVisible();
  await page.goForward();
  await expect(
    page.getByRole("heading", { name: "My Gayography" }),
  ).toBeVisible();
});
test("reduced motion, keyboard and responsive screenshot", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/lab");
  await expect(
    page.getByRole("button", { name: "Reduced motion active" }),
  ).toBeDisabled();
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("link", { name: "Skip to content" }),
  ).toBeFocused();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
test("desktop and mobile review screenshot", async ({ page }, info) => {
  await page.goto("/lab");
  await expect(page.locator('canvas[data-ready="true"]')).toBeVisible({
    timeout: 60000,
  });
  await page.screenshot({
    path: `docs/previews/${info.project.name}.png`,
    fullPage: true,
  });
});
test("configuration failure stays readable", async ({ page }) => {
  await page.route("**/assets.json", (r) => r.abort());
  await page.goto("/lab");
  await expect(
    page.getByText("Asset configuration could not be loaded.", {
      exact: false,
    }),
  ).toBeVisible();
});
test("context loss exposes a recoverable static alternative", async ({
  page,
}) => {
  await page.goto("/lab");
  const canvas = page.locator("canvas");
  await expect(canvas).toHaveAttribute("data-ready", "true", {
    timeout: 60000,
  });
  await canvas.evaluate((c) =>
    c.dispatchEvent(new Event("webglcontextlost", { cancelable: true })),
  );
  await expect(
    page.getByRole("button", { name: "Restore 3D view" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Restore 3D view" }).click();
  await expect(page.locator("canvas")).toHaveAttribute("data-ready", "true", {
    timeout: 60000,
  });
});
