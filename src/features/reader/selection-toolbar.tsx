import {
  Copy,
  Highlighter,
  Strikethrough,
  Underline,
  Waves,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  markupKinds,
  markupLabels,
  type MarkupKind,
} from "@/features/reader/markup-types";
import type { useReaderSelection } from "@/features/reader/use-reader-selection";

const icons = {
  highlight: Highlighter,
  underline: Underline,
  strikeout: Strikethrough,
  squiggly: Waves,
};

export function SelectionToolbar({
  selection,
  onMarkup,
  canMarkup,
}: {
  selection: ReturnType<typeof useReaderSelection>;
  onMarkup: (kind: MarkupKind) => void;
  canMarkup: boolean;
}) {
  if (!selection.position) return null;
  return (
    <div
      role="toolbar"
      aria-label="Selected PDF text"
      className="fixed z-20 flex max-w-[calc(100vw-1rem)] flex-wrap items-center gap-0.5 rounded-lg border border-border bg-popover p-1 shadow-float"
      style={selection.position}
    >
      {markupKinds.map((kind) => {
        const Icon = icons[kind];
        return (
          <Button
            key={kind}
            variant="ghost"
            size="icon"
            className="size-8"
            disabled={!canMarkup}
            aria-label={markupLabels[kind]}
            title={kind === "highlight" ? "Highlight (H)" : markupLabels[kind]}
            onPointerDown={(event) => event.preventDefault()}
            onClick={() => onMarkup(kind)}
          >
            <Icon aria-hidden="true" />
          </Button>
        );
      })}
      <Button
        variant="ghost"
        className="min-h-8 px-2.5"
        onPointerDown={(event) => event.preventDefault()}
        onClick={() => void selection.copy()}
      >
        <Copy aria-hidden="true" /> Copy text
      </Button>
      {selection.feedback && (
        <span role="status" className="max-w-20 pr-2 text-xs">
          {selection.feedback}
        </span>
      )}
    </div>
  );
}
