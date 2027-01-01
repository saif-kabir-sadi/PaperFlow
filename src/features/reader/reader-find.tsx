import { ArrowDown, ArrowUp, X } from "lucide-react";
import type { Ref } from "react";
import { Button } from "@/components/ui/button";
import type { Query } from "@/features/reader/pdf-text-index";
import type { useReaderFind } from "@/features/reader/use-reader-find";

export function ReaderFind({
  query,
  active,
  field,
  onQuery,
  onStep,
  onClose,
}: {
  query: Query;
  active: ReturnType<typeof useReaderFind>["active"];
  field: Ref<HTMLInputElement>;
  onQuery: (query: Query) => void;
  onStep: (direction: -1 | 1) => void;
  onClose: () => void;
}) {
  const count = active?.data.matches.length ?? 0;
  const status = !query.term.trim()
    ? ""
    : !active
      ? "Searching PDF…"
      : count
        ? `${active.current + 1} of ${count} matches`
        : !active.data.hasText && !active.data.failures
          ? "No selectable text found. This PDF may be scanned."
          : "No matches found.";
  return (
    <section
      aria-label="Find in PDF"
      className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-2 border-b border-border bg-card px-3 py-2 sm:px-5"
    >
      <form
        role="search"
        aria-label="Search this document"
        className="flex w-full min-w-0 items-center gap-1 sm:w-auto"
        onSubmit={(event) => event.preventDefault()}
      >
        <input
          ref={field}
          autoFocus
          type="search"
          aria-label="Search PDF text"
          placeholder="Find in PDF"
          value={query.term}
          onFocus={(event) => event.currentTarget.select()}
          onChange={(event) =>
            onQuery({ ...query, term: event.currentTarget.value })
          }
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.nativeEvent.isComposing) {
              event.preventDefault();
              onStep(event.shiftKey ? -1 : 1);
            }
          }}
          className="h-9 min-w-20 flex-1 rounded-md border border-input bg-background px-3 text-sm sm:w-56"
        />
        <Button
          variant="ghost"
          size="icon"
          aria-label="Previous match"
          disabled={!count}
          onClick={() => onStep(-1)}
        >
          <ArrowUp aria-hidden="true" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Next match"
          disabled={!count}
          onClick={() => onStep(1)}
        >
          <ArrowDown aria-hidden="true" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Close PDF search"
          onClick={onClose}
        >
          <X aria-hidden="true" />
        </Button>
      </form>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
        <label className="flex items-center gap-1.5">
          <input
            type="checkbox"
            checked={query.caseSensitive}
            onChange={(event) =>
              onQuery({
                ...query,
                caseSensitive: event.currentTarget.checked,
              })
            }
          />
          Match case
        </label>
        <label className="flex items-center gap-1.5">
          <input
            type="checkbox"
            checked={query.wholeWord}
            onChange={(event) =>
              onQuery({
                ...query,
                wholeWord: event.currentTarget.checked,
              })
            }
          />
          Whole words
        </label>
      </div>
      <p
        role="status"
        aria-live="polite"
        className="min-w-0 text-xs text-muted-foreground"
      >
        {status}
        {active?.data.failures
          ? ` Text unavailable on ${active.data.failures} page(s).`
          : ""}
      </p>
    </section>
  );
}
