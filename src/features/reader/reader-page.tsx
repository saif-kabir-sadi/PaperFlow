import { FileWarning } from "lucide-react";
import { useEffect } from "react";
import { useParams } from "react-router";
import { appName } from "@/app/config";
import { PdfPasswordForm } from "@/components/shared/pdf-password-form";
import { Button } from "@/components/ui/button";
import { documentName } from "@/features/library/document-view";
import { ReaderFrame, ReaderSkeleton } from "@/features/reader/reader-frame";
import { ReaderViewer } from "@/features/reader/reader-viewer";
import { useReaderDocument } from "@/features/reader/use-reader-document";
import "@/features/reader/reader-text.css";

export function ReaderPage() {
  const { documentId } = useParams();
  return <ReaderDocument key={documentId} id={documentId ?? ""} />;
}

function ReaderDocument({ id }: { id: string }) {
  const { state, retry } = useReaderDocument(id);
  const title = state.record ? documentName(state.record) : "PDF reader";
  useEffect(() => {
    document.title = `${title} · ${appName}`;
  }, [title]);
  if (state.kind === "ready") {
    return (
      <ReaderViewer
        id={id}
        title={title}
        pdf={state.pdf}
        initialSize={state.initialSize}
        savedPage={state.record.lastReadPage}
      />
    );
  }
  return (
    <ReaderFrame title={title}>
      {state.kind === "loading" ? (
        <ReaderSkeleton />
      ) : (
        <div className="min-h-0 flex-1 overflow-auto bg-reader-board px-4 py-10">
          <section className="mx-auto max-w-md rounded-xl border border-border bg-card p-5 shadow-panel sm:p-6">
            {state.kind === "password" ? (
              <PdfPasswordForm request={state.request} />
            ) : (
              <>
                <FileWarning
                  className="mb-3 size-5 text-destructive"
                  aria-hidden="true"
                />
                <h2 className="font-semibold">Unable to open PDF</h2>
                <p role="alert" className="mt-2 text-sm text-muted-foreground">
                  {state.message}
                </p>
                <Button variant="outline" className="mt-4" onClick={retry}>
                  Retry PDF
                </Button>
              </>
            )}
          </section>
        </div>
      )}
    </ReaderFrame>
  );
}
