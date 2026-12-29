import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { PDFDocument, rgb } from "pdf-lib";

async function pdfFile(name: string, title: string, pageCount = 1) {
  const document = await PDFDocument.create();
  document.setTitle(title);
  document.setAuthor("PaperFlow test");
  for (let i = 0; i < pageCount; i += 1) {
    const page = document.addPage([480, 640]);
    page.drawRectangle({
      x: 12,
      y: 12,
      width: 456,
      height: 616,
      color: rgb(0.2, 0.3, 0.8),
    });
  }
  return {
    name,
    mimeType: "application/pdf",
    buffer: Buffer.from(await document.save()),
  };
}

test("imports a mixed batch, generates thumbnails and preserves bytes after reload", async ({
  page,
}) => {
  const first = await pdfFile("first.pdf", "First specimen", 2);
  const second = await pdfFile("second.pdf", "Second specimen");
  let resumeWorker: () => void = () => {};
  const workerGate = new Promise<void>((resolve) => {
    resumeWorker = resolve;
  });
  await page.route(/\/pdf\.worker\.min-[^/]+\.mjs$/, async (route) => {
    await workerGate;
    await route.continue();
  });
  await page.goto("/");
  const add = page.getByRole("button", { name: "Add PDFs" });
  const [chooser] = await Promise.all([
    page.waitForEvent("filechooser"),
    add.click(),
  ]);
  expect(chooser.isMultiple()).toBe(true);
  await chooser.setFiles([
    first,
    { ...first, name: "renamed.pdf" },
    {
      name: "fake.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("Not a PDF"),
    },
    {
      name: "corrupt.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("%PDF-1.7\nbroken"),
    },
    second,
  ]);
  try {
    await expect(
      page.getByRole("progressbar", { name: "Files processed" }),
    ).toBeVisible();
    await expect(
      page.getByText("Reading PDF · 1 of 5 · first.pdf"),
    ).toBeVisible();
    const decoder = await page.request.get("/pdf-assets/wasm/openjpeg.wasm");
    expect(decoder.ok()).toBe(true);
    expect((await decoder.body()).subarray(0, 4)).toEqual(
      Buffer.from([0, 97, 115, 109]),
    );
  } finally {
    resumeWorker();
  }
  await expect(page.getByText("Import complete · 2 of 5 saved")).toBeVisible();
  await expect(page.getByText("Already in your library.")).toBeVisible();
  await expect(
    page.getByText("This file does not have a valid PDF header."),
  ).toBeVisible();
  await expect(
    page.getByText("This PDF could not be read.", { exact: false }),
  ).toBeVisible();
  await page.reload();
  const saved = page.getByRole("list", { name: "Saved PDFs" });
  await expect(saved.getByRole("listitem")).toHaveCount(2);
  await expect(saved.getByText("first.pdf")).toBeVisible();
  await expect(saved.getByText("second.pdf")).toBeVisible();

  const record = await page.evaluate(async () => {
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("paperflow-library");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    function read<T>(store: string, key?: string) {
      return new Promise<T>((resolve, reject) => {
        const table = database.transaction(store).objectStore(store);
        const request = key ? table.get(key) : table.getAll();
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
    }
    try {
      const documents = await read<
        {
          id: string;
          filename: string;
          title: string;
          author: string;
          pageCount: number;
        }[]
      >("documents");
      const metadata = documents.find(
        (value) => value.filename === "first.pdf",
      )!;
      const [file, thumbnail] = await Promise.all([
        read<{ blob: Blob }>("documentFiles", metadata.id),
        read<{ blob: Blob; width: number; height: number }>(
          "thumbnails",
          metadata.id,
        ),
      ]);
      const image = await createImageBitmap(thumbnail.blob);
      const canvas = new OffscreenCanvas(image.width, image.height);
      const context = canvas.getContext("2d")!;
      context.drawImage(image, 0, 0);
      const pixel = Array.from(context.getImageData(50, 50, 1, 1).data);
      image.close();
      return {
        metadata,
        bytes: Array.from(new Uint8Array(await file.blob.arrayBuffer())),
        width: thumbnail.width,
        height: thumbnail.height,
        pixel,
      };
    } finally {
      database.close();
    }
  });
  expect(record.metadata).toMatchObject({
    title: "First specimen",
    author: "PaperFlow test",
    pageCount: 2,
  });
  expect(Buffer.from(record.bytes)).toEqual(first.buffer);
  expect([record.width, record.height]).toEqual([240, 320]);
  expect(record.pixel[0]).toBe(51);
  expect(record.pixel[1]).toBeGreaterThanOrEqual(76);
  expect(record.pixel[1]).toBeLessThanOrEqual(77);
  expect(record.pixel.slice(2)).toEqual([204, 255]);
});

test("accepts a dropped PDF and requests persistent storage on demand", async ({
  page,
}) => {
  await page.addInitScript(() => {
    navigator.storage.persist = async () => true;
    navigator.storage.persisted = async () => false;
  });
  const file = await pdfFile("dropped.pdf", "Dropped specimen");
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Add PDFs" })).toBeEnabled();
  const dataTransfer = await page.evaluateHandle(
    ({ bytes, name }) => {
      const transfer = new DataTransfer();
      transfer.items.add(
        new File([new Uint8Array(bytes)], name, { type: "application/pdf" }),
      );
      return transfer;
    },
    { bytes: Array.from(file.buffer), name: file.name },
  );
  await page
    .getByRole("region", { name: "All documents" })
    .dispatchEvent("drop", { dataTransfer });
  await dataTransfer.dispose();
  await expect(
    page.getByRole("list", { name: "Saved PDFs" }).getByText(file.name),
  ).toBeVisible();
  const usage = page.getByRole("region", { name: "Storage usage" });
  await expect(usage.getByText(/in original PDFs/)).toBeVisible();
  await usage
    .getByRole("button", { name: "Request persistent storage" })
    .click();
  await expect(usage.getByText("Persistent storage granted.")).toBeVisible();
});

test("reports a quota failure and can retry without partial records", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const add = IDBObjectStore.prototype.add;
    IDBObjectStore.prototype.add = function (...args: Parameters<typeof add>) {
      if (
        this.name === "thumbnails" &&
        sessionStorage.getItem("allow-write") !== "yes"
      ) {
        throw new DOMException("Simulated quota failure", "QuotaExceededError");
      }
      return add.apply(this, args);
    };
  });
  const file = await pdfFile("retry.pdf", "Retry specimen");
  await page.goto("/");
  const chooser = page.locator('input[type="file"]');
  await expect(page.getByRole("button", { name: "Add PDFs" })).toBeEnabled();
  await chooser.setInputFiles(file);
  await expect(
    page.getByText("Browser storage is full.", { exact: false }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "No documents yet" }),
  ).toBeVisible();
  await page.evaluate(() => sessionStorage.setItem("allow-write", "yes"));
  await chooser.setInputFiles(file);
  await expect(
    page.getByRole("list", { name: "Saved PDFs" }).getByText(file.name),
  ).toBeVisible();
});

test("manages documents across views and preserves the original download", async ({
  page,
  isMobile,
}) => {
  const first = await pdfFile("zebra.pdf", "Zebra", 2);
  const second = await pdfFile("apple.pdf", "Apple");
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Add PDFs" })).toBeEnabled();
  await page.locator('input[type="file"]').setInputFiles([first, second]);
  const list = page.getByRole("list", { name: "Saved PDFs" });
  await expect(list.getByRole("listitem")).toHaveCount(2);
  await expect(list.locator("img").first()).toBeVisible();
  await expect(list.getByText(/2 pages ·/)).toBeVisible();
  await page.getByRole("button", { name: "List view" }).click();
  await expect(page.getByRole("button", { name: "List view" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.getByLabel("Sort documents").selectOption("name");
  await expect(list.getByRole("listitem").first()).toContainText("apple.pdf");
  await page.getByLabel("Search documents").fill("Zebra");
  await expect(list.getByRole("listitem")).toHaveCount(1);

  const menu = (name: string) =>
    page.getByRole("button", { name: `Actions for ${name}` }).click();
  if (isMobile) await menu("zebra.pdf");
  else
    await list
      .getByRole("listitem")
      .filter({ hasText: "zebra.pdf" })
      .click({ button: "right" });
  await page.getByRole("menuitem", { name: "Rename" }).click();
  await page.getByLabel("Document name").fill("Field notes");
  await page.getByRole("button", { name: "Save name" }).click();
  const openNotes = list.getByRole("link", {
    name: "Field notes",
    exact: true,
  });
  await expect(openNotes).toBeVisible();
  await menu("Field notes");
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("menuitem", { name: "Download original" }).click(),
  ]);
  expect(download.suggestedFilename()).toBe("zebra.pdf");
  expect(await readFile(await download.path())).toEqual(first.buffer);
  await page.getByLabel("Search documents").clear();
  await page.getByLabel("Select all", { exact: true }).check();
  await page.getByRole("button", { name: "Favorite selected" }).click();
  await page.getByRole("button", { name: "Favorites", exact: true }).click();
  await expect(list.getByRole("listitem")).toHaveCount(2);

  await openNotes.click();
  await expect(
    page.getByRole("toolbar", { name: "PDF reading controls" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Back to library" }).click();
  await page.getByRole("button", { name: "Recent", exact: true }).click();
  await expect(list.getByRole("listitem")).toHaveCount(1);
  await expect(list.getByText("Field notes")).toBeVisible();

  await page.getByRole("button", { name: "All", exact: true }).click();
  await page.getByLabel("Select all", { exact: true }).check();
  await page.getByRole("button", { name: "Trash selected" }).click();
  await page.getByRole("button", { name: "Trash", exact: true }).click();
  await expect(list.getByRole("listitem")).toHaveCount(2);
  await page.getByLabel("Select all", { exact: true }).check();
  await page.getByRole("button", { name: "Restore selected" }).click();
  await expect(page.getByText("Trash is empty.")).toBeVisible();
  await page.getByRole("button", { name: "All", exact: true }).click();
  await menu("Field notes");
  await page.getByRole("menuitem", { name: "Move to Trash" }).click();
  await page.getByRole("button", { name: "Trash", exact: true }).click();
  await menu("Field notes");
  await page.getByRole("menuitem", { name: "Delete permanently" }).click();
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(list.getByText("Field notes")).toBeVisible();
  await menu("Field notes");
  await page.getByRole("menuitem", { name: "Delete permanently" }).click();
  await page
    .getByRole("button", { name: "Delete permanently", exact: true })
    .click();
  await expect(page.getByText("Trash is empty.")).toBeVisible();
  await page.reload();
  await expect(list.getByRole("listitem")).toHaveCount(1);
  await expect(list.getByText("apple.pdf")).toBeVisible();
});
