import { liveQuery } from "dexie";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  markupColors,
  type MarkupKind,
  type MarkupPage,
  type MarkupStyle,
  type TextMarkup,
} from "@/features/reader/markup-types";
import { libraryDb } from "@/lib/database/library-db";
import {
  MarkupConflict,
  writeMarkup,
  type MarkupChange,
} from "@/lib/database/markup-actions";

export type PageMarkup = { record: TextMarkup; quads: MarkupPage["quads"] };
type Draft = MarkupStyle & { kind: MarkupKind };

export function useTextMarkups(documentId: string) {
  const [entries, setEntries] = useState<TextMarkup[]>();
  const [style, setStyle] = useState<MarkupStyle>({
    color: markupColors[0].value,
    opacity: 0.4,
  });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [history, setHistory] = useState<{
    undo: MarkupChange[];
    redo: MarkupChange[];
  }>({ undo: [], redo: [] });
  const writing = useRef(false);

  useEffect(() => {
    const subscription = liveQuery(() =>
      libraryDb.textMarkups.where("documentId").equals(documentId).toArray(),
    ).subscribe({
      next: (records) =>
        setEntries(records.sort((a, b) => a.createdAt - b.createdAt)),
      error: () => setMessage("Text markups could not be loaded."),
    });
    return () => subscription.unsubscribe();
  }, [documentId]);

  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(() => setMessage(""), 4500);
    return () => clearTimeout(timer);
  }, [message]);

  const pages = useMemo(() => {
    const index = new Map<number, PageMarkup[]>();
    for (const record of entries ?? []) {
      for (const { page, quads } of record.pages) {
        const existing = index.get(page);
        if (existing) existing.push({ record, quads });
        else index.set(page, [{ record, quads }]);
      }
    }
    return index;
  }, [entries]);

  async function run(
    change: MarkupChange,
    move: "new" | "undo" | "redo" = "new",
  ) {
    if (writing.current || !entries) return false;
    writing.current = true;
    setBusy(true);
    setMessage("");
    try {
      await writeMarkup(
        move === "undo"
          ? { before: change.after, after: change.before }
          : change,
      );
      setHistory(({ undo, redo }) => {
        if (move === "undo")
          return { undo: undo.slice(0, -1), redo: [...redo, change] };
        if (move === "redo")
          return { undo: [...undo, change], redo: redo.slice(0, -1) };
        return { undo: [...undo.slice(-49), change], redo: [] };
      });
      setMessage(
        move === "undo"
          ? "Markup change undone."
          : move === "redo"
            ? "Markup change redone."
            : change.after
              ? "Markup saved."
              : "Markup deleted.",
      );
      return true;
    } catch (error) {
      if (error instanceof MarkupConflict) {
        setHistory({ undo: [], redo: [] });
        setMessage(error.message);
      } else {
        setMessage(
          "Markup could not be saved. Check browser storage and try again.",
        );
      }
      return false;
    } finally {
      writing.current = false;
      setBusy(false);
    }
  }

  return {
    entries: entries ?? [],
    ready: Boolean(entries),
    pages,
    style,
    setStyle,
    busy,
    message,
    canUndo: history.undo.length > 0,
    canRedo: history.redo.length > 0,
    create(kind: MarkupKind, selectedText: string, pages: MarkupPage[]) {
      const now = Date.now();
      return run({
        after: {
          id: crypto.randomUUID(),
          documentId,
          kind,
          selectedText,
          pages,
          ...style,
          createdAt: now,
          updatedAt: now,
          revision: crypto.randomUUID(),
        },
      });
    },
    edit(before: TextMarkup, draft: Draft) {
      return run({
        before,
        after: {
          ...before,
          ...draft,
          updatedAt: Math.max(Date.now(), before.updatedAt + 1),
          revision: crypto.randomUUID(),
        },
      });
    },
    remove(before: TextMarkup) {
      return run({ before });
    },
    undo() {
      const change = history.undo.at(-1);
      if (change) void run(change, "undo");
    },
    redo() {
      const change = history.redo.at(-1);
      if (change) void run(change, "redo");
    },
  };
}
