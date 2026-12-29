import { ArrowLeft, BookOpen } from "lucide-react";
import type { ReactNode, Ref } from "react";
import { Link } from "react-router";
import { Button } from "@/components/ui/button";

export function ReaderFrame({
  title,
  actions,
  children,
  frameRef,
}: {
  title: string;
  actions?: ReactNode;
  children: ReactNode;
  frameRef?: Ref<HTMLElement>;
}) {
  return (
    <main
      ref={frameRef}
      className="flex h-dvh min-h-0 flex-col overflow-hidden bg-background"
    >
      <header className="flex min-h-15 shrink-0 items-center gap-2 border-b border-border bg-card px-3 sm:gap-4 sm:px-5">
        <Button asChild variant="ghost" className="shrink-0 px-2.5">
          <Link to="/" aria-label="Back to library">
            <ArrowLeft aria-hidden="true" />{" "}
            <span className="hidden sm:inline">Library</span>
          </Link>
        </Button>
        <span aria-hidden="true" className="h-5 w-px shrink-0 bg-border" />
        <BookOpen
          aria-hidden="true"
          className="hidden size-4 shrink-0 text-brand sm:block"
        />
        <h1
          title={title}
          className="min-w-0 flex-1 truncate text-sm font-semibold sm:text-base"
        >
          {title}
        </h1>
        {actions}
      </header>
      {children}
    </main>
  );
}

export function ReaderSkeleton() {
  return (
    <div
      className="min-h-0 flex-1 overflow-hidden bg-reader-board px-4 pt-6"
      role="status"
    >
      <span className="sr-only">Loading PDF</span>
      <div
        aria-hidden="true"
        className="mx-auto h-full max-w-xl rounded-sm border border-border bg-card p-10 shadow-panel motion-safe:animate-pulse"
      >
        <div className="mb-8 h-5 w-2/3 rounded-sm bg-muted" />
        <div className="space-y-3">
          {[100, 100, 80, 94, 60].map((width, index) => (
            <div
              key={index}
              className="h-2.5 rounded-sm bg-muted"
              style={{ width: `${width}%` }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

export function ReaderLoading() {
  return (
    <ReaderFrame title="PDF reader">
      <ReaderSkeleton />
    </ReaderFrame>
  );
}
