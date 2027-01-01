import Dexie, { type EntityTable } from "dexie";
import type { TextMarkup } from "@/features/reader/markup-types";

export interface DocumentRecord {
  id: string;
  fingerprint: string;
  filename: string;
  title?: string;
  author?: string;
  pageCount: number;
  size: number;
  importedAt: number;
  displayName?: string;
  favorite?: boolean;
  lastOpenedAt?: number;
  trashedAt?: number;
  lastReadPage?: number;
  passwordProtected?: boolean;
}

interface DocumentFile {
  documentId: string;
  blob: Blob;
}

interface Thumbnail extends DocumentFile {
  width: number;
  height: number;
}

export function createLibraryDatabase(name: string) {
  const database = new Dexie(name) as Dexie & {
    documents: EntityTable<DocumentRecord, "id">;
    documentFiles: EntityTable<DocumentFile, "documentId">;
    thumbnails: EntityTable<Thumbnail, "documentId">;
    textMarkups: EntityTable<TextMarkup, "id">;
  };

  database.version(1).stores({
    documents: "id, &fingerprint, importedAt",
    documentFiles: "documentId",
    thumbnails: "documentId",
  });
  database.version(2).stores({ textMarkups: "id, documentId" });
  return database;
}

export const libraryDb = createLibraryDatabase("paperflow-library");

export async function saveDocument(
  record: DocumentRecord,
  original: Blob,
  thumbnail: Omit<Thumbnail, "documentId"> | undefined,
  database = libraryDb,
) {
  const { documents, documentFiles, thumbnails } = database;
  return database.transaction(
    "rw",
    [documents, documentFiles, thumbnails],
    async () => {
      if (await documents.get({ fingerprint: record.fingerprint }))
        return false;
      await documents.add(record);
      await documentFiles.add({ documentId: record.id, blob: original });
      if (thumbnail)
        await thumbnails.add({ documentId: record.id, ...thumbnail });
      return true;
    },
  );
}
