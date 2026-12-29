import { Files, LayoutGrid, List, Search } from "lucide-react";
import { useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import {
  DocumentDialog,
  type PendingDocumentAction,
} from "@/features/library/document-dialog";
import { useNavigate } from "react-router";
import { readerRoute } from "@/app/navigation";
import { downloadOriginal } from "@/features/library/original-pdf";
import {
  DocumentItem,
  type DocumentAction,
} from "@/features/library/document-item";
import {
  documentName,
  filterDocuments,
  views,
  type LibraryView,
  type Sort,
} from "@/features/library/document-view";
import {
  renameDocument,
  updateDocuments,
} from "@/lib/database/document-actions";
import type { DocumentRecord } from "@/lib/database/library-db";

const field =
  "min-h-10 rounded-md border border-input bg-background px-3 text-sm text-foreground";

export function DocumentBrowser({
  documents,
  empty,
  dragging,
}: {
  documents: DocumentRecord[];
  empty: ReactNode;
  dragging: boolean;
}) {
  const [view, setView] = useState<LibraryView>("All documents");
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<Sort>("default");
  const [grid, setGrid] = useState(true);
  const [selection, setSelection] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [pending, setPending] = useState<PendingDocumentAction>();
  const [name, setName] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  const visible = filterDocuments(documents, view, query, sort);
  const selected = visible
    .filter(({ id }) => selection.includes(id))
    .map(({ id }) => id);
  const allSelected = visible.length > 0 && selected.length === visible.length;
  const trash = view === "Trash";

  async function run(
    operation: () => Promise<unknown>,
    clearSelection = false,
  ) {
    setBusy(true);
    setError("");
    try {
      await operation();
      if (clearSelection) setSelection([]);
      setPending(undefined);
    } catch {
      setError("The action could not be completed. Try again.");
    } finally {
      setBusy(false);
    }
  }

  function handleItem(action: DocumentAction, record: DocumentRecord) {
    setError("");
    if (action === "rename") {
      setName(documentName(record));
      setPending({ kind: "rename", id: record.id });
    } else if (action === "delete") {
      setPending({ kind: "delete", ids: [record.id] });
    } else if (action === "open") {
      void navigate(readerRoute.to(record.id));
    } else if (action === "download") {
      void run(() => downloadOriginal(record.id));
    } else {
      void run(() => updateDocuments([record.id], action));
    }
  }

  const bulk = (action: "trash" | "restore" | "favorite" | "unfavorite") =>
    void run(() => updateDocuments(selected, action), true);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-4 sm:px-6">
        <h2
          id="all-documents"
          ref={heading}
          tabIndex={-1}
          className="flex items-center gap-2.5 text-sm font-semibold"
        >
          <Files className="size-4 text-muted-foreground" aria-hidden="true" />{" "}
          {view}
        </h2>
        <span className="text-xs font-medium text-muted-foreground">
          {dragging
            ? "Drop PDFs to import"
            : `${visible.length} ${visible.length === 1 ? "document" : "documents"}`}
        </span>
      </div>
      {(documents.length > 0 || view !== "All documents" || query !== "") && (
        <div className="space-y-3 border-b border-border px-4 py-3 sm:px-6">
          <div
            role="group"
            aria-label="Filter documents"
            className="flex flex-wrap gap-1"
          >
            {views.map((option) => (
              <Button
                key={option}
                variant={view === option ? "outline" : "ghost"}
                aria-pressed={view === option}
                onClick={() => {
                  setView(option);
                  setSelection([]);
                }}
              >
                {option === "All documents" ? "All" : option}
              </Button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-36 flex-1">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute top-3 left-3 size-4 text-muted-foreground"
              />
              <input
                type="search"
                aria-label="Search documents"
                placeholder="Search documents"
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setSelection([]);
                }}
                className={`${field} w-full pl-9`}
              />
            </div>
            <select
              aria-label="Sort documents"
              value={sort}
              onChange={(event) => setSort(event.target.value as Sort)}
              className={field}
            >
              <option value="default">Most recent</option>
              <option value="name">Name</option>
              <option value="size">Largest file</option>
              <option value="pages">Most pages</option>
            </select>
            <div
              role="group"
              aria-label="Document layout"
              className="flex gap-1"
            >
              <Button
                variant={grid ? "outline" : "ghost"}
                size="icon"
                aria-label="Grid view"
                aria-pressed={grid}
                onClick={() => setGrid(true)}
              >
                <LayoutGrid aria-hidden="true" />
              </Button>
              <Button
                variant={grid ? "ghost" : "outline"}
                size="icon"
                aria-label="List view"
                aria-pressed={!grid}
                onClick={() => setGrid(false)}
              >
                <List aria-hidden="true" />
              </Button>
            </div>
          </div>
          {visible.length > 0 && (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <label className="inline-flex min-h-9 items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={allSelected}
                  ref={(input) => {
                    if (input)
                      input.indeterminate = selected.length > 0 && !allSelected;
                  }}
                  onChange={() =>
                    setSelection(allSelected ? [] : visible.map(({ id }) => id))
                  }
                  className="size-4 accent-primary"
                />
                Select all
              </label>
              {selected.length > 0 && (
                <>
                  <span className="text-xs text-muted-foreground">
                    {selected.length} selected
                  </span>
                  {trash ? (
                    <>
                      <Button
                        variant="ghost"
                        disabled={busy}
                        onClick={() => bulk("restore")}
                      >
                        Restore selected
                      </Button>
                      <Button
                        variant="ghost"
                        disabled={busy}
                        onClick={() => {
                          setError("");
                          setPending({ kind: "delete", ids: selected });
                        }}
                        className="text-destructive"
                      >
                        Delete selected
                      </Button>
                    </>
                  ) : (
                    <>
                      <Button
                        variant="ghost"
                        disabled={busy}
                        onClick={() =>
                          bulk(view === "Favorites" ? "unfavorite" : "favorite")
                        }
                      >
                        {view === "Favorites"
                          ? "Unfavorite selected"
                          : "Favorite selected"}
                      </Button>
                      <Button
                        variant="ghost"
                        disabled={busy}
                        onClick={() => bulk("trash")}
                      >
                        Trash selected
                      </Button>
                    </>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      )}
      {error && !pending && (
        <p role="alert" className="px-4 pt-3 text-sm text-destructive sm:px-6">
          {error}
        </p>
      )}
      {documents.length === 0 && view === "All documents" && !query ? (
        empty
      ) : visible.length === 0 ? (
        <p className="px-5 py-12 text-center text-sm text-muted-foreground">
          {query.trim()
            ? "No documents match your search."
            : trash
              ? "Trash is empty."
              : view === "Recent"
                ? "Documents you open will appear here."
                : view === "Favorites"
                  ? "No favorites yet."
                  : "The library is empty."}
        </p>
      ) : (
        <ul
          role="list"
          aria-label="Saved PDFs"
          className={
            grid
              ? "grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 xl:grid-cols-3"
              : "divide-y divide-border"
          }
        >
          {visible.map((record) => (
            <DocumentItem
              key={record.id}
              document={record}
              grid={grid}
              selected={selected.includes(record.id)}
              busy={busy}
              onSelect={() =>
                setSelection(
                  selected.includes(record.id)
                    ? selected.filter((id) => id !== record.id)
                    : [...selected, record.id],
                )
              }
              onAction={(action) => handleItem(action, record)}
            />
          ))}
        </ul>
      )}
      <DocumentDialog
        pending={pending}
        busy={busy}
        name={name}
        error={error}
        onClose={() => {
          setPending(undefined);
          setError("");
        }}
        onClosed={() => heading.current?.focus()}
        onNameChange={setName}
        onConfirm={(action) => {
          if (action.kind === "rename")
            void run(() => renameDocument(action.id, name));
          else void run(() => updateDocuments(action.ids, "delete"), true);
        }}
      />
    </>
  );
}
