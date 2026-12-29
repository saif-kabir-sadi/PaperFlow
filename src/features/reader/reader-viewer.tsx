import type { PDFDocumentProxy } from "pdfjs-dist";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { saveReadingPosition } from "@/lib/database/document-actions";
import { PdfCanvas } from "@/features/reader/pdf-canvas";
import { ReaderFrame } from "@/features/reader/reader-frame";
import {
  BOARD_PADDING,
  PAGE_GAP,
  clampPage,
  getFitScale,
  rotateSize,
  scalePercent,
  visibleSpread,
  type ReadingMode,
  type Size,
  type Zoom,
} from "@/features/reader/reader-layout";
import { ReaderToolbar } from "@/features/reader/reader-toolbar";

export function ReaderViewer({
  id,
  title,
  pdf,
  sizes,
  savedPage,
}: {
  id: string;
  title: string;
  pdf: PDFDocumentProxy;
  sizes: Size[];
  savedPage?: number;
}) {
  const count = sizes.length;
  const [page, setPage] = useState(() => clampPage(savedPage ?? 1, count));
  const [mode, setMode] = useState<ReadingMode>("continuous");
  const [zoom, setZoom] = useState<Zoom>("page");
  const [rotation, setRotation] = useState(0);
  const [anchor, setAnchor] = useState(0);
  const [viewport, setViewport] = useState<Size>();
  const [fullscreen, setFullscreen] = useState(false);
  const [notice, setNotice] = useState("");
  const frame = useRef<HTMLElement>(null);
  const board = useRef<HTMLDivElement>(null);
  const stack = useRef<HTMLDivElement>(null);
  const lastScroll = useRef(0);
  const currentPage = useRef(page);
  const rotated = sizes.map((size) => rotateSize(size, rotation));
  const pages =
    mode === "continuous"
      ? sizes.map((_, index) => index + 1)
      : mode === "spread"
        ? visibleSpread(page, count)
        : [page];
  const measure =
    mode === "continuous"
      ? rotated
      : pages.map((number) => rotated[number - 1]!);
  const scale = viewport ? getFitScale(zoom, measure, viewport, mode) : 1;

  useEffect(() => {
    const element = board.current;
    if (!element) return;
    const measureBoard = () =>
      setViewport((previous) => {
        const width = element.clientWidth;
        const height = element.clientHeight;
        return previous?.width === width && previous.height === height
          ? previous
          : { width, height };
      });
    measureBoard();
    const observer = new ResizeObserver(measureBoard);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const changed = () =>
      setFullscreen(document.fullscreenElement === frame.current);
    document.addEventListener("fullscreenchange", changed);
    return () => document.removeEventListener("fullscreenchange", changed);
  }, []);

  useLayoutEffect(() => {
    const element = board.current;
    if (!element || !viewport) return;
    if (mode === "continuous") {
      const slot = stack.current?.children[currentPage.current - 1];
      if (slot instanceof HTMLElement)
        element.scrollTop = slot.offsetTop - BOARD_PADDING;
    } else {
      element.scrollTop = 0;
    }
    lastScroll.current = element.scrollTop;
  }, [anchor, mode, rotation, scale, viewport]);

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

  function goTo(next: number) {
    changePage(next);
    setAnchor((value) => value + 1);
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
    const content = stack.current;
    if (
      mode !== "continuous" ||
      !element ||
      !content ||
      element.scrollTop === lastScroll.current ||
      !content.children.length
    )
      return;
    lastScroll.current = element.scrollTop;
    if (element.scrollTop <= 1) {
      changePage(1);
      return;
    }
    if (element.scrollTop + element.clientHeight >= element.scrollHeight - 1) {
      changePage(count);
      return;
    }
    const line = element.scrollTop + Math.min(96, element.clientHeight / 4);
    let low = 0;
    let high = content.children.length - 1;
    while (low < high) {
      const mid = Math.ceil((low + high) / 2);
      const slot = content.children[mid] as HTMLElement;
      if (slot.offsetTop <= line) low = mid;
      else high = mid - 1;
    }
    changePage(low + 1);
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
    <ReaderFrame title={title} frameRef={frame}>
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
        onMode={setMode}
        onZoom={setZoom}
        onRotate={() => setRotation((value) => (value + 90) % 360)}
        onFullscreen={() => void toggleFullscreen()}
      />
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
        className="relative min-h-0 flex-1 overflow-auto overscroll-contain bg-reader-board focus-visible:outline-offset-[-3px]"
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
          ref={stack}
          className={`flex min-h-full w-max min-w-full ${mode === "spread" ? "flex-row items-start justify-center" : "flex-col items-center"}`}
          style={{ gap: PAGE_GAP, padding: BOARD_PADDING }}
        >
          {viewport &&
            pages.map((number) => (
              <PdfCanvas
                key={number}
                pdf={pdf}
                number={number}
                size={rotated[number - 1]!}
                scale={scale}
                rotation={rotation}
                eager={mode !== "continuous"}
              />
            ))}
        </div>
      </div>
    </ReaderFrame>
  );
}
