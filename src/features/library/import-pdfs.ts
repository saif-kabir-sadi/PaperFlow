import { create } from "zustand";
import { libraryDb, saveDocument } from "@/lib/database/library-db";
import type { PdfPasswordRequest } from "@/lib/pdf/load-pdf";

type Stage =
  "Checking file" | "Reading PDF" | "Creating thumbnail" | "Saving locally";
interface ImportResult {
  filename: string;
  kind: "saved" | "duplicate" | "error";
  message: string;
}
interface ImportState {
  progress: {
    filename: string;
    stage: Stage;
    completed: number;
    total: number;
  } | null;
  results: ImportResult[];
  passwordRequest: PdfPasswordRequest | null;
  start: (files: File[]) => Promise<void>;
  dismiss: () => void;
}

export function isQuotaError(error: unknown): boolean {
  const visited = new Set<object>();
  const pending = [error];
  while (pending.length) {
    const current = pending.pop();
    if (typeof current !== "object" || current === null || visited.has(current))
      continue;
    if ("name" in current && current.name === "QuotaExceededError") return true;
    visited.add(current);
    if ("inner" in current) pending.push(current.inner);
    if ("cause" in current) pending.push(current.cause);
  }
  return false;
}

async function importFile(
  file: File,
  progress: (stage: Stage) => void,
  onPassword: (request: PdfPasswordRequest) => void,
) {
  const header = await file.slice(0, 1024).text();
  if (!/%PDF-\d\.\d/.test(header)) {
    return {
      kind: "error",
      message: "This file does not have a valid PDF header.",
    } as const;
  }
  const bytes = await file.arrayBuffer();
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  const fingerprint = Array.from(new Uint8Array(digest), (value) =>
    value.toString(16).padStart(2, "0"),
  ).join("");
  const duplicate = {
    kind: "duplicate",
    message: "Already in your library.",
  } as const;
  const existing = await libraryDb.documents.get({ fingerprint });
  if (existing?.trashedAt) {
    return {
      kind: "duplicate",
      message: "Already in Trash. Restore it to return it to the library.",
    } as const;
  }
  if (existing) return duplicate;

  progress("Reading PDF");
  const { inspectPdf, PdfImportError } = await import("@/lib/pdf/inspect-pdf");
  let parsed;
  try {
    parsed = await inspectPdf(
      bytes,
      () => progress("Creating thumbnail"),
      onPassword,
    );
  } catch (error) {
    if (error instanceof PdfImportError)
      return { kind: "error", message: error.message } as const;
    throw error;
  }

  const { thumbnail, ...metadata } = parsed;
  progress("Saving locally");
  const saved = await saveDocument(
    {
      id: crypto.randomUUID(),
      fingerprint,
      filename: file.name,
      size: file.size,
      importedAt: Date.now(),
      ...metadata,
    },
    file.slice(0, file.size, "application/pdf"),
    thumbnail,
  );
  return saved
    ? ({ kind: "saved", message: "Saved on this device." } as const)
    : duplicate;
}

export const usePdfImport = create<ImportState>((set, get) => ({
  progress: null,
  results: [],
  passwordRequest: null,
  dismiss: () => set({ results: [] }),
  async start(files) {
    if (get().progress || !files.length) return;
    set({ results: [] });
    for (const [completed, file] of files.entries()) {
      const update = (stage: Stage) =>
        set({
          progress: {
            filename: file.name,
            stage,
            completed,
            total: files.length,
          },
        });
      update("Checking file");
      let result;
      try {
        result = await importFile(file, update, (request) =>
          set({
            passwordRequest: {
              incorrect: request.incorrect,
              submit(password) {
                set({ passwordRequest: null });
                request.submit(password);
              },
              cancel() {
                set({ passwordRequest: null });
                request.cancel();
              },
            },
          }),
        );
      } catch (error) {
        result = {
          kind: "error",
          message: isQuotaError(error)
            ? "Browser storage is full. Free up space and try again."
            : "The import could not be completed. Check that browser storage is available and try again.",
        } as const;
      }
      set((state) => ({
        results: [...state.results, { filename: file.name, ...result }],
      }));
    }
    set({ progress: null, passwordRequest: null });
  },
}));
