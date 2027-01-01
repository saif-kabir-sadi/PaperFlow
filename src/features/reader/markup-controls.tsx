import { Highlighter, Pencil, Redo2, Trash2, Undo2 } from "lucide-react";
import { Popover } from "radix-ui";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  markupColors,
  markupKinds,
  markupLabels,
  type MarkupKind,
  type MarkupStyle,
  type TextMarkup,
} from "@/features/reader/markup-types";
import type { useTextMarkups } from "@/features/reader/use-text-markups";

function StylePicker({
  style,
  onChange,
  editing = false,
}: {
  style: MarkupStyle;
  onChange: (style: MarkupStyle) => void;
  editing?: boolean;
}) {
  return (
    <div className="space-y-2.5">
      <div
        role="group"
        aria-label={editing ? "Edit markup color" : "Markup color"}
        className="flex flex-wrap items-center gap-1.5"
      >
        {markupColors.map(({ name, value }) => (
          <button
            key={name}
            type="button"
            title={name}
            aria-label={name}
            aria-pressed={style.color === value}
            className="size-7 rounded-full border border-border aria-pressed:ring-2 aria-pressed:ring-brand aria-pressed:ring-offset-2 aria-pressed:ring-offset-popover"
            style={{ backgroundColor: value }}
            onClick={() => onChange({ ...style, color: value })}
          />
        ))}
        <input
          type="color"
          title="Custom color"
          aria-label="Custom color"
          value={style.color}
          className="size-8 cursor-pointer rounded-md border border-border bg-background p-0.5"
          onChange={(event) =>
            onChange({ ...style, color: event.currentTarget.value })
          }
        />
      </div>
      <label className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <span>Opacity</span>
        <input
          type="range"
          min={10}
          max={100}
          step={5}
          value={Math.round(style.opacity * 100)}
          className="min-w-20 flex-1 accent-primary"
          onChange={(event) =>
            onChange({
              ...style,
              opacity: Number(event.currentTarget.value) / 100,
            })
          }
        />
        <span className="w-9 text-right tabular-nums">
          {Math.round(style.opacity * 100)}%
        </span>
      </label>
    </div>
  );
}

export function MarkupControls({
  markup,
  onGoTo,
}: {
  markup: ReturnType<typeof useTextMarkups>;
  onGoTo: (page: number) => void;
}) {
  const [editor, setEditor] = useState<{
    before: TextMarkup;
    draft: MarkupStyle & { kind: MarkupKind };
  }>();
  const { entries, ready, busy } = markup;
  return (
    <div
      role="group"
      aria-label="Markup controls"
      className="flex shrink-0 items-center gap-0.5"
    >
      <Button
        variant="ghost"
        size="icon"
        className="size-9"
        aria-label="Undo markup"
        title="Undo markup"
        disabled={!markup.canUndo || busy}
        onClick={markup.undo}
      >
        <Undo2 aria-hidden="true" />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        className="size-9"
        aria-label="Redo markup"
        title="Redo markup"
        disabled={!markup.canRedo || busy}
        onClick={markup.redo}
      >
        <Redo2 aria-hidden="true" />
      </Button>
      <Popover.Root
        onOpenChange={(open) => {
          if (!open) setEditor(undefined);
        }}
      >
        <Popover.Trigger asChild>
          <Button
            variant="outline"
            aria-label="Text markups"
            className="min-h-9 gap-1.5 px-2.5"
            disabled={!ready}
          >
            <Highlighter aria-hidden="true" />{" "}
            <span className="hidden sm:inline">Markup</span>
          </Button>
        </Popover.Trigger>
        <Popover.Content
          aria-label={editor ? "Edit text markup" : "Text markups and style"}
          align="end"
          sideOffset={8}
          className="z-30 w-[min(20rem,calc(100vw-1rem))] max-h-[min(65dvh,var(--radix-popover-content-available-height))] overflow-auto rounded-xl border border-border bg-popover p-3.5 text-popover-foreground shadow-float"
        >
          {editor ? (
            <div className="space-y-3">
              <div>
                <h2 className="text-sm font-semibold">Edit markup</h2>
                <p className="mt-1 line-clamp-2 break-words text-xs text-muted-foreground">
                  {editor.before.selectedText}
                </p>
              </div>
              <label className="flex items-center gap-2 text-sm">
                Type
                <select
                  value={editor.draft.kind}
                  className="min-h-9 flex-1 rounded-md border border-input bg-background px-2 text-sm"
                  onChange={(event) =>
                    setEditor({
                      ...editor,
                      draft: {
                        ...editor.draft,
                        kind: event.currentTarget.value as MarkupKind,
                      },
                    })
                  }
                >
                  {markupKinds.map((kind) => (
                    <option key={kind} value={kind}>
                      {markupLabels[kind]}
                    </option>
                  ))}
                </select>
              </label>
              <StylePicker
                editing
                style={editor.draft}
                onChange={(style) =>
                  setEditor({ ...editor, draft: { ...editor.draft, ...style } })
                }
              />
              <div className="flex flex-wrap justify-between gap-1.5">
                <Button
                  variant="ghost"
                  className="text-destructive hover:text-destructive"
                  aria-label="Delete markup"
                  disabled={busy}
                  onClick={() =>
                    void markup.remove(editor.before).then((saved) => {
                      if (saved) setEditor(undefined);
                    })
                  }
                >
                  <Trash2 aria-hidden="true" /> Delete
                </Button>
                <div className="flex gap-1">
                  <Button variant="ghost" onClick={() => setEditor(undefined)}>
                    Back
                  </Button>
                  <Button
                    disabled={busy}
                    onClick={() =>
                      void markup
                        .edit(editor.before, editor.draft)
                        .then((saved) => {
                          if (saved) setEditor(undefined);
                        })
                    }
                  >
                    Save markup
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            <>
              <h2 className="mb-2.5 text-sm font-semibold">New markup style</h2>
              <StylePicker style={markup.style} onChange={markup.setStyle} />
              <h2 className="mt-4 border-t border-border pt-3 text-sm font-semibold">
                Saved markups{" "}
                <span className="text-xs font-normal text-muted-foreground">
                  {entries.length}
                </span>
              </h2>
              {entries.length ? (
                <ul className="mt-2 space-y-1">
                  {entries.map((record) => (
                    <li key={record.id}>
                      <button
                        type="button"
                        aria-label={`Edit ${markupLabels[record.kind].toLowerCase()}: ${record.selectedText}`}
                        className="flex w-full items-center gap-2 rounded-md p-2 text-left text-sm hover:bg-accent"
                        onClick={() => {
                          setEditor({
                            before: record,
                            draft: {
                              kind: record.kind,
                              color: record.color,
                              opacity: record.opacity,
                            },
                          });
                          const first = record.pages[0];
                          if (first) onGoTo(first.page);
                        }}
                      >
                        <span
                          aria-hidden="true"
                          className="size-3 shrink-0 rounded-full"
                          style={{ backgroundColor: record.color }}
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate">
                            {record.selectedText}
                          </span>
                          <span className="block text-xs text-muted-foreground">
                            {markupLabels[record.kind]} · Page{" "}
                            {record.pages[0]?.page}
                          </span>
                        </span>
                        <Pencil
                          aria-hidden="true"
                          className="size-3.5 shrink-0 text-muted-foreground"
                        />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-1.5 text-xs text-muted-foreground">
                  Select PDF text to add a markup.
                </p>
              )}
            </>
          )}
        </Popover.Content>
      </Popover.Root>
    </div>
  );
}
