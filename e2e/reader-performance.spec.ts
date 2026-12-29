import { expect, test, type Page } from "@playwright/test";
import { PDFDocument, rgb } from "pdf-lib";

async function openPdf(page: Page, count: number) {
  const pdf = await PDFDocument.create();
  for (let index = 0; index < count; index += 1) {
    const sheet = pdf.addPage(
      index % 4 === 1 || index === count - 1 ? [540, 480] : [480, 640],
    );
    sheet.drawRectangle({
      x: 20,
      y: 20,
      width: 380,
      height: 380,
      color: rgb(0.2, 0.3, 0.8),
    });
  }
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Add PDFs" })).toBeEnabled();
  await page.locator('input[type="file"]').setInputFiles({
    name: "performance.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from(await pdf.save()),
  });
  await page.getByRole("link", { name: "performance.pdf" }).click();
  await expect(raster(page, 1)).toBeVisible();
}

const raster = (page: Page, number: number) =>
  page.locator(`[data-page="${number}"] canvas[data-rendered="true"]`);

test("keeps a bounded render window and restores a distant page in a 520-page PDF", async ({
  page,
}) => {
  await openPdf(page, 520);
  const board = page.getByRole("region", { name: "PDF pages" });
  const slots = board.locator("[data-page]");
  const input = page.getByRole("textbox", { name: "Page number" });
  expect(await slots.count()).toBeLessThan(9);
  const go = async (number: number) => {
    await input.fill(String(number));
    await input.press("Enter");
    await expect(raster(page, number)).toBeVisible();
    expect(await slots.count()).toBeLessThan(9);
  };
  await page.getByLabel("Reading mode").selectOption("single");
  const zoom = page.getByRole("textbox", { name: "Zoom percentage" });
  await zoom.fill("75");
  await zoom.press("Enter");
  await expect
    .poll(() =>
      raster(page, 1).evaluate(
        (node) => (node as HTMLCanvasElement).width / devicePixelRatio,
      ),
    )
    .toBeCloseTo(480, 0);
  const first = await raster(page, 1).elementHandle();
  await go(2);
  await go(1);
  // Recently detached canvases are moved from the cache back into the DOM.
  await expect
    .poll(() =>
      raster(page, 1).evaluate((canvas, earlier) => canvas === earlier, first),
    )
    .toBe(true);
  await page.getByLabel("Reading mode").selectOption("continuous");
  await go(200);
  await expect(raster(page, 1)).toHaveCount(0);
  for (const number of [38, 84, 176, 256, 350, 480, 520]) await go(number);
  await expect
    .poll(() =>
      first?.evaluate((canvas) => (canvas as HTMLCanvasElement).width),
    )
    .toBe(0);
  await first?.dispose();
  await page.reload();
  await expect(raster(page, 520)).toBeInViewport({ ratio: 0.2 });
  await expect(input).toHaveValue("520");
  expect(await slots.count()).toBeLessThan(9);
});

test("previews gesture zoom and redraws while keeping the same page point", async ({
  page,
  isMobile,
}) => {
  await openPdf(page, 4);
  await page.getByLabel("Reading mode").selectOption("single");
  const zoom = page.getByRole("textbox", { name: "Zoom percentage" });
  await zoom.fill("200");
  await zoom.press("Enter");
  const board = page.getByRole("region", { name: "PDF pages" });
  const image = raster(page, 1);
  await expect
    .poll(() => image.evaluate((node) => node.getBoundingClientRect().width))
    .toBeCloseTo(1280, 0);
  await expect
    .poll(() => image.evaluate((node) => (node as HTMLCanvasElement).width))
    .toBeGreaterThanOrEqual(1279);
  await board.evaluate((node) => {
    node.scrollLeft = 90;
    node.scrollTop = 200;
  });
  const point = await board.evaluate((node) => {
    const bounds = node.getBoundingClientRect();
    return {
      x: Math.round(bounds.left + node.clientWidth / 2),
      y: Math.round(bounds.top + node.clientHeight / 3),
    };
  });
  const documentPoint = () =>
    image.evaluate((node, focus) => {
      const bounds = node.getBoundingClientRect();
      return {
        x: (focus.x - bounds.left) / bounds.width,
        y: (focus.y - bounds.top) / bounds.height,
      };
    }, point);
  const before = await documentPoint();
  const first = await image.elementHandle();
  if (isMobile) {
    const session = await page.context().newCDPSession(page);
    const touchPoints = (gap: number) => [
      { x: point.x - gap, y: point.y, id: 1 },
      { x: point.x + gap, y: point.y, id: 2 },
    ];
    await session.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: touchPoints(44),
    });
    await session.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: touchPoints(55),
    });
    await session.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
    await session.detach();
  } else {
    const preview = await board.evaluate(async (node, focus) => {
      const canvas = node.querySelector("canvas")!;
      const width = canvas.getBoundingClientRect().width;
      node.dispatchEvent(
        new WheelEvent("wheel", {
          ctrlKey: true,
          deltaY: -55,
          clientX: focus.x,
          clientY: focus.y,
          cancelable: true,
        }),
      );
      for (let frame = 0; frame < 5; frame += 1) {
        await new Promise(requestAnimationFrame);
        if (canvas.getBoundingClientRect().width > width)
          return canvas === node.querySelector("canvas");
      }
      return false;
    }, point);
    expect(preview).toBe(true);
  }
  await expect
    .poll(async () => Number(await zoom.inputValue()))
    .toBeGreaterThan(220);
  await expect
    .poll(() => image.evaluate((canvas, earlier) => canvas !== earlier, first))
    .toBe(true);
  const after = await documentPoint();
  expect(Math.abs(after.x - before.x)).toBeLessThan(0.015);
  expect(Math.abs(after.y - before.y)).toBeLessThan(0.015);
  await first?.dispose();
});
