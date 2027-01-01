import { Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { useReaderSelection } from "@/features/reader/use-reader-selection";

export function SelectionToolbar({
  selection,
}: {
  selection: ReturnType<typeof useReaderSelection>;
}) {
  if (!selection.position) return null;
  return (
    <div
      role="toolbar"
      aria-label="Selected PDF text"
      className="fixed z-20 flex items-center gap-2 rounded-lg border border-border bg-popover p-1 shadow-float"
      style={selection.position}
    >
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
