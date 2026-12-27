import { expect, test } from "@playwright/test";

test("loads the empty library without errors or horizontal overflow", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const response = await page.goto("/");

  expect(response?.ok()).toBe(true);
  await expect(page).toHaveTitle(/^Library · /);
  await expect(
    page.getByRole("heading", { name: "Document library" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "No documents yet" }),
  ).toBeVisible();
  const artwork = page.locator("main img");
  await expect
    .poll(() =>
      artwork.evaluate((element) => (element as HTMLImageElement).naturalWidth),
    )
    .toBeGreaterThan(0);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(await page.evaluate(() => innerWidth));
  expect(errors).toEqual([]);
});

test("persists theme on reload and tracks device color scheme in System mode", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  const html = page.locator("html");
  await expect(html).not.toHaveClass(/\bdark\b/);

  const themeButton = (theme: string) =>
    page.getByRole("button", { name: `Theme: ${theme}`, exact: true });
  await themeButton("System").press("Enter");
  const darkOption = page.getByRole("menuitemradio", { name: "Dark" });
  await darkOption.focus();
  await darkOption.press("Enter");
  await expect(html).toHaveClass(/\bdark\b/);
  await page.reload();
  await expect(themeButton("Dark")).toBeVisible();
  await expect(html).toHaveClass(/\bdark\b/);

  await themeButton("Dark").click();
  await page.getByRole("menuitemradio", { name: "System" }).click();
  await expect(html).not.toHaveClass(/\bdark\b/);
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(html).toHaveClass(/\bdark\b/);
});

test("opens routes from the responsive sidebar and restores focus", async ({
  page,
  isMobile,
}) => {
  await page.goto("/");

  if (isMobile) {
    const trigger = page.getByRole("button", { name: "Open navigation" });
    await trigger.click();
    const drawer = page.getByRole("dialog", { name: "Navigation" });
    await expect(drawer).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(drawer).toHaveCount(0);
    await expect(trigger).toBeFocused();
    await trigger.click();
    await drawer.getByRole("link", { name: "Appearance" }).click();
    await expect(drawer).toHaveCount(0);
  } else {
    await page.getByRole("button", { name: "Collapse sidebar" }).click();
    await expect(
      page.getByRole("button", { name: "Expand sidebar" }),
    ).toBeVisible();
    await page
      .getByRole("navigation", { name: "Main navigation" })
      .getByRole("link", { name: "Appearance" })
      .click();
  }

  await expect(page).toHaveURL(/\/appearance$/);
  await expect(page.getByRole("main")).toBeFocused();
  await expect(page.getByRole("heading", { name: "Appearance" })).toBeVisible();
  await page.getByText("Keep the workspace dark.").click();
  await expect(page.getByRole("radio", { name: "Dark" })).toBeChecked();
  await page.reload();
  await expect(page.getByRole("radio", { name: "Dark" })).toBeChecked();
  await page.goBack();
  await expect(
    page.getByRole("heading", { name: "Document library" }),
  ).toBeVisible();
});

test("recovers from an unknown route", async ({ page }) => {
  await page.goto("/missing");
  await expect(
    page.getByRole("heading", { name: "Page not found" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Back to library" }).click();
  await expect(
    page.getByRole("heading", { name: "Document library" }),
  ).toBeVisible();
});
