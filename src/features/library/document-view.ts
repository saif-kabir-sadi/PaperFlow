import type { DocumentRecord } from "@/lib/database/library-db";

export const views = ["All documents", "Recent", "Favorites", "Trash"] as const;
export type LibraryView = (typeof views)[number];
export type Sort = "default" | "name" | "size" | "pages";

export function documentName(document: DocumentRecord) {
  return document.displayName ?? document.filename;
}

export function filterDocuments(
  documents: DocumentRecord[],
  view: LibraryView,
  query: string,
  sort: Sort,
) {
  const words = query.toLocaleLowerCase().trim().split(/\s+/);
  return documents
    .filter((record) => {
      if (Boolean(record.trashedAt) !== (view === "Trash")) return false;
      if (view === "Favorites" && !record.favorite) return false;
      if (view === "Recent" && !record.lastOpenedAt) return false;
      const text = [
        documentName(record),
        record.filename,
        record.title,
        record.author,
      ]
        .join(" ")
        .toLocaleLowerCase();
      return words.every((word) => text.includes(word));
    })
    .sort((a, b) => {
      if (sort === "name")
        return documentName(a).localeCompare(documentName(b), undefined, {
          numeric: true,
        });
      if (sort === "size") return b.size - a.size;
      if (sort === "pages") return b.pageCount - a.pageCount;
      if (view === "Recent")
        return (b.lastOpenedAt ?? 0) - (a.lastOpenedAt ?? 0);
      if (view === "Trash") return (b.trashedAt ?? 0) - (a.trashedAt ?? 0);
      return b.importedAt - a.importedAt;
    });
}
