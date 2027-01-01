import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { PDFDocument, PDFName, PDFString, StandardFonts } from "pdf-lib";

async function documentWithLinks() {
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const pages = Array.from({ length: 8 }, () => pdf.addPage([480, 640]));
  const lines = [
    [
      "Alpha needle",
      "sentence continues here",
      "External reference",
      "Jump to the last page",
    ],
    ["NEEDLE and needlessly", "A second selectable line"],
    ...Array.from({ length: 5 }, (_, index) => [
      `Intervening page ${index + 3}`,
    ]),
    ["Last needle"],
  ];
  for (const [index, sheet] of pages.entries()) {
    for (const [line, phrase] of lines[index]!.entries()) {
      sheet.drawText(phrase, { x: 40, y: 590 - line * 34, font, size: 20 });
    }
  }
  const ctx = pdf.context;
  const links = [
    ctx.obj({
      Type: "Annot",
      Subtype: "Link",
      Rect: [38, 517, 221, 545],
      Border: [0, 0, 0],
      A: { S: "URI", URI: PDFString.of("https://example.test/reference") },
    }),
    ctx.obj({
      Type: "Annot",
      Subtype: "Link",
      Rect: [38, 482, 242, 511],
      Border: [0, 0, 0],
      Dest: [pages[7]!.ref, PDFName.of("Fit")],
    }),
    ctx.obj({
      Type: "Annot",
      Subtype: "Link",
      Rect: [38, 448, 221, 477],
      Border: [0, 0, 0],
      A: { S: "URI", URI: PDFString.of("javascript:alert(1)") },
    }),
  ];
  pages[0]!.node.set(
    PDFName.of("Annots"),
    ctx.obj(links.map((entry) => ctx.register(entry))),
  );
  return Buffer.from(await pdf.save());
}

async function openPdf(page: Page, buffer: Buffer, name = "selectable.pdf") {
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Add PDFs" })).toBeEnabled();
  await page
    .locator('input[type="file"]')
    .setInputFiles({ name, mimeType: "application/pdf", buffer });
  await page.getByRole("link", { name, exact: true }).click();
  await expect(page.getByRole("heading", { name, exact: true })).toBeVisible();
  await expect(
    page.getByRole("toolbar", { name: "PDF reading controls" }),
  ).toBeVisible();
}

test("searches virtualized pages, highlights matches and honors filters and keyboard commands", async ({
  page,
}) => {
  await openPdf(page, await documentWithLinks());
  await page.getByRole("region", { name: "PDF pages" }).focus();
  await page.keyboard.press("Control+f");
  const search = page.getByRole("searchbox", { name: "Search PDF text" });
  await expect(search).toBeFocused();
  await search.fill("needle sentence");
  const status = page
    .getByRole("region", { name: "Find in PDF" })
    .getByRole("status");
  await expect(status).toHaveText("1 of 1 matches");
  await expect(
    page.locator('[data-page="1"] .pdf-find-marker[data-active="true"]'),
  ).toHaveCount(2);
  await search.fill("needle");
  await expect(status).toHaveText("1 of 4 matches");
  await page.getByLabel("Match case").check();
  await expect(status).toHaveText("1 of 3 matches");
  await page.getByLabel("Whole words").check();
  await expect(status).toHaveText("1 of 2 matches");
  await search.press("Shift+Enter");
  await expect(status).toHaveText("2 of 2 matches");
  await expect(page.getByRole("textbox", { name: "Page number" })).toHaveValue(
    "8",
  );
  await expect(
    page.locator('[data-page="8"] .pdf-find-marker[data-active="true"]'),
  ).toBeInViewport();
  await search.press("Enter");
  await expect(page.getByRole("textbox", { name: "Page number" })).toHaveValue(
    "1",
  );
  await expect(
    page.locator('[data-page="1"] .pdf-find-marker[data-active="true"]'),
  ).toBeInViewport();
  await search.press("Escape");
  await expect(search).toHaveCount(0);
  await expect(page.locator(".pdf-find-marker")).toHaveCount(0);
});

test("selects and copies multiple lines and pages at their rendered positions", async ({
  page,
  isMobile,
}) => {
  await openPdf(page, await documentWithLinks());
  await page.getByRole("button", { name: "Fit width", exact: true }).click();
  const first = page
    .locator('[data-page="1"] [data-pdf-run]')
    .filter({ hasText: "Alpha needle" });
  const line = page
    .locator('[data-page="1"] [data-pdf-run]')
    .filter({ hasText: "sentence continues here" });
  await expect(first).toBeVisible();
  await expect(line).toBeVisible();
  const x = await first.evaluate((element) => {
    const page = element.closest("[data-page]")!.getBoundingClientRect();
    return (
      ((element.getBoundingClientRect().left - page.left) / page.width) * 480
    );
  });
  expect(x).toBeCloseTo(40, 0);

  if (!isMobile) {
    await page.getByRole("region", { name: "PDF pages" }).evaluate((board) => {
      board.scrollTop = 0;
    });
    await expect(first).toBeInViewport({ ratio: 0.8 });
    await expect(line).toBeInViewport({ ratio: 0.8 });
    const from = (await first.boundingBox())!;
    const to = (await line.boundingBox())!;
    await page.mouse.move(from.x + 1, from.y + from.height / 2);
    await page.mouse.down();
    await page.mouse.move(to.x + to.width - 1, to.y + to.height / 2, {
      steps: 10,
    });
    await page.mouse.up();
    await expect(
      page.getByRole("toolbar", { name: "Selected PDF text" }),
    ).toBeVisible();
    expect(await page.evaluate(() => getSelection()?.toString())).toContain(
      "sentence continues",
    );
  }
  const next = page
    .locator('[data-page="2"] [data-pdf-run]')
    .filter({ hasText: "NEEDLE and needlessly" });
  await expect(next).toBeAttached();
  const copied = await next.evaluate((end) => {
    const from = document.querySelector('[data-page="1"] [data-pdf-run]')!
      .firstChild as Text;
    const to = end.firstChild as Text;
    const range = document.createRange();
    range.setStart(from, 0);
    range.setEnd(to, "NEEDLE".length);
    const selection = getSelection()!;
    selection.removeAllRanges();
    selection.addRange(range);
    const clipboardData = new DataTransfer();
    end.dispatchEvent(
      new ClipboardEvent("copy", {
        clipboardData,
        bubbles: true,
        cancelable: true,
      }),
    );
    return clipboardData.getData("text/plain");
  });
  expect(copied).toContain("Alpha needle\nsentence continues here");
  expect(copied).toContain("Jump to the last page\n\nNEEDLE");
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.getByRole("button", { name: "Copy text", exact: true }).click();
  await expect(page.getByText("Copied", { exact: true })).toBeVisible();
  const clipboard = await page.evaluate(() => navigator.clipboard.readText());
  expect(clipboard.replace(/\r\n/g, "\n")).toBe(copied);

  if (!isMobile) {
    const board = page.getByRole("region", { name: "PDF pages" });
    await board.evaluate((element) => {
      getSelection()?.removeAllRanges();
      element.scrollTop = 0;
    });
    await expect(first).toBeInViewport();
    const start = (await first.boundingBox())!;
    await page.mouse.move(start.x + 2, start.y + start.height / 2);
    await page.mouse.down();
    try {
      await board.evaluate((element) => {
        const first = element.querySelector<HTMLElement>('[data-page="1"]')!;
        element.scrollTop =
          first.offsetTop + 7 * (first.getBoundingClientRect().height + 16);
      });
      await expect(
        page
          .locator('[data-page="8"] [data-pdf-run]')
          .filter({ hasText: "Last needle" }),
      ).toBeInViewport();
      await expect(first).toBeAttached();
      await expect(page.locator('[data-page="1"] canvas')).toHaveCount(0);
    } finally {
      await page.mouse.up();
    }
  }
});

test("opens safe PDF destinations and ignores executable or unsupported links", async ({
  page,
}) => {
  await openPdf(page, await documentWithLinks());
  const external = page.getByRole("link", { name: /Open external PDF link/ });
  await expect(external).toHaveCount(1);
  await expect(external).toHaveAttribute(
    "href",
    "https://example.test/reference",
  );
  await expect(external).toHaveAttribute("rel", "noopener noreferrer");
  await page
    .getByRole("button", { name: "Go to linked PDF location", exact: true })
    .click();
  await expect(page.getByRole("textbox", { name: "Page number" })).toHaveValue(
    "8",
  );
  await expect(
    page
      .locator('[data-page="8"] [data-pdf-run]')
      .filter({ hasText: "Last needle" }),
  ).toBeInViewport();
});

test("detects an image-only PDF with no searchable text", async ({ page }) => {
  const pdf = await PDFDocument.create();
  const sheet = pdf.addPage([480, 640]);
  const image = await pdf.embedPng(
    Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
      "base64",
    ),
  );
  sheet.drawImage(image, { x: 20, y: 20, width: 440, height: 600 });
  await openPdf(page, Buffer.from(await pdf.save()), "scan.pdf");
  await page.getByRole("button", { name: "Find in PDF", exact: true }).click();
  await page
    .getByRole("searchbox", { name: "Search PDF text" })
    .fill("anything");
  await expect(
    page.getByText("No selectable text found. This PDF may be scanned."),
  ).toBeVisible();
});

test("finds Bengali using the PDF's embedded Unicode text mapping", async ({
  page,
  context,
}, testInfo) => {
  const font = await readFile(
    "node_modules/@fontsource-variable/noto-sans-bengali/files/noto-sans-bengali-bengali-wght-normal.woff2",
  );
  const printer = await context.newPage();
  await printer.setContent(
    `<style>@font-face{font-family:Specimen;src:url(data:font/woff2;base64,${font.toString("base64")}) format('woff2')}body{font:32px Specimen;margin:50px}</style><p>বাংলা পাঠ বাংলা</p>`,
  );
  await printer.evaluate(() => document.fonts.ready);
  const buffer = await printer.pdf({
    width: "480px",
    height: "640px",
    path: testInfo.outputPath("bengali.pdf"),
  });
  await printer.close();
  await openPdf(page, buffer, "bengali.pdf");
  await expect(page.locator('[data-page="1"] .pdf-text-layer')).toContainText(
    "বাংলা",
  );
  await page.getByRole("button", { name: "Find in PDF", exact: true }).click();
  await page.getByRole("searchbox", { name: "Search PDF text" }).fill("বাংলা");
  await expect(page.getByText("1 of 2 matches")).toBeVisible();
  await expect(
    page.locator(".pdf-find-marker[data-active='true']").first(),
  ).toBeInViewport();
  await page.screenshot({
    path: testInfo.outputPath("bengali-search.png"),
    scale: "css",
  });
});
