// @vitest-environment node
import "fake-indexeddb/auto";
import { afterEach, beforeEach, expect, it } from "vitest";
import { createLibraryDatabase, saveDocument } from "@/lib/database/library-db";
import { isQuotaError } from "@/features/library/import-pdfs";
import {
  getOriginal,
  renameDocument,
  updateDocuments,
} from "@/lib/database/document-actions";

const record = {
  id: "test-document",
  fingerprint: "identical-bytes",
  filename: "source.pdf",
  size: 16,
  pageCount: 1,
  importedAt: 123,
};
const original = new Blob(["%PDF-1.7\nexample"], { type: "application/pdf" });
const thumbnail = {
  blob: new Blob(["preview"], { type: "image/png" }),
  width: 12,
  height: 16,
};
let db: ReturnType<typeof createLibraryDatabase>;

beforeEach(() => {
  db = createLibraryDatabase(`paperflow-test-${crypto.randomUUID()}`);
});

afterEach(() => db.delete());

it("commits metadata, original bytes and thumbnail together and reopens them", async () => {
  expect(await saveDocument(record, original, thumbnail, db)).toBe(true);
  db.close();
  await db.open();
  expect(await db.documents.get(record.id)).toEqual(record);
  const file = await db.documentFiles.get(record.id);
  expect(await file?.blob.text()).toEqual(await original.text());
  expect(await db.thumbnails.get(record.id)).toMatchObject({
    width: 12,
    height: 16,
    blob: { type: "image/png" },
  });
});

it("stores one copy for concurrent imports with matching fingerprints", async () => {
  const otherConnection = createLibraryDatabase(db.name);
  try {
    const results = await Promise.all([
      saveDocument(record, original, thumbnail, db),
      saveDocument(
        { ...record, id: "other", filename: "renamed.pdf" },
        original,
        thumbnail,
        otherConnection,
      ),
    ]);
    expect(results.sort()).toEqual([false, true]);
    expect(await db.documents.count()).toBe(1);
    expect(await db.documentFiles.count()).toBe(1);
    expect(await db.thumbnails.count()).toBe(1);
  } finally {
    otherConnection.close();
  }
});

it("rolls back all rows on a quota failure and allows retry", async () => {
  function failWrite() {
    throw new DOMException("Out of space", "QuotaExceededError");
  }
  db.thumbnails.hook("creating", failWrite);
  await expect(
    saveDocument(record, original, thumbnail, db),
  ).rejects.toMatchObject({ name: "QuotaExceededError" });
  expect(await db.documents.count()).toBe(0);
  expect(await db.documentFiles.count()).toBe(0);
  expect(await db.thumbnails.count()).toBe(0);
  db.thumbnails.hook("creating").unsubscribe(failWrite);
  expect(await saveDocument(record, original, thumbnail, db)).toBe(true);
});

it("recognizes storage quota errors wrapped by the database", () => {
  expect(
    isQuotaError({
      inner: { cause: new DOMException("Full", "QuotaExceededError") },
    }),
  ).toBe(true);
  expect(isQuotaError(new Error("Other failure"))).toBe(false);
});

it("manages existing records without changing the original filename or bytes", async () => {
  await saveDocument(record, original, thumbnail, db);
  await renameDocument(record.id, "Renamed", db);
  await updateDocuments([record.id], "favorite", db);
  const opened = await getOriginal(record.id, true, db);
  expect(opened.filename).toBe(record.filename);
  expect(await opened.blob.text()).toBe(await original.text());
  expect(await db.documents.get(record.id)).toMatchObject({
    displayName: "Renamed",
    favorite: true,
    lastOpenedAt: expect.any(Number),
  });
  await updateDocuments([record.id], "unfavorite", db);
  expect((await db.documents.get(record.id))?.favorite).toBe(false);
});

it("restores trashed documents and only permanently deletes records still in Trash", async () => {
  await saveDocument(record, original, thumbnail, db);
  await updateDocuments([record.id], "delete", db);
  expect(await db.documentFiles.count()).toBe(1);
  await updateDocuments([record.id], "trash", db);
  expect(await db.thumbnails.count()).toBe(1);
  await updateDocuments([record.id], "restore", db);
  expect((await db.documents.get(record.id))?.trashedAt).toBeUndefined();
  await updateDocuments([record.id], "trash", db);
  await updateDocuments([record.id], "delete", db);
  expect(await db.documents.count()).toBe(0);
  expect(await db.documentFiles.count()).toBe(0);
  expect(await db.thumbnails.count()).toBe(0);
});
