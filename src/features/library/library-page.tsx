import { Upload } from "lucide-react";
import { useReducedMotion } from "motion/react";
import * as m from "motion/react-m";
import { useRef, useState } from "react";
import emptyLibrary from "@/assets/empty-library.webp";
import { Button } from "@/components/ui/button";
import { DocumentBrowser } from "@/features/library/document-browser";
import { usePdfImport } from "@/features/library/import-pdfs";
import { ImportStatus } from "@/features/library/import-status";
import { StorageUsage } from "@/features/library/storage-usage";
import { useLibrary } from "@/features/library/use-library";
import { cn } from "@/lib/utils";

export function LibraryPage() {
  const { state, retry } = useLibrary();
  const { progress, start } = usePdfImport();
  const input = useRef<HTMLInputElement>(null);
  const dragDepth = useRef(0);
  const [isDragging, setIsDragging] = useState(false);
  const canImport = state.status === "ready" && !progress;
  const documents = state.status === "ready" ? state.documents : [];

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="page-title">Document library</h1>
        <Button onClick={() => input.current?.click()} disabled={!canImport}>
          <Upload aria-hidden="true" /> Add PDFs
        </Button>
        <input
          ref={input}
          type="file"
          accept=".pdf,application/pdf"
          aria-label="Choose PDF files"
          multiple
          hidden
          onChange={(event) => {
            const files = Array.from(event.currentTarget.files ?? []);
            event.currentTarget.value = "";
            if (canImport) void start(files);
          }}
        />
      </div>
      <ImportStatus />
      <section
        aria-labelledby="all-documents"
        className={cn(
          "workspace-panel mt-6 overflow-hidden rounded-xl border border-border bg-card shadow-panel",
          isDragging && canImport && "border-brand ring-2 ring-ring",
        )}
        onDragEnter={(event) => {
          if (!event.dataTransfer.types.includes("Files")) return;
          event.preventDefault();
          dragDepth.current += 1;
          setIsDragging(true);
        }}
        onDragLeave={() => {
          dragDepth.current = Math.max(0, dragDepth.current - 1);
          if (!dragDepth.current) setIsDragging(false);
        }}
        onDragOver={(event) => {
          if (!event.dataTransfer.types.includes("Files")) return;
          event.preventDefault();
          event.dataTransfer.dropEffect = canImport ? "copy" : "none";
        }}
        onDrop={(event) => {
          if (!event.dataTransfer.types.includes("Files")) return;
          event.preventDefault();
          dragDepth.current = 0;
          setIsDragging(false);
          if (canImport) void start(Array.from(event.dataTransfer.files));
        }}
      >
        {state.status !== "ready" && (
          <h2
            id="all-documents"
            className="border-b border-border px-4 py-4 text-sm font-semibold sm:px-6"
          >
            All documents
          </h2>
        )}
        {state.status === "loading" ? (
          <p className="p-5 text-sm text-muted-foreground" role="status">
            Loading local library…
          </p>
        ) : state.status === "error" ? (
          <div className="space-y-3 p-5 text-sm">
            <p role="alert">PaperFlow could not open browser storage.</p>
            <Button variant="outline" onClick={retry}>
              Try again
            </Button>
          </div>
        ) : (
          <DocumentBrowser
            documents={documents}
            empty={<EmptyLibrary />}
            dragging={isDragging && canImport}
          />
        )}
      </section>
      {state.status === "ready" && (
        <StorageUsage
          originalBytes={documents.reduce(
            (bytes, document) => bytes + document.size,
            0,
          )}
        />
      )}
    </>
  );
}

function EmptyLibrary() {
  const reduceMotion = useReducedMotion();
  return (
    <div className="flex min-h-80 flex-col items-center justify-center px-5 py-9 text-center sm:min-h-96">
      <div className="library-art relative mb-5 grid h-42 w-full max-w-68 place-items-center sm:h-50">
        <m.img
          src={emptyLibrary}
          alt=""
          width={368}
          height={360}
          className="relative h-auto w-39 sm:w-46"
          initial={reduceMotion ? false : { y: 6 }}
          animate={{ y: 0 }}
          transition={{ duration: 0.22, ease: "easeOut" }}
          fetchPriority="high"
        />
      </div>
      <h3 className="text-[22px] font-semibold tracking-tight">
        No documents yet
      </h3>
      <p className="mt-2.5 max-w-xs text-sm leading-6 text-muted-foreground">
        Drop PDFs here or choose Add PDFs. Files are stored in this browser.
      </p>
    </div>
  );
}
