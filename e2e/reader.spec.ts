import { expect, test, type Page } from "@playwright/test";
import { PDFDocument, rgb } from "pdf-lib";
import { protectedPdf, testPdfPassword } from "./fixtures/protected-pdf";

async function readerSpecimen() {
  const pdf = await PDFDocument.create();
  for (let index = 0; index < 5; index += 1) {
    const sheet = pdf.addPage([480, index === 2 ? 540 : 640]);
    sheet.drawRectangle({
      x: 12,
      y: 12,
      width: sheet.getWidth() - 24,
      height: sheet.getHeight() - 24,
      color: rgb(0.2, 0.3, 0.8),
    });
  }
  return {
    name: "reader.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from(await pdf.save()),
  };
}

async function importFiles(
  page: Page,
  file: { name: string; mimeType: string; buffer: Buffer },
) {
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Add PDFs" })).toBeEnabled();
  await page.locator('input[type="file"]').setInputFiles(file);
}

test("renders pages, changes layouts and saves position across history and reload", async ({
  page,
}) => {
  await importFiles(page, await readerSpecimen());
  await page.getByRole("link", { name: "reader.pdf" }).click();
  await expect(page).toHaveURL(/\/read\//);
  await expect(page.getByRole("heading", { name: "reader.pdf" })).toBeVisible();
  const board = page.getByRole("region", { name: "PDF pages" });
  const canvas = (number: number) =>
    board.getByRole("img", { name: `PDF page ${number}`, exact: true });
  const pageNumber = page.getByRole("textbox", { name: "Page number" });
  await expect(canvas(1)).toHaveAttribute("data-rendered", "true");
  const pixel = await canvas(1).evaluate((node) => {
    const surface = node as HTMLCanvasElement;
    return Array.from(
      surface
        .getContext("2d")!
        .getImageData(
          Math.floor(surface.width / 2),
          Math.floor(surface.height / 2),
          1,
          1,
        ).data,
    );
  });
  expect(pixel[0]).toBe(51);
  expect(pixel.slice(2)).toEqual([204, 255]);
  await board.evaluate((node) => {
    const first = node.querySelector<HTMLElement>('[data-page="1"]')!;
    node.scrollTop = 20 + 2 * (first.getBoundingClientRect().height + 16);
  });
  await expect(pageNumber).toHaveValue("3");

  const mode = page.getByLabel("Reading mode");
  await mode.selectOption("single");
  await expect(board.locator("[data-page]")).toHaveCount(1);
  await expect(canvas(3)).toHaveAttribute("data-rendered", "true");
  await page.getByRole("button", { name: "Next page" }).click();
  await expect(pageNumber).toHaveValue("4");
  await pageNumber.fill("2");
  await pageNumber.press("Enter");
  await expect(canvas(2)).toHaveAttribute("data-rendered", "true");

  const zoom = page.getByRole("textbox", { name: "Zoom percentage" });
  await zoom.fill("125");
  await zoom.press("Enter");
  await expect(zoom).toHaveValue("125");
  await expect(canvas(2)).toHaveAttribute("data-rendered", "true");
  const paper = board.locator('[data-page="2"]');
  const before = (await paper.boundingBox())!;
  await page.getByRole("button", { name: "Rotate clockwise" }).click();
  await expect(canvas(2)).toHaveAttribute("data-rotation", "90");
  const after = (await paper.boundingBox())!;
  expect(after.width).toBeCloseTo(before.height, 0);
  expect(after.height).toBeCloseTo(before.width, 0);
  await page.getByRole("button", { name: "Zoom in" }).click();
  await expect(zoom).toHaveValue("150");
  await page.getByRole("button", { name: "Zoom out" }).click();
  await expect(zoom).toHaveValue("125");
  await page.getByRole("button", { name: "Fit width" }).click();
  await expect(page.getByRole("button", { name: "Fit width" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  const fitted = await board.evaluate((node) => {
    const paper = node.querySelector('[data-page="2"]')!;
    return node.clientWidth - paper.getBoundingClientRect().width;
  });
  expect(fitted).toBeGreaterThanOrEqual(40);
  expect(fitted).toBeLessThan(44);
  await page.getByRole("button", { name: "Fit page" }).click();
  await mode.selectOption("spread");
  await expect(board.locator("[data-page]")).toHaveCount(2);
  await expect(canvas(1)).toHaveAttribute("data-rendered", "true");
  await page.getByRole("button", { name: "Next page" }).click();
  await expect(canvas(3)).toHaveAttribute("data-rendered", "true");
  await expect(canvas(4)).toHaveAttribute("data-rendered", "true");

  const fullscreen = page.getByRole("button", { name: "Enter fullscreen" });
  if (await fullscreen.isVisible()) {
    await fullscreen.click();
    await page.getByRole("button", { name: "Exit fullscreen" }).click();
    await expect(fullscreen).toBeVisible();
  }

  await page.goBack();
  await expect(
    page.getByRole("heading", { name: "Document library" }),
  ).toBeVisible();
  await page.goForward();
  await expect(pageNumber).toHaveValue("3");
  await page.reload();
  await expect(pageNumber).toHaveValue("3");
  await expect(canvas(3)).toHaveAttribute("data-rendered", "true");
  await page.getByRole("link", { name: "Back to library" }).click();
  await page.getByRole("button", { name: "Recent", exact: true }).click();
  await expect(page.getByRole("link", { name: "reader.pdf" })).toBeVisible();
});

test("unlocks encrypted originals at import and on every open", async ({
  page,
}) => {
  await importFiles(page, {
    name: "protected.pdf",
    mimeType: "application/pdf",
    buffer: protectedPdf,
  });
  const password = page.getByLabel("PDF password");
  const unlock = page.getByRole("button", { name: "Unlock PDF", exact: true });
  await password.fill("wrong");
  await unlock.click();
  await expect(page.getByText("Incorrect password. Try again.")).toBeVisible();
  await password.fill(testPdfPassword);
  await unlock.click();
  await expect(page.getByText("Import complete · 1 of 1 saved")).toBeVisible();
  await expect(
    page.getByRole("list", { name: "Saved PDFs" }).locator("img"),
  ).toHaveCount(0);
  await page.getByRole("link", { name: "protected.pdf" }).click();
  await expect(password).toBeVisible();
  await password.fill(testPdfPassword);
  await unlock.click();
  await expect(
    page.getByRole("img", { name: "PDF page 1", exact: true }),
  ).toHaveAttribute("data-rendered", "true");
  await page.reload();
  await expect(password).toBeVisible();
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(page.getByText("Password entry canceled.")).toBeVisible();
  await page.getByRole("button", { name: "Retry PDF" }).click();
  await expect(password).toBeVisible();
});

test("recovers when a page cannot render and when a requested document is missing", async ({
  page,
}) => {
  await importFiles(page, await readerSpecimen());
  await expect(page.getByRole("link", { name: "reader.pdf" })).toBeVisible();
  await page.evaluate(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    let failed = false;
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      ...args: Parameters<typeof getContext>
    ) {
      if (!failed && this.getAttribute("role") === "img") {
        failed = true;
        throw new Error("Simulated render failure");
      }
      return getContext.apply(this, args);
    } as typeof getContext;
  });
  await page.getByRole("link", { name: "reader.pdf" }).click();
  const first = page.getByRole("article", { name: "Page 1", exact: true });
  await expect(first.getByRole("alert")).toHaveText(
    "Page 1 could not be rendered.",
  );
  await first.getByRole("button", { name: "Retry page" }).click();
  await expect(first.getByRole("img")).toHaveAttribute("data-rendered", "true");
  await page.goto("/read/nonexistent");
  await expect(
    page.getByRole("heading", { name: "Unable to open PDF" }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Retry PDF" })).toBeVisible();
  await page.getByRole("link", { name: "Back to library" }).click();
  await expect(page.getByRole("link", { name: "reader.pdf" })).toBeVisible();
});
