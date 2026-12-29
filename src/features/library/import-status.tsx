import { Check, CircleAlert, Copy, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PdfPasswordForm } from "@/components/shared/pdf-password-form";
import { usePdfImport } from "@/features/library/import-pdfs";

const icons = { saved: Check, duplicate: Copy, error: CircleAlert };

export function ImportStatus() {
  const { progress, results, dismiss, passwordRequest } = usePdfImport();
  if (!progress && results.length === 0) return null;
  const saved = results.filter((result) => result.kind === "saved").length;
  return (
    <section
      aria-label="Import results"
      className="workspace-panel mt-4 rounded-xl border border-border bg-card px-4 py-3 sm:px-6"
    >
      <div className="flex min-h-10 items-center justify-between gap-3">
        <p role="status" className="min-w-0 text-sm font-medium wrap-anywhere">
          {progress
            ? `${progress.stage} · ${progress.completed + 1} of ${progress.total} · ${progress.filename}`
            : `Import complete · ${saved} of ${results.length} saved`}
        </p>
        {!progress && (
          <Button
            variant="ghost"
            size="icon"
            onClick={dismiss}
            aria-label="Dismiss import results"
          >
            <X aria-hidden="true" />
          </Button>
        )}
      </div>
      {progress && (
        <progress
          aria-label="Files processed"
          className="mt-2 block h-2 w-full accent-primary"
          value={progress.completed}
          max={progress.total}
        />
      )}
      {passwordRequest && (
        <div className="mt-4 max-w-sm">
          <PdfPasswordForm
            request={passwordRequest}
            cancelLabel="Skip this PDF"
          />
        </div>
      )}
      {results.length > 0 && (
        <ul className="mt-2 divide-y divide-border text-sm">
          {results.map(({ filename, kind, message }, index) => {
            const Icon = icons[kind];
            return (
              <li key={index} className="flex items-start gap-2 py-2">
                <Icon
                  aria-hidden="true"
                  className={`mt-0.5 size-4 shrink-0 ${kind === "error" ? "text-destructive" : "text-brand"}`}
                />
                <div className="min-w-0 wrap-anywhere">
                  <span className="font-medium">{filename}</span>
                  <p className="text-xs text-muted-foreground">{message}</p>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
