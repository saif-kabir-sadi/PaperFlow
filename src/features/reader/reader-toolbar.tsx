import {
  ChevronLeft,
  ChevronRight,
  Maximize,
  Minimize,
  Minus,
  Plus,
  RotateCw,
  Search,
} from "lucide-react";
import type { Ref } from "react";
import { Button } from "@/components/ui/button";
import {
  clampPage,
  clampZoom,
  MIN_ZOOM,
  MAX_ZOOM,
  type ReadingMode,
  type Zoom,
} from "@/features/reader/reader-layout";

function NumberField({
  label,
  value,
  suffix,
  onCommit,
}: {
  label: string;
  value: number;
  suffix?: string;
  onCommit: (value: number) => void;
}) {
  return (
    <form
      className="flex shrink-0 items-center gap-1"
      onSubmit={(event) => {
        event.preventDefault();
        const form = event.currentTarget;
        const entry = new FormData(form).get("value");
        const number =
          typeof entry === "string" && entry.trim() ? Number(entry) : NaN;
        form.reset();
        if (Number.isFinite(number)) onCommit(number);
      }}
    >
      <input
        key={value}
        name="value"
        type="text"
        inputMode="numeric"
        enterKeyHint="go"
        aria-label={label}
        defaultValue={value}
        className="h-9 w-14 rounded-md border border-input bg-background px-1 text-center text-sm tabular-nums"
      />
      {suffix && (
        <span className="text-xs text-muted-foreground">{suffix}</span>
      )}
    </form>
  );
}

export function ReaderToolbar({
  page,
  count,
  mode,
  zoom,
  percent,
  fullscreen,
  canFullscreen,
  onPage,
  onStep,
  onMode,
  onZoom,
  onRotate,
  onFullscreen,
  onFind,
  findOpen,
  findTrigger,
}: {
  page: number;
  count: number;
  mode: ReadingMode;
  zoom: Zoom;
  percent: number;
  fullscreen: boolean;
  canFullscreen: boolean;
  onPage: (page: number) => void;
  onStep: (direction: -1 | 1) => void;
  onMode: (mode: ReadingMode) => void;
  onZoom: (zoom: Zoom) => void;
  onRotate: () => void;
  onFullscreen: () => void;
  onFind: () => void;
  findOpen: boolean;
  findTrigger: Ref<HTMLButtonElement>;
}) {
  const first = mode === "spread" ? page <= 2 : page === 1;
  const last =
    mode === "spread"
      ? Math.floor((page - 1) / 2) === Math.floor((count - 1) / 2)
      : page === count;
  return (
    <div
      role="toolbar"
      aria-label="PDF reading controls"
      className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-2 border-b border-border bg-card px-3 py-2 sm:px-5"
    >
      <div className="flex items-center gap-1">
        <Button
          variant="ghost"
          size="icon"
          className="size-9"
          aria-label="Previous page"
          disabled={first}
          onClick={() => onStep(-1)}
        >
          <ChevronLeft aria-hidden="true" />
        </Button>
        <NumberField
          label="Page number"
          value={page}
          suffix={`/ ${count}`}
          onCommit={(value) => onPage(clampPage(value, count))}
        />
        <Button
          variant="ghost"
          size="icon"
          className="size-9"
          aria-label="Next page"
          disabled={last}
          onClick={() => onStep(1)}
        >
          <ChevronRight aria-hidden="true" />
        </Button>
      </div>
      <div className="flex items-center gap-1">
        <Button
          variant="ghost"
          size="icon"
          className="size-9"
          aria-label="Zoom out"
          disabled={percent <= MIN_ZOOM}
          onClick={() => onZoom(clampZoom(percent / 1.2))}
        >
          <Minus aria-hidden="true" />
        </Button>
        <NumberField
          label="Zoom percentage"
          value={percent}
          suffix="%"
          onCommit={(value) => onZoom(clampZoom(value))}
        />
        <Button
          variant="ghost"
          size="icon"
          className="size-9"
          aria-label="Zoom in"
          disabled={percent >= MAX_ZOOM}
          onClick={() => onZoom(clampZoom(percent * 1.2))}
        >
          <Plus aria-hidden="true" />
        </Button>
      </div>
      <div className="flex items-center gap-1.5">
        <Button
          variant={zoom === "width" ? "outline" : "ghost"}
          aria-pressed={zoom === "width"}
          className="min-h-9 px-2.5"
          onClick={() => onZoom("width")}
        >
          Fit width
        </Button>
        <Button
          variant={zoom === "page" ? "outline" : "ghost"}
          aria-pressed={zoom === "page"}
          className="min-h-9 px-2.5"
          onClick={() => onZoom("page")}
        >
          Fit page
        </Button>
      </div>
      <div className="flex items-center gap-1.5">
        <select
          aria-label="Reading mode"
          value={mode}
          onChange={(event) => onMode(event.target.value as ReadingMode)}
          className="h-9 rounded-md border border-input bg-background px-2 text-sm"
        >
          <option value="continuous">Continuous</option>
          <option value="single">Single page</option>
          <option value="spread">Two pages</option>
        </select>
        <Button
          variant="ghost"
          size="icon"
          className="size-9"
          aria-label="Rotate clockwise"
          onClick={onRotate}
        >
          <RotateCw aria-hidden="true" />
        </Button>
        {canFullscreen && (
          <Button
            variant="ghost"
            size="icon"
            className="size-9"
            aria-label={fullscreen ? "Exit fullscreen" : "Enter fullscreen"}
            onClick={onFullscreen}
          >
            {fullscreen ? (
              <Minimize aria-hidden="true" />
            ) : (
              <Maximize aria-hidden="true" />
            )}
          </Button>
        )}
        <Button
          ref={findTrigger}
          variant="ghost"
          size="icon"
          className="size-9"
          aria-label="Find in PDF"
          aria-expanded={findOpen}
          onClick={onFind}
        >
          <Search aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}
