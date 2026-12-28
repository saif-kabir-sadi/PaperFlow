# Local document database

The `paperflow-library` database uses Dexie and IndexedDB. Phase 3 keeps the version 1 schema and adds optional metadata fields without rewriting existing records.

| Store           | Key and indexes                               | Stored data                                                                                                                 |
| --------------- | --------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `documents`     | UUID `id`, unique `fingerprint`, `importedAt` | Original filename, optional title and author, page count, original byte size and import timestamp in UTC epoch milliseconds |
| `documentFiles` | `documentId`                                  | Original bytes in a PDF Blob                                                                                                |
| `thumbnails`    | `documentId`                                  | PNG Blob and pixel dimensions for the first page                                                                            |

The fingerprint is a SHA-256 digest of the complete original file. Copies with identical bytes resolve to the same document even if their filenames differ. Revisions with different bytes can coexist. The UUID remains independent of the fingerprint.

Documents gain optional `displayName`, `favorite`, `lastOpenedAt` and `trashedAt` fields. Older documents use the original filename and start as active, unopened and unfavorited. Renaming changes the display name only. Trashed files retain their fingerprints, originals and thumbnails. Confirmed permanent deletion removes all three records in a single transaction and only deletes documents still in Trash.

PDF processing finishes before the write transaction. The transaction rechecks the fingerprint and commits all three rows together. A failed write rolls back the file's rows and leaves earlier imports intact. For schema changes, add a new Dexie version and migrate records in place. [Dexie transactions](<https://dexie.org/docs/Dexie/Dexie.transaction()>)

IndexedDB data belongs to the browser profile and origin. The storage panel separately reports the sum of original PDF bytes and the origin-wide usage estimate. Persistent storage requests require browser support and approval. Clearing site data removes documents even after persistence is granted.
