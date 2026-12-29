import type { PDFDocumentLoadingTask, PDFDocumentProxy } from "pdfjs-dist";
import { useEffect, useState } from "react";
import {
  getOriginal,
  markDocumentOpened,
} from "@/lib/database/document-actions";
import type { DocumentRecord } from "@/lib/database/library-db";
import { loadPdf, type PdfPasswordRequest } from "@/lib/pdf/load-pdf";
import type { Size } from "@/features/reader/reader-layout";

type ReaderState =
  | { kind: "loading"; record?: DocumentRecord }
  | { kind: "password"; record: DocumentRecord; request: PdfPasswordRequest }
  | { kind: "error"; record?: DocumentRecord; message: string }
  | {
      kind: "ready";
      record: DocumentRecord;
      pdf: PDFDocumentProxy;
      sizes: Size[];
    };

export function useReaderDocument(id: string) {
  const [state, setState] = useState<ReaderState>({ kind: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let disposed = false;
    let canceled = false;
    let task: PDFDocumentLoadingTask | undefined;
    let record: DocumentRecord | undefined;

    async function open() {
      try {
        const source = await getOriginal(id);
        record = source.record;
        if (disposed) return;
        if (record.trashedAt) {
          setState({
            kind: "error",
            record,
            message:
              "This PDF is in Trash. Restore it from the library to open it.",
          });
          return;
        }
        setState({ kind: "loading", record });
        const bytes = await source.blob.arrayBuffer();
        if (disposed) return;
        const document = record;
        task = loadPdf(bytes, (request) => {
          if (disposed) {
            request.cancel();
            return;
          }
          setState({
            kind: "password",
            record: document,
            request: {
              incorrect: request.incorrect,
              submit(password) {
                setState({ kind: "loading", record: document });
                request.submit(password);
              },
              cancel() {
                canceled = true;
                request.cancel();
              },
            },
          });
        });
        const pdf = await task.promise;
        if (pdf.numPages < 1) throw new Error("Missing pages");
        const sizes: Size[] = [];
        for (let start = 1; start <= pdf.numPages && !disposed; start += 8) {
          const pages = await Promise.all(
            Array.from(
              { length: Math.min(8, pdf.numPages - start + 1) },
              (_, index) => pdf.getPage(start + index),
            ),
          );
          for (const page of pages) {
            const { width, height } = page.getViewport({ scale: 1 });
            sizes.push(
              Number.isFinite(width) &&
                Number.isFinite(height) &&
                width > 0 &&
                height > 0
                ? { width, height }
                : { width: 612, height: 792 },
            );
          }
        }
        if (disposed) return;
        void markDocumentOpened(id).catch(() => undefined);
        setState({ kind: "ready", record: document, pdf, sizes });
      } catch {
        if (!disposed)
          setState({
            kind: "error",
            record,
            message: canceled
              ? "Password entry canceled."
              : "This PDF could not be opened. It may be missing, damaged, or use unsupported features.",
          });
      }
    }
    void open();
    return () => {
      disposed = true;
      void task?.destroy().catch(() => undefined);
    };
  }, [id, attempt]);
  return {
    state,
    retry() {
      setState({ kind: "loading", record: state.record });
      setAttempt((value) => value + 1);
    },
  };
}
