import { useVirtualizer } from "@tanstack/react-virtual";
import type { PDFDocumentProxy } from "pdfjs-dist";
import {
  useCallback,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { MarkupControls } from "@/features/reader/markup-controls";
import type { MarkupKind } from "@/features/reader/markup-types";
import { PdfCanvas } from "@/features/reader/pdf-canvas";
import { resolveDestination } from "@/features/reader/pdf-links";
import { PdfPageLayers } from "@/features/reader/pdf-page-layers";
import { PdfTextIndex, type Match } from "@/features/reader/pdf-text-index";
import { RasterCache } from "@/features/reader/raster-cache";
import { ReaderFind } from "@/features/reader/reader-find";
import { ReaderFrame } from "@/features/reader/reader-frame";
import {
  BOARD_PADDING,
  PAGE_GAP,
  anchorPage,
  clampPage,
  getFitScale,
  pageIndexAt,
  pageLayout,
  rotateSize,
  scalePercent,
  visibleSpread,
  type Point,
  type ReadingMode,
  type Size,
  type Zoom,
} from "@/features/reader/reader-layout";
import { ReaderToolbar } from "@/features/reader/reader-toolbar";
import { RenderQueue } from "@/features/reader/render-queue";
import { SelectionToolbar } from "@/features/reader/selection-toolbar";
import { useReaderFind } from "@/features/reader/use-reader-find";
import { useReaderGestures } from "@/features/reader/use-reader-gestures";
import { useReaderSelection } from "@/features/reader/use-reader-selection";
import {
  useTextMarkups,
  type PageMarkup,
} from "@/features/reader/use-text-markups";
import { saveReadingPosition } from "@/lib/database/document-actions";

const ZOOM_SETTLE_MS = 150;
const NO_MATCHES: Match[] = [];
const NO_MARKUPS: PageMarkup[] = [];

export function ReaderViewer({
  id,
  title,
  pdf,
  initialSize,
  savedPage,
}: {
  id: string;
  title: string;
  pdf: PDFDocumentProxy;
  initialSize: Size;
  savedPage?: number;
}) {
  const count = pdf.numPages;
  const [page, setPage] = useState(() => clampPage(savedPage ?? 1, count));
  const [mode, setMode] = useState<ReadingMode>("continuous");
  const [zoom, setZoom] = useState<Zoom>("page");
  const [rotation, setRotation] = useState(0);
  const [jump, setJump] = useState(0);
  const [viewport, setViewport] = useState<Size>();
  const [pixelRatio, setPixelRatio] = useState(
    () => window.devicePixelRatio || 1,
  );
  const [settledScale, setSettledScale] = useState<number>();
  const [fullscreen, setFullscreen] = useState(false);
  const [notice, setNotice] = useState("");
  const [measured, setMeasured] = useState(() => new Map<number, Size>());
  const [cache] = useState(() => new RasterCache());
  const [queue] = useState(() => new RenderQueue());
  const textIndex = useMemo(() => new PdfTextIndex(pdf), [pdf]);
  const frame = useRef<HTMLElement>(null);
  const board = useRef<HTMLDivElement>(null);
  const currentPage = useRef(page);
  const pinnedPage = useRef(true);
  const lastOffset = useRef<Point>({ x: 0, y: 0 });
  const pendingPoint = useRef<Point>(undefined);
  const linkPoint = useRef<Partial<Point>>(undefined);
  const previous = useRef<{
    layout: ReturnType<typeof pageLayout>;
    mode: ReadingMode;
    jump: number;
  }>(undefined);
  const scrollFrame = useRef(0);
  const shownPage = mode === "continuous" ? null : page;
  const pages = useMemo(
    () =>
      shownPage === null
        ? null
        : mode === "spread"
          ? visibleSpread(shownPage, count)
          : [shownPage],
    [shownPage, mode, count],
  );
  const sizes = useMemo(
    () =>
      Array.from({ length: count }, (_, index) =>
        rotateSize(measured.get(index + 1) ?? initialSize, rotation),
      ),
    [count, measured, initialSize, rotation],
  );
  const scale = useMemo(
    () =>
      viewport
        ? getFitScale(
            zoom,
            pages ? pages.map((number) => sizes[number - 1]!) : sizes,
            viewport,
            mode,
          )
        : 1,
    [zoom, pages, sizes, viewport, mode],
  );
  const layout = useMemo(
    () =>
      pageLayout(sizes, pages, scale, viewport?.width ?? 0, mode === "spread"),
    [sizes, pages, scale, viewport?.width, mode],
  );

  // Consume the mutable virtualizer locally. Its state never enters a memoized page.
  // eslint-disable-next-line react-hooks/incompatible-library
  const virtualizer = useVirtualizer({
    count: mode === "continuous" ? count : 0,
    enabled: mode === "continuous",
    getScrollElement: () => board.current,
    estimateSize: (index) => layout.slots[index]!.height,
    paddingStart: BOARD_PADDING,
    paddingEnd: BOARD_PADDING,
    gap: PAGE_GAP,
    overscan: 2,
    useFlushSync: false,
  });
  const visible =
    mode === "continuous"
      ? virtualizer.getVirtualItems().map(({ index }) => ({
          slot: layout.slots[index]!,
          priority:
            index >= (virtualizer.range?.startIndex ?? 0) &&
            index <= (virtualizer.range?.endIndex ?? 0)
              ? 0
              : 1,
        }))
      : layout.slots.map((slot) => ({ slot, priority: 0 }));
  const selection = useReaderSelection(board);
  const markup = useTextMarkups(id);

  function createMarkup(kind: MarkupKind) {
    const captured = selection.captureMarkup();
    if (!captured) return false;
    void markup
      .create(kind, captured.selectedText, captured.pages)
      .then((saved) => {
        if (saved) captured.clear();
      });
    return true;
  }

  const markupHotkey = useEffectEvent((event: KeyboardEvent) => {
    const target = event.target;
    if (
      event.defaultPrevented ||
      event.isComposing ||
      event.repeat ||
      event.altKey ||
      !markup.ready ||
      markup.busy ||
      (target instanceof Element &&
        target.closest("input, textarea, select, [contenteditable]"))
    )
      return;
    const key = event.key.toLowerCase();
    if (event.ctrlKey || event.metaKey) {
      const redo = key === "y" || (key === "z" && event.shiftKey);
      if (redo && markup.canRedo) {
        event.preventDefault();
        markup.redo();
      } else if (key === "z" && !event.shiftKey && markup.canUndo) {
        event.preventDefault();
        markup.undo();
      }
      return;
    }
    if (key === "h" && !event.shiftKey && createMarkup("highlight"))
      event.preventDefault();
    if (key === "u" && createMarkup(event.shiftKey ? "squiggly" : "underline"))
      event.preventDefault();
  });

  useEffect(() => {
    const listener = (event: KeyboardEvent) => markupHotkey(event);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);

  const onSize = useCallback(
    (number: number, size: Size) => {
      setMeasured((values) => {
        const existing = values.get(number) ?? initialSize;
        if (existing.width === size.width && existing.height === size.height)
          return values;
        return new Map(values).set(number, size);
      });
    },
    [initialSize],
  );

  useEffect(() => {
    const element = board.current;
    if (!element) return;
    const measure = () => {
      const { clientWidth: width, clientHeight: height } = element;
      setViewport((prior) =>
        prior?.width === width && prior.height === height
          ? prior
          : { width, height },
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const density = matchMedia(`(resolution: ${pixelRatio}dppx)`);
    const changed = () => setPixelRatio(window.devicePixelRatio || 1);
    density.addEventListener("change", changed);
    changed();
    return () => density.removeEventListener("change", changed);
  }, [pixelRatio]);

  useEffect(() => {
    if (!viewport || settledScale === scale) return;
    const timer = window.setTimeout(
      () => setSettledScale(scale),
      settledScale === undefined ? 0 : ZOOM_SETTLE_MS,
    );
    return () => clearTimeout(timer);
  }, [viewport, scale, settledScale]);

  useEffect(() => {
    const changed = () =>
      setFullscreen(document.fullscreenElement === frame.current);
    document.addEventListener("fullscreenchange", changed);
    return () => document.removeEventListener("fullscreenchange", changed);
  }, []);

  useEffect(
    () => () => {
      cancelAnimationFrame(scrollFrame.current);
      // Page cleanups first return detached canvases to the session cache.
      queueMicrotask(() => cache.clear());
    },
    [cache],
  );

  useReaderGestures(board, scalePercent(scale), (value, point) => {
    if (value === zoom) return;
    pinnedPage.current = false;
    pendingPoint.current = point;
    setZoom(value);
  });

  useLayoutEffect(() => {
    const element = board.current;
    if (!element || !viewport) return;
    const prior = previous.current;
    previous.current = { layout, mode, jump };
    if (mode === "continuous" && prior?.layout !== layout)
      virtualizer.measure();
    if (prior?.layout === layout && prior.jump === jump && prior.mode === mode)
      return;
    const focus = pendingPoint.current ?? {
      x: viewport.width / 2,
      y: Math.min(96, viewport.height / 4),
    };
    pendingPoint.current = undefined;
    const target =
      mode === "continuous"
        ? layout.slots[currentPage.current - 1]
        : (layout.slots.find(({ number }) => number === currentPage.current) ??
          layout.slots[0]);
    if (!target) return;
    let offset = {
      x: Math.max(0, target.left - BOARD_PADDING),
      y: target.top - BOARD_PADDING,
    };
    if (pinnedPage.current && linkPoint.current) {
      const point = linkPoint.current;
      if (point.x !== undefined)
        offset.x = target.left + point.x * target.width - BOARD_PADDING;
      if (point.y !== undefined)
        offset.y = target.top + point.y * target.height - BOARD_PADDING;
    }
    if (!pinnedPage.current && prior?.mode === mode && prior.jump === jump) {
      const old =
        mode === "continuous"
          ? prior.layout.slots[
              pageIndexAt(prior.layout.slots, lastOffset.current.y + focus.y)
            ]
          : (prior.layout.slots.find(
              (slot) => lastOffset.current.x + focus.x < slot.left + slot.width,
            ) ?? prior.layout.slots.at(-1));
      const next =
        old &&
        (mode === "continuous"
          ? layout.slots[old.number - 1]
          : layout.slots.find(({ number }) => number === old.number));
      if (old && next)
        offset = anchorPage(old, next, lastOffset.current, focus);
    }
    element.scrollTop = offset.y;
    element.scrollLeft = offset.x;
    lastOffset.current = { x: element.scrollLeft, y: element.scrollTop };
  }, [jump, mode, layout, viewport, virtualizer]);

  const changePage = useCallback(
    (next: number) => {
      const value = clampPage(next, count);
      if (currentPage.current === value) return;
      currentPage.current = value;
      setPage(value);
      void saveReadingPosition(id, value).catch(() =>
        setNotice("Your reading position could not be saved."),
      );
    },
    [count, id],
  );

  const goTo = useCallback(
    (next: number, point?: Partial<Point>) => {
      pinnedPage.current = true;
      linkPoint.current = point;
      changePage(next);
      setJump((value) => value + 1);
    },
    [changePage],
  );

  const find = useReaderFind(textIndex, currentPage, goTo);

  const revealMatch = useCallback((marker: HTMLElement) => {
    const element = board.current;
    if (!element) return;
    const area = element.getBoundingClientRect();
    const match = marker.getBoundingClientRect();
    if (match.top < area.top + 12 || match.bottom > area.bottom - 12) {
      pinnedPage.current = false;
      element.scrollTop += match.top - area.top - element.clientHeight * 0.3;
    }
    if (match.left < area.left + 8 || match.right > area.right - 8) {
      pinnedPage.current = false;
      element.scrollLeft += match.left - area.left - element.clientWidth * 0.3;
    }
    lastOffset.current = { x: element.scrollLeft, y: element.scrollTop };
  }, []);

  const followLink = useCallback(
    (destination: string | unknown[]) => {
      void (async () => {
        const target = await resolveDestination(pdf, destination);
        if (!target) throw new Error("Missing destination");
        if (target.x === undefined && target.y === undefined) {
          goTo(target.page);
          return;
        }
        const destinationPage = await pdf.getPage(target.page);
        const view = destinationPage.getViewport({
          scale: 1,
          rotation: (destinationPage.rotate + rotation) % 360,
        });
        const [x, y] = view.convertToViewportPoint(
          target.x ?? destinationPage.view[0] ?? 0,
          target.y ?? destinationPage.view[3] ?? 0,
        );
        const sideways = view.rotation % 180 !== 0;
        goTo(target.page, {
          x:
            (sideways ? target.y : target.x) === undefined
              ? undefined
              : Math.min(1, Math.max(0, x! / view.width)),
          y:
            (sideways ? target.x : target.y) === undefined
              ? undefined
              : Math.min(1, Math.max(0, y! / view.height)),
        });
      })().catch(() =>
        setNotice("This PDF link points to an unavailable location."),
      );
    },
    [goTo, pdf, rotation],
  );

  // Keep the native selection connected during a long drag without keeping its rasters.
  const mounted = new Map(
    visible.map((entry) => [entry.slot.number, { ...entry, raster: true }]),
  );
  if (mode === "continuous") {
    let first = selection.span?.first;
    let last = selection.span?.last;
    if (selection.dragPage && visible.length) {
      first = Math.min(
        first ?? selection.dragPage,
        selection.dragPage,
        visible[0]!.slot.number,
      );
      last = Math.max(
        last ?? selection.dragPage,
        selection.dragPage,
        visible.at(-1)!.slot.number,
      );
    }
    if (first && last) {
      for (let number = first; number <= last; number += 1) {
        const slot = layout.slots[number - 1];
        if (slot && !mounted.has(number))
          mounted.set(number, { slot, priority: 2, raster: false });
      }
    }
  }

  function step(direction: -1 | 1) {
    if (mode === "spread") {
      const first = visibleSpread(currentPage.current, count)[0]!;
      const next = first + direction * 2;
      if (next >= 1 && next <= count) goTo(next);
    } else {
      goTo(currentPage.current + direction);
    }
  }

  function trackScroll() {
    const element = board.current;
    if (!element) return;
    const { scrollTop: y, scrollLeft: x } = element;
    const changedY = lastOffset.current.y !== y;
    const changedX = lastOffset.current.x !== x;
    lastOffset.current = { x, y };
    if (changedX || changedY) pinnedPage.current = false;
    if (mode !== "continuous" || !changedY) return;
    cancelAnimationFrame(scrollFrame.current);
    scrollFrame.current = requestAnimationFrame(() => {
      // A zoom or jump may have replaced this frame's layout.
      if (previous.current?.layout !== layout || lastOffset.current.y !== y)
        return;
      if (y <= 1) changePage(1);
      else if (y + element.clientHeight >= element.scrollHeight - 1)
        changePage(count);
      else
        changePage(
          pageIndexAt(
            layout.slots,
            y + Math.min(96, element.clientHeight / 4),
          ) + 1,
        );
    });
  }

  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement === frame.current)
        await document.exitFullscreen();
      else await frame.current?.requestFullscreen();
    } catch {
      setNotice("The browser could not enter or exit fullscreen.");
    }
  }

  return (
    <ReaderFrame
      title={title}
      frameRef={frame}
      actions={<MarkupControls markup={markup} onGoTo={goTo} />}
    >
      <ReaderToolbar
        page={page}
        count={count}
        mode={mode}
        zoom={zoom}
        percent={scalePercent(scale)}
        fullscreen={fullscreen}
        canFullscreen={Boolean(document.fullscreenEnabled)}
        onPage={goTo}
        onStep={step}
        onMode={(next) => {
          if (next !== mode) pinnedPage.current = true;
          setMode(next);
        }}
        onZoom={(next) => {
          if (next !== zoom) pinnedPage.current = false;
          setZoom(next);
        }}
        onRotate={() => setRotation((value) => (value + 90) % 360)}
        onFullscreen={() => void toggleFullscreen()}
        onFind={find.reveal}
        findOpen={find.open}
        findTrigger={find.trigger}
      />
      {find.open && (
        <ReaderFind
          query={find.query}
          active={find.active}
          field={find.field}
          onQuery={find.setQuery}
          onStep={find.step}
          onClose={find.close}
        />
      )}
      {notice && (
        <p
          role="status"
          className="shrink-0 border-b border-border bg-card px-4 py-2 text-sm text-muted-foreground"
        >
          {notice}
        </p>
      )}
      <div
        ref={board}
        role="region"
        aria-label="PDF pages"
        tabIndex={0}
        className="relative min-h-0 flex-1 touch-pan-x touch-pan-y overflow-auto overscroll-contain bg-reader-board [overflow-anchor:none] focus-visible:outline-offset-[-3px]"
        onScroll={trackScroll}
        onKeyDown={(event) => {
          if (
            event.target !== event.currentTarget ||
            event.altKey ||
            event.ctrlKey ||
            event.metaKey
          )
            return;
          if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
            event.preventDefault();
            step(event.key === "ArrowLeft" ? -1 : 1);
          }
        }}
      >
        <div
          style={{ height: layout.height, width: layout.width }}
          className="relative min-h-full min-w-full"
        >
          {viewport &&
            [...mounted.values()]
              .sort((a, b) => a.slot.number - b.slot.number)
              .map(({ slot, priority, raster }) => (
                <article
                  key={slot.number}
                  data-page={slot.number}
                  aria-label={`Page ${slot.number}`}
                  style={{
                    top: slot.top,
                    left: slot.left,
                    width: slot.width,
                    height: slot.height,
                  }}
                  className="group absolute overflow-hidden rounded-[2px] bg-white shadow-float"
                >
                  {raster && (
                    <PdfCanvas
                      pdf={pdf}
                      number={slot.number}
                      rasterScale={settledScale ?? scale}
                      rotation={rotation}
                      pixelRatio={pixelRatio}
                      priority={priority}
                      cache={cache}
                      queue={queue}
                      onSize={onSize}
                    />
                  )}
                  <PdfPageLayers
                    store={textIndex}
                    number={slot.number}
                    rotation={rotation}
                    scale={scale}
                    matches={find.matches.get(slot.number) ?? NO_MATCHES}
                    activeId={
                      find.selected?.page === slot.number
                        ? find.selected.id
                        : undefined
                    }
                    onReveal={revealMatch}
                    onLink={followLink}
                    linksEnabled={raster}
                    markups={markup.pages.get(slot.number) ?? NO_MARKUPS}
                    onSize={onSize}
                  />
                </article>
              ))}
        </div>
      </div>
      <SelectionToolbar
        selection={selection}
        onMarkup={createMarkup}
        canMarkup={markup.ready && !markup.busy}
      />
      {markup.message && (
        <p
          role="status"
          className="pointer-events-none fixed right-3 bottom-3 z-20 max-w-[calc(100vw-1.5rem)] rounded-lg border border-border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-float"
        >
          {markup.message}
        </p>
      )}
    </ReaderFrame>
  );
}
