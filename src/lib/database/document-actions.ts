import { libraryDb } from "@/lib/database/library-db";

type Action = "favorite" | "unfavorite" | "trash" | "restore" | "delete";

export async function updateDocuments(
  ids: string[],
  action: Action,
  database = libraryDb,
) {
  const { documents, documentFiles, thumbnails, textMarkups } = database;
  return database.transaction(
    "rw",
    [documents, documentFiles, thumbnails, textMarkups],
    async () => {
      const now = Date.now();
      const records = await documents.bulkGet(ids);
      const active = records.filter(
        (record) =>
          record &&
          Boolean(record.trashedAt) ===
            (action === "restore" || action === "delete"),
      );
      if (action === "delete") {
        const keys = active.flatMap((record) => (record ? [record.id] : []));
        await documentFiles.bulkDelete(keys);
        await thumbnails.bulkDelete(keys);
        await textMarkups.where("documentId").anyOf(keys).delete();
        await documents.bulkDelete(keys);
        return;
      }
      for (const record of active) {
        if (!record) continue;
        if (action === "restore")
          await documents.update(record.id, { trashedAt: undefined });
        else if (action === "trash")
          await documents.update(record.id, { trashedAt: now });
        else
          await documents.update(record.id, {
            favorite: action === "favorite",
          });
      }
    },
  );
}

export async function renameDocument(
  id: string,
  name: string,
  database = libraryDb,
) {
  const displayName = name.trim();
  if (!displayName || displayName.length > 255)
    throw new Error("Invalid document name.");
  await database.transaction("rw", database.documents, async () => {
    const record = await database.documents.get(id);
    if (record && !record.trashedAt)
      await database.documents.update(id, { displayName });
  });
}

export async function getOriginal(
  id: string,
  markOpened = false,
  database = libraryDb,
) {
  return database.transaction(
    markOpened ? "rw" : "r",
    [database.documents, database.documentFiles],
    async () => {
      const [record, file] = await Promise.all([
        database.documents.get(id),
        database.documentFiles.get(id),
      ]);
      if (!record || !file || (markOpened && record.trashedAt))
        throw new Error("The original PDF is unavailable.");
      if (markOpened)
        await database.documents.update(id, { lastOpenedAt: Date.now() });
      return { blob: file.blob, filename: record.filename, record };
    },
  );
}

export function saveReadingPosition(
  id: string,
  page: number,
  database = libraryDb,
) {
  return database.documents
    .where("id")
    .equals(id)
    .and((record) => !record.trashedAt)
    .modify({ lastReadPage: page });
}

export function markDocumentOpened(id: string, database = libraryDb) {
  return database.documents
    .where("id")
    .equals(id)
    .and((record) => !record.trashedAt)
    .modify({ lastOpenedAt: Date.now() });
}
