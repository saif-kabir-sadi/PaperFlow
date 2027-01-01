import { useEffect, useRef, useState, type RefObject } from "react";
import { markupViewport, toPdfQuad } from "@/features/reader/markup-geometry";
import type { MarkupPage } from "@/features/reader/markup-types";

type Span = { first: number; last: number };
type Position = { left: number; top: number };

function owner(node: Node | null) {
  const element = node instanceof Element ? node : node?.parentElement;
  const number = Number(
    element?.closest<HTMLElement>("[data-page]")?.dataset.page,
  );
  return Number.isInteger(number) && number > 0 ? number : undefined;
}

function viewerRange(board: HTMLElement) {
  const selection = window.getSelection();
  if (
    !selection ||
    selection.isCollapsed ||
    selection.rangeCount !== 1 ||
    !board.contains(selection.anchorNode) ||
    !board.contains(selection.focusNode)
  )
    return undefined;
  return selection.getRangeAt(0);
}

function readSelection(
  board: HTMLElement,
  range: Range,
  captureGeometry = false,
) {
  const pages: string[] = [];
  const geometry: MarkupPage[] = [];
  for (const layer of board.querySelectorAll(".pdf-text-layer")) {
    if (!range.intersectsNode(layer)) continue;
    const page = owner(layer);
    const viewport = captureGeometry ? markupViewport(layer) : undefined;
    const bounds = viewport ? layer.getBoundingClientRect() : undefined;
    const quads: MarkupPage["quads"] = [];
    let text = "";
    for (const element of layer.querySelectorAll("[data-pdf-run], br")) {
      if (!range.intersectsNode(element)) continue;
      if (element.tagName === "BR") {
        if (text && !text.endsWith("\n")) text += "\n";
        continue;
      }
      const node = element.firstChild;
      if (!(node instanceof Text) || !range.intersectsNode(node)) continue;
      const start =
        range.startContainer === node
          ? range.startOffset
          : range.startContainer === element && range.startOffset > 0
            ? node.length
            : 0;
      const end =
        range.endContainer === node
          ? range.endOffset
          : range.endContainer === element && range.endOffset === 0
            ? 0
            : node.length;
      if (end <= start) continue;
      text += node.data.slice(start, end);
      if (viewport && bounds && node.data.slice(start, end).trim()) {
        const run = document.createRange();
        run.setStart(node, start);
        run.setEnd(node, end);
        const angle =
          Number.parseFloat(
            (element as HTMLElement).style.getPropertyValue("--rotate"),
          ) || 0;
        for (const rect of run.getClientRects()) {
          const quad = toPdfQuad(
            rect,
            bounds,
            viewport,
            viewport.rotation + angle,
          );
          if (quad) quads.push(quad);
        }
      }
    }
    if (text.trim()) pages.push(text.trimEnd());
    if (page && quads.length) geometry.push({ page, quads });
  }
  return { selectedText: pages.join("\n\n"), pages: geometry };
}

export function useReaderSelection(board: RefObject<HTMLDivElement | null>) {
  const [span, setSpan] = useState<Span>();
  const [dragPage, setDragPage] = useState<number>();
  const [position, setPosition] = useState<Position>();
  const [feedback, setFeedback] = useState("");
  const dragging = useRef(false);

  useEffect(() => {
    const element = board.current;
    if (!element) return;
    let frame = 0;
    function refresh() {
      frame = 0;
      const range = viewerRange(element!);
      const start = owner(range?.startContainer ?? null);
      const end = owner(range?.endContainer ?? null);
      const first = start ?? end;
      const last = end ?? start;
      setSpan((previous) => {
        if (!first || !last) return undefined;
        return previous?.first === first && previous.last === last
          ? previous
          : { first, last };
      });
      if (!range || dragging.current || !first) {
        setPosition(undefined);
        return;
      }
      const boardBounds = element!.getBoundingClientRect();
      const rect = Array.from(range.getClientRects())
        .reverse()
        .find(
          (box) =>
            box.width > 0 &&
            box.height > 0 &&
            box.bottom > boardBounds.top &&
            box.top < boardBounds.bottom &&
            box.right > boardBounds.left &&
            box.left < boardBounds.right,
        );
      if (!rect) {
        setPosition(undefined);
        return;
      }
      setPosition({
        left: Math.max(8, Math.min(window.innerWidth - 310, rect.left)),
        top: Math.min(
          boardBounds.bottom - 42,
          Math.max(boardBounds.top + 4, rect.top - 45),
        ),
      });
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(refresh);
    }
    function start(event: PointerEvent) {
      const target = event.target;
      if (
        !(target instanceof Element) ||
        event.button !== 0 ||
        !target.closest(".pdf-text-layer")
      )
        return;
      dragging.current = true;
      setDragPage(owner(target));
      setFeedback("");
      setPosition(undefined);
    }
    function finish() {
      if (dragging.current) {
        dragging.current = false;
        setDragPage(undefined);
      }
      schedule();
    }
    function copy(event: ClipboardEvent) {
      if (
        event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLTextAreaElement
      )
        return;
      const range = viewerRange(element!);
      if (!range || !event.clipboardData) return;
      const { selectedText: value } = readSelection(element!, range);
      if (!value) return;
      event.preventDefault();
      event.clipboardData.setData("text/plain", value);
    }
    document.addEventListener("selectionchange", schedule);
    document.addEventListener("pointerup", finish);
    document.addEventListener("pointercancel", finish);
    document.addEventListener("copy", copy);
    element.addEventListener("pointerdown", start);
    element.addEventListener("scroll", schedule, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("selectionchange", schedule);
      document.removeEventListener("pointerup", finish);
      document.removeEventListener("pointercancel", finish);
      document.removeEventListener("copy", copy);
      element.removeEventListener("pointerdown", start);
      element.removeEventListener("scroll", schedule);
    };
  }, [board]);

  async function copy() {
    const element = board.current;
    const range = element && viewerRange(element);
    if (!element || !range) return;
    const { selectedText: value } = readSelection(element, range);
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setFeedback("Copied");
    } catch {
      setFeedback("Use Ctrl or Cmd + C");
    }
  }
  function captureMarkup() {
    const element = board.current;
    const range = element && viewerRange(element);
    if (!element || !range) return undefined;
    const original = range.cloneRange();
    const data = readSelection(element, range, true);
    if (!data.pages.length || !data.selectedText) return undefined;
    return {
      ...data,
      clear() {
        const current = viewerRange(element);
        if (
          current &&
          current.compareBoundaryPoints(Range.START_TO_START, original) === 0 &&
          current.compareBoundaryPoints(Range.END_TO_END, original) === 0
        ) {
          window.getSelection()?.removeAllRanges();
        }
      },
    };
  }

  return { span, dragPage, position, copy, feedback, captureMarkup };
}
