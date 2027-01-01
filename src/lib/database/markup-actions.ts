import type { TextMarkup } from "@/features/reader/markup-types";
import { libraryDb } from "@/lib/database/library-db";

export class MarkupConflict extends Error {}

export type MarkupChange = { before?: TextMarkup; after?: TextMarkup };

export async function writeMarkup(
  { before, after }: MarkupChange,
  database = libraryDb,
) {
  const entry = after ?? before;
  if (!entry) return;

  await database.transaction(
    "rw",
    [database.documents, database.textMarkups],
    async () => {
      const document = await database.documents.get(entry.documentId);
      const current = await database.textMarkups.get(entry.id);
      if (
        !document ||
        document.trashedAt ||
        current?.revision !== before?.revision ||
        (current && current.documentId !== entry.documentId)
      ) {
        throw new MarkupConflict("The document or markup changed. Try again.");
      }
      if (after) await database.textMarkups.put(after);
      else await database.textMarkups.delete(entry.id);
    },
  );
}
