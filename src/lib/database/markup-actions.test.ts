// @vitest-environment node
import "fake-indexeddb/auto";
import Dexie from "dexie";
import { afterEach, expect, it } from "vitest";
import type { TextMarkup } from "@/features/reader/markup-types";
import { updateDocuments } from "@/lib/database/document-actions";
import { createLibraryDatabase, saveDocument } from "@/lib/database/library-db";
import { MarkupConflict, writeMarkup } from "@/lib/database/markup-actions";

const name = () => `paperflow-markup-test-${crypto.randomUUID()}`;
let database: ReturnType<typeof createLibraryDatabase> | undefined;
const document = {
  id: "document",
  filename: "example.pdf",
  fingerprint: "fixture",
  pageCount: 2,
  size: 4,
  importedAt: 10,
};
const original = new Blob(["%PDF fixture"], { type: "application/pdf" });
const first: TextMarkup = {
  id: "one-markup",
  documentId: document.id,
  kind: "highlight",
  color: "#facc15",
  opacity: 0.4,
  pages: [1, 2].map((page) => ({
    page,
    quads: [
      [
        [20, 90],
        [70, 90],
        [70, 75],
        [20, 75],
      ],
    ],
  })),
  selectedText: "First page\n\nSecond page",
  createdAt: 20,
  updatedAt: 20,
  revision: "initial",
};

afterEach(async () => {
  await database?.delete();
  database = undefined;
});

it("upgrades a version 1 database without rewriting existing PDF data", async () => {
  const databaseName = name();
  const old = new Dexie(databaseName);
  old.version(1).stores({
    documents: "id, &fingerprint, importedAt",
    documentFiles: "documentId",
    thumbnails: "documentId",
  });
  await old.table("documents").add(document);
  await old
    .table("documentFiles")
    .add({ documentId: document.id, blob: original });
  await old.table("thumbnails").add({
    documentId: document.id,
    width: 10,
    height: 20,
    blob: new Blob(["thumbnail"]),
  });
  old.close();
  database = createLibraryDatabase(databaseName);
  expect(await database.documents.get(document.id)).toEqual(document);
  expect(
    await (await database.documentFiles.get(document.id))?.blob.text(),
  ).toBe(await original.text());
  expect(await database.thumbnails.count()).toBe(1);
  await writeMarkup({ after: first }, database);
  database.close();
  await database.open();
  expect(await database.textMarkups.get(first.id)).toEqual(first);
});

it("replays atomic edits and deletes, and rejects conflicts from another tab", async () => {
  database = createLibraryDatabase(name());
  await saveDocument(document, original, undefined, database);
  await writeMarkup({ after: first }, database);
  const next = { ...first, opacity: 0.7, revision: "edit" };
  await writeMarkup({ before: first, after: next }, database);
  await expect(writeMarkup({ before: first }, database)).rejects.toBeInstanceOf(
    MarkupConflict,
  );
  await writeMarkup({ before: next }, database);
  expect(await database.textMarkups.count()).toBe(0);
  await writeMarkup({ after: next }, database);
  await writeMarkup({ before: next, after: first }, database);
  expect(await database.textMarkups.get(first.id)).toEqual(first);
});

it("retains markups in Trash and removes them only with the original", async () => {
  database = createLibraryDatabase(name());
  await saveDocument(document, original, undefined, database);
  await writeMarkup({ after: first }, database);
  await updateDocuments([document.id], "trash", database);
  expect(await database.textMarkups.count()).toBe(1);
  await expect(writeMarkup({ before: first }, database)).rejects.toBeInstanceOf(
    MarkupConflict,
  );
  await updateDocuments([document.id], "restore", database);
  expect(await database.textMarkups.get(first.id)).toEqual(first);
  await updateDocuments([document.id], "trash", database);
  await updateDocuments([document.id], "delete", database);
  expect(await database.textMarkups.count()).toBe(0);
  expect(await database.documentFiles.count()).toBe(0);
});
