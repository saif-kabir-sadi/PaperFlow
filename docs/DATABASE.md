# Local document database

The `paperflow-library` database uses Dexie and IndexedDB. Version 2 adds the text markup store and retains all version 1 stores without rewriting existing records.

| Store           | Key and indexes                               | Stored data                                                                                                                 |
| --------------- | --------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `documents`     | UUID `id`, unique `fingerprint`, `importedAt` | Original filename, optional title and author, page count, original byte size and import timestamp in UTC epoch milliseconds |
| `documentFiles` | `documentId`                                  | Original bytes in a PDF Blob                                                                                                |
| `thumbnails`    | `documentId`                                  | PNG Blob and pixel dimensions for the first page                                                                            |
| `textMarkups`   | `id`, `documentId`                            | Type, color, opacity, selected excerpt, page quadrilaterals, timestamps and revision ID                                     |

The fingerprint is a SHA-256 digest of the complete original file. Copies with identical bytes resolve to the same document even if their filenames differ. Revisions with different bytes can coexist. The UUID remains independent of the fingerprint.

Documents gain optional `displayName`, `favorite`, `lastOpenedAt` and `trashedAt` fields. Older documents use the original filename and start as active, unopened and unfavorited. Renaming changes the display name only. Trashed files retain their fingerprints, originals, thumbnails and markups. Confirmed permanent deletion removes the related rows in a single transaction and only deletes documents still in Trash.

The reader saves the 1-based `lastReadPage` and clamps it to the PDF page range on open. Existing records start at page 1. For a file requiring a password, the document record also has `passwordProtected` set to true and has no thumbnail or decrypted title or author. The file Blob retains its original encrypted bytes. Passwords are passed to the PDF.js worker for the current session and are never written to the database.

PDF processing finishes before the write transaction. The transaction rechecks the fingerprint and commits all three rows together. A failed write rolls back the file's rows and leaves earlier imports intact. For schema changes, add a new Dexie version and migrate records in place. [Dexie transactions](<https://dexie.org/docs/Dexie/Dexie.transaction()>)

IndexedDB data belongs to the browser profile and origin. The storage panel separately reports the sum of original PDF bytes and the origin-wide usage estimate. Persistent storage requests require browser support and approval. Clearing site data removes documents even after persistence is granted.

One markup record represents one selection. It keeps its selected text and an array of one-based page numbers with PDF-space quadrilaterals. Each quad stores top-left, top-right, bottom-right and bottom-left corners relative to the text's reading orientation. The markup is saved atomically across its pages. Revision IDs prevent stale edits and history actions from overwriting a different tab's changes. Excerpts are plain text, including excerpts from PDFs that require a password.
