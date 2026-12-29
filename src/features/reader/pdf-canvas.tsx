import type { PDFDocumentProxy, PDFPageProxy, RenderTask } from "pdfjs-dist";
import { memo, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import type { Size } from "@/features/reader/reader-layout";
import {
  releaseCanvas,
  type Raster,
  type RasterCache,
} from "@/features/reader/raster-cache";
import type { RenderQueue } from "@/features/reader/render-queue";

export const PdfCanvas = memo(function PdfCanvas({
  pdf,
  number,
  size,
  rasterScale,
  rotation,
  pixelRatio,
  priority,
  cache,
  queue,
  onSize,
}: {
  pdf: PDFDocumentProxy;
  number: number;
  size: Size;
  rasterScale: number;
  rotation: number;
  pixelRatio: number;
  priority: number;
  cache: RasterCache;
  queue: RenderQueue;
  onSize: (number: number, size: Size) => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const displayed = useRef<Raster>(undefined);
  const work = useRef<ReturnType<RenderQueue["enqueue"]>>(undefined);
  const currentPriority = useRef(priority);
  const [attempt, setAttempt] = useState(0);
  const [failedKey, setFailedKey] = useState("");
  const key = `${rasterScale}:${rotation}:${pixelRatio}`;
  const requestKey = `${key}:${attempt}`;

  useEffect(() => {
    currentPriority.current = priority;
    work.current?.prioritize(priority);
  }, [priority]);

  useEffect(() => {
    const element = host.current;
    if (!element) return;
    displayed.current = cache.take(number);
    if (displayed.current) element.replaceChildren(displayed.current.canvas);
    return () => {
      if (displayed.current) cache.put(number, displayed.current);
      displayed.current = undefined;
    };
  }, [cache, number]);

  useEffect(() => {
    const element = host.current;
    if (!element) return;
    if (displayed.current?.rotation !== rotation && displayed.current) {
      releaseCanvas(displayed.current.canvas);
      displayed.current = undefined;
    }
    if (displayed.current?.key === key) return;

    const job = queue.enqueue(currentPriority.current, async (signal) => {
      let page: PDFPageProxy | undefined;
      let canvas: HTMLCanvasElement | undefined;
      let rendering: RenderTask | undefined;
      const cancel = () => rendering?.cancel();
      try {
        page = await pdf.getPage(number);
        if (signal.aborted) return;
        const native = page.getViewport({ scale: 1 });
        if (
          !Number.isFinite(native.width) ||
          !Number.isFinite(native.height) ||
          native.width <= 0 ||
          native.height <= 0
        ) {
          throw new Error("Invalid page dimensions");
        }
        onSize(number, { width: native.width, height: native.height });

        const viewport = page.getViewport({
          scale: rasterScale,
          rotation: (page.rotate + rotation) % 360,
        });
        const { width, height } = viewport;
        const density = Math.min(
          pixelRatio,
          8192 / Math.max(width, height),
          Math.sqrt(6_000_000 / (width * height)),
        );
        canvas = document.createElement("canvas");
        canvas.setAttribute("role", "img");
        canvas.setAttribute("aria-label", `PDF page ${number}`);
        canvas.dataset.rendered = "false";
        canvas.dataset.rotation = String(rotation);
        canvas.className = "block h-full w-full";
        canvas.width = Math.max(1, Math.floor(width * density));
        canvas.height = Math.max(1, Math.floor(height * density));
        rendering = page.render({
          canvas,
          viewport,
          transform: [canvas.width / width, 0, 0, canvas.height / height, 0, 0],
          background: "#ffffff",
        });
        signal.addEventListener("abort", cancel, { once: true });
        await rendering.promise;
        if (signal.aborted) return;
        canvas.dataset.rendered = "true";
        if (displayed.current) releaseCanvas(displayed.current.canvas);
        element.replaceChildren(canvas);
        displayed.current = { key, canvas, rotation };
        canvas = undefined;
        setFailedKey("");
      } catch {
        if (!signal.aborted) setFailedKey(requestKey);
      } finally {
        signal.removeEventListener("abort", cancel);
        if (canvas) releaseCanvas(canvas);
        page?.cleanup();
      }
    });
    work.current = job;
    return () => {
      job.cancel();
      work.current = undefined;
    };
  }, [
    pdf,
    number,
    rasterScale,
    rotation,
    pixelRatio,
    key,
    requestKey,
    queue,
    onSize,
  ]);

  return (
    <article
      data-page={number}
      aria-label={`Page ${number}`}
      className="group relative shrink-0 overflow-hidden rounded-[2px] bg-white shadow-float"
      style={{
        width: Math.max(1, size.width),
        height: Math.max(1, size.height),
      }}
    >
      <div ref={host} className="absolute inset-0" />
      {failedKey === requestKey ? (
        <div className="absolute inset-0 overflow-auto bg-card p-3 text-center text-sm">
          <p role="alert" className="mb-2">
            Page {number} could not be rendered.
          </p>
          <Button
            variant="outline"
            onClick={() => setAttempt((value) => value + 1)}
          >
            Retry page
          </Button>
        </div>
      ) : (
        <div
          aria-hidden="true"
          className="absolute inset-0 p-[8%] group-has-[canvas]:invisible motion-safe:animate-pulse"
        >
          <div className="mb-4 h-2 w-1/2 rounded-full bg-slate-200" />
          <div className="h-2 w-3/4 rounded-full bg-slate-100" />
        </div>
      )}
    </article>
  );
});
