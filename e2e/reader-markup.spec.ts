import { mkdir, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { expect, test, type Page, type Locator } from "@playwright/test";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

const run = (page: Page, number: number, phrase: string) =>
  page
    .locator(`[data-page="${number}"] [data-pdf-run]`)
    .filter({ hasText: phrase });
const markups = (page: Page) => page.locator("[data-markup-id]");

async function openSpecimen(page: Page, path?: string) {
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  for (const lines of [
    [
      "First passage",
      "Second line of evidence",
      "Third line for a correction",
      "Fourth line for emphasis",
    ],
    ["Continuation on page two", "The final line"],
  ]) {
    const sheet = pdf.addPage([480, 640]);
    sheet.drawRectangle({
      x: 26,
      y: 430,
      width: 428,
      height: 182,
      color: rgb(0.96, 0.97, 1),
    });
    for (const [index, line] of lines.entries()) {
      sheet.drawText(line, { x: 46, y: 570 - index * 36, font, size: 20 });
    }
  }
  const buffer = Buffer.from(await pdf.save());
  if (path) {
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, buffer);
  }
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Add PDFs" })).toBeEnabled();
  await page.locator('input[type="file"]').setInputFiles({
    name: "markup-specimen.pdf",
    mimeType: "application/pdf",
    buffer,
  });
  await page
    .getByRole("link", { name: "markup-specimen.pdf", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Text markups", exact: true }),
  ).toBeEnabled();
}

async function selectText(page: Page, first: Locator, last = first) {
  const final = await last.elementHandle();
  try {
    await first.evaluate((start, end) => {
      const begin = start.firstChild as Text;
      const finish = end!.firstChild as Text;
      const range = document.createRange();
      range.setStart(begin, 0);
      range.setEnd(finish, finish.length);
      const selection = getSelection()!;
      selection.removeAllRanges();
      selection.addRange(range);
    }, final);
    await expect(
      page.getByRole("toolbar", { name: "Selected PDF text" }),
    ).toBeVisible();
  } finally {
    await final?.dispose();
  }
}

test("saves one multiline and multipage markup and can edit, undo, redo and delete it", async ({
  page,
}) => {
  await openSpecimen(page);
  const board = page.getByRole("region", { name: "PDF pages" });
  await board.focus();
  await selectText(
    page,
    run(page, 1, "First passage"),
    run(page, 2, "Continuation on page two"),
  );
  await page.keyboard.press("h");
  await expect(markups(page)).toHaveCount(2);
  await expect(
    page.locator('[data-page="1"] [data-markup-id] polygon'),
  ).toHaveCount(4);
  const ids = await markups(page).evaluateAll((entries) =>
    entries.map((entry) => entry.getAttribute("data-markup-id")),
  );
  expect(new Set(ids).size).toBe(1);
  await expect(
    page.getByRole("toolbar", { name: "Selected PDF text" }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "Text markups", exact: true }).click();
  const saved = page.getByRole("button", {
    name: /Edit highlight: First passage.*Continuation on page two/i,
  });
  await saved.click();
  await page.getByRole("button", { name: "Purple", exact: true }).click();
  const opacity = page.getByRole("slider", { name: /Opacity/ });
  await opacity.press("ArrowRight");
  await opacity.press("ArrowRight");
  await page
    .getByRole("combobox", { name: "Type", exact: true })
    .selectOption("underline");
  await page.getByRole("button", { name: "Save markup", exact: true }).click();
  await expect(
    page.locator('[data-page="1"] [data-markup-kind="underline"]'),
  ).toHaveAttribute("opacity", "0.5");
  await expect(
    page.locator('[data-page="2"] [data-markup-kind="underline"]'),
  ).toHaveAttribute("data-markup-color", "#a855f7");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Undo markup", exact: true }).click();
  await expect(page.locator('[data-markup-kind="highlight"]')).toHaveCount(2);
  await board.focus();
  await page.keyboard.press("Control+Shift+z");
  await expect(page.locator('[data-markup-kind="underline"]')).toHaveCount(2);

  await page.reload();
  await expect(
    page.locator('[data-page="1"] [data-markup-kind="underline"]'),
  ).toHaveAttribute("data-markup-color", "#a855f7");
  await page.getByRole("button", { name: "Text markups", exact: true }).click();
  await page
    .getByRole("button", {
      name: /Edit underline: First passage.*Continuation on page two/i,
    })
    .click();
  await page
    .getByRole("button", { name: "Delete markup", exact: true })
    .click();
  await expect(markups(page)).toHaveCount(0);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Undo markup", exact: true }).click();
  await expect(markups(page)).toHaveCount(2);
  await page.getByRole("button", { name: "Redo markup", exact: true }).click();
  await expect(markups(page)).toHaveCount(0);
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Text markups", exact: true }),
  ).toBeEnabled();
  await expect(markups(page)).toHaveCount(0);
});

async function assertAligned(page: Page, phrase: string) {
  await expect
    .poll(() =>
      run(page, 1, phrase).evaluate((node) => {
        const layer = node.closest("[data-page]")!;
        const markup = layer.querySelector(
          '[data-markup-kind="highlight"] polygon',
        );
        if (!markup) return Number.POSITIVE_INFINITY;
        const range = document.createRange();
        range.selectNodeContents(node);
        const a = range.getBoundingClientRect();
        const b = markup.getBoundingClientRect();
        return Math.max(
          Math.abs(a.left - b.left),
          Math.abs(a.top - b.top),
          Math.abs(a.width - b.width),
          Math.abs(a.height - b.height),
        );
      }),
    )
    .toBeLessThan(2);
}

test("keeps highlights aligned across zoom, rotation and reload and supports all markup styles", async ({
  page,
}, testInfo) => {
  await openSpecimen(page, testInfo.outputPath("markup-specimen.pdf"));
  const board = page.getByRole("region", { name: "PDF pages" });
  await page
    .getByRole("button", { name: "Rotate clockwise", exact: true })
    .click();
  await expect(page.locator('[data-page="1"] .pdf-text-layer')).toHaveAttribute(
    "data-main-rotation",
    "90",
  );
  await selectText(page, run(page, 1, "First passage"));
  await page.getByRole("button", { name: "Highlight", exact: true }).click();
  await assertAligned(page, "First passage");
  const zoom = page.getByRole("textbox", { name: "Zoom percentage" });
  await zoom.fill("160");
  await zoom.press("Enter");
  await assertAligned(page, "First passage");
  await page
    .getByRole("button", { name: "Rotate clockwise", exact: true })
    .click();
  await expect(page.locator('[data-page="1"] .pdf-text-layer')).toHaveAttribute(
    "data-main-rotation",
    "180",
  );
  await assertAligned(page, "First passage");
  await page.reload();
  await assertAligned(page, "First passage");

  await page.getByRole("button", { name: "Text markups", exact: true }).click();
  await page.getByLabel("Custom color").fill("#146b88");
  await page.keyboard.press("Escape");
  for (const [phrase, kind, name] of [
    ["Second line of evidence", "underline", "Underline"],
    ["Third line for a correction", "strikeout", "Strikeout"],
    ["Fourth line for emphasis", "squiggly", "Squiggly underline"],
  ]) {
    await board.focus();
    await selectText(page, run(page, 1, phrase!));
    await page.getByRole("button", { name, exact: true }).click();
    await expect(page.locator(`[data-markup-kind="${kind}"]`)).toHaveAttribute(
      "data-markup-color",
      "#146b88",
    );
  }
  await expect(
    page.locator('[data-markup-kind="squiggly"] polyline'),
  ).toHaveAttribute("points", /(?:[^ ]+ ){3}/);
  await page.screenshot({
    path: testInfo.outputPath("markup-preview.png"),
    scale: "css",
  });
});
