import type { PDFDocumentProxy, RenderTask } from "pdfjs-dist";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import type { Size } from "@/features/reader/reader-layout";

export function PdfCanvas({
  pdf,
  number,
  size,
  scale,
  rotation,
  eager,
}: {
  pdf: PDFDocumentProxy;
  number: number;
  size: Size;
  scale: number;
  rotation: number;
  eager: boolean;
}) {
  const slot = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [seen, setSeen] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{
    key: string;
    status: "ready" | "error";
  }>();
  const key = `${scale}:${rotation}:${attempt}`;
  const status = result?.key === key ? result.status : "loading";
  const active = eager || seen;

  useEffect(() => {
    const target = slot.current;
    if (!target || active) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting) setSeen(true);
    });
    observer.observe(target);
    return () => observer.disconnect();
  }, [active]);

  useEffect(() => {
    const element = canvas.current;
    if (!element || !active) return;
    let disposed = false;
    let rendering: RenderTask | undefined;
    async function render(target: HTMLCanvasElement) {
      try {
        const page = await pdf.getPage(number);
        if (disposed) return;
        const viewport = page.getViewport({
          scale,
          rotation: (page.rotate + rotation) % 360,
        });
        const { width, height } = viewport;
        if (
          !Number.isFinite(width) ||
          !Number.isFinite(height) ||
          width <= 0 ||
          height <= 0
        )
          throw new Error("Invalid page dimensions");
        // Limit backing allocation for unusually large pages while keeping CSS geometry.
        const rasterScale = Math.min(
          window.devicePixelRatio || 1,
          8192 / Math.max(width, height),
          Math.sqrt(8_000_000 / (width * height)),
        );
        target.width = Math.max(1, Math.floor(width * rasterScale));
        target.height = Math.max(1, Math.floor(height * rasterScale));
        rendering = page.render({
          canvas: target,
          viewport,
          transform: [target.width / width, 0, 0, target.height / height, 0, 0],
          background: "#ffffff",
        });
        await rendering.promise;
        if (!disposed) setResult({ key, status: "ready" });
      } catch {
        if (!disposed) setResult({ key, status: "error" });
      }
    }
    void render(element);
    return () => {
      disposed = true;
      rendering?.cancel();
      element.width = element.height = 0;
    };
  }, [pdf, number, scale, rotation, active, key]);

  return (
    <article
      ref={slot}
      data-page={number}
      aria-label={`Page ${number}`}
      className="relative shrink-0 overflow-hidden rounded-[2px] bg-white shadow-float"
      style={{
        width: Math.max(1, size.width * scale),
        height: Math.max(1, size.height * scale),
      }}
    >
      <canvas
        ref={canvas}
        role="img"
        aria-label={`PDF page ${number}`}
        data-rendered={status === "ready"}
        className={`block h-full w-full ${status === "ready" ? "" : "invisible"}`}
      />
      {status === "loading" && active && (
        <div
          aria-hidden="true"
          className="absolute inset-0 p-[8%] motion-safe:animate-pulse"
        >
          <div className="mb-4 h-2 w-1/2 rounded-full bg-slate-200" />
          <div className="h-2 w-3/4 rounded-full bg-slate-100" />
        </div>
      )}
      {status === "error" && (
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
      )}
    </article>
  );
}
