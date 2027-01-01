import { TextLayer, type PageViewport } from "pdfjs-dist";
import { memo, useEffect, useRef, useState, type CSSProperties } from "react";
import { registerMarkupViewport } from "@/features/reader/markup-geometry";
import { pageLinks, type PdfLink } from "@/features/reader/pdf-links";
import {
  matchPieces,
  type Match,
  type PageIndex,
  type PdfTextIndex,
} from "@/features/reader/pdf-text-index";
import type { Size } from "@/features/reader/reader-layout";
import { TextMarkupLayer } from "@/features/reader/text-markup-layer";
import type { PageMarkup } from "@/features/reader/use-text-markups";

const percent = (value: number) => `${value * 100}%`;
// Scale the whole text surface so browser font hinting cannot move its bounds on zoom.
const TEXT_LAYER_SCALE = 2;

function linkPosition(link: PdfLink, viewport: PageViewport): CSSProperties {
  const [x1, y1, x2, y2] = link.bounds;
  const [a, b] = viewport.convertToViewportPoint(x1, y1) as [number, number];
  const [c, d] = viewport.convertToViewportPoint(x2, y2) as [number, number];
  const left = Math.max(0, Math.min(a, c));
  const top = Math.max(0, Math.min(b, d));
  return {
    left: percent(left / viewport.width),
    top: percent(top / viewport.height),
    width: percent(
      Math.max(0, Math.min(viewport.width, Math.max(a, c)) - left) /
        viewport.width,
    ),
    height: percent(
      Math.max(0, Math.min(viewport.height, Math.max(b, d)) - top) /
        viewport.height,
    ),
  };
}

type TextGeometry = {
  index: PageIndex;
  spans: HTMLElement[];
  rotation: number;
  viewport: PageViewport;
};

type Bounds = { left: number; right: number; top: number; bottom: number };

function appendBounds(bounds: Bounds[], next: Bounds) {
  const previous = bounds.at(-1);
  const sameRow =
    previous &&
    Math.abs(previous.top - next.top) <= 1 &&
    Math.abs(previous.bottom - next.bottom) <= 1 &&
    Math.max(previous.left, next.left) <=
      Math.min(previous.right, next.right) + 1;
  const sameColumn =
    previous &&
    Math.abs(previous.left - next.left) <= 1 &&
    Math.abs(previous.right - next.right) <= 1 &&
    Math.max(previous.top, next.top) <=
      Math.min(previous.bottom, next.bottom) + 1;
  if (previous && (sameRow || sameColumn)) {
    previous.left = Math.min(previous.left, next.left);
    previous.right = Math.max(previous.right, next.right);
    previous.top = Math.min(previous.top, next.top);
    previous.bottom = Math.max(previous.bottom, next.bottom);
  } else
    bounds.push({
      left: next.left,
      right: next.right,
      top: next.top,
      bottom: next.bottom,
    });
}

export const PdfPageLayers = memo(function PdfPageLayers({
  store,
  number,
  rotation,
  scale,
  matches,
  activeId,
  onReveal,
  onLink,
  linksEnabled,
  markups,
  onSize,
}: {
  store: PdfTextIndex;
  number: number;
  rotation: number;
  scale: number;
  matches: Match[];
  activeId?: string;
  onReveal: (element: HTMLElement) => void;
  onLink: (destination: string | unknown[]) => void;
  linksEnabled: boolean;
  markups: PageMarkup[];
  onSize: (number: number, size: Size) => void;
}) {
  const text = useRef<HTMLDivElement>(null);
  const highlights = useRef<HTMLDivElement>(null);
  const [geometry, setGeometry] = useState<TextGeometry>();
  const [targets, setTargets] = useState<{
    links: PdfLink[];
    viewport: PageViewport;
    rotation: number;
  }>();

  useEffect(() => {
    const container = text.current;
    if (!container) return;
    let disposed = false;
    let layer: TextLayer | undefined;
    let unregister: (() => void) | undefined;
    void Promise.all([store.pdf.getPage(number), store.getContent(number)])
      .then(async ([page, content]) => {
        if (disposed) return;
        container.style.setProperty("--pdf-user-unit", String(page.userUnit));
        const viewport = page.getViewport({
          scale: 1,
          rotation: (page.rotate + rotation) % 360,
        });
        const native = page.getViewport({ scale: 1 });
        if (
          Number.isFinite(native.width) &&
          Number.isFinite(native.height) &&
          native.width > 0 &&
          native.height > 0
        ) {
          onSize(number, { width: native.width, height: native.height });
        }
        layer = new TextLayer({
          textContentSource: content,
          container,
          viewport,
        });
        await layer.render();
        if (disposed) return;
        unregister = registerMarkupViewport(container, viewport);
        for (const span of layer.textDivs) span.dataset.pdfRun = "";
        setGeometry({
          index: store.getPageIndex(number, content),
          spans: layer.textDivs,
          rotation,
          viewport,
        });
      })
      .catch(() => undefined);
    return () => {
      disposed = true;
      layer?.cancel();
      unregister?.();
      container.replaceChildren();
    };
  }, [number, rotation, store, onSize]);

  useEffect(() => {
    if (!linksEnabled) return;
    let disposed = false;
    void store.pdf
      .getPage(number)
      .then(async (page) => {
        const viewport = page.getViewport({
          scale: 1,
          rotation: (page.rotate + rotation) % 360,
        });
        const links = await pageLinks(page);
        if (!disposed) setTargets({ links, viewport, rotation });
      })
      .catch(() => undefined);
    return () => {
      disposed = true;
    };
  }, [linksEnabled, number, rotation, store]);

  useEffect(() => {
    const overlay = highlights.current;
    if (!overlay) return;
    overlay.replaceChildren();
    if (geometry?.rotation !== rotation || !matches.length) return;
    const frame = requestAnimationFrame(() => {
      const page = overlay.getBoundingClientRect();
      if (!page.width || !page.height) return;
      const fragment = document.createDocumentFragment();
      let firstActive: HTMLElement | undefined;
      for (const match of matches) {
        const bounds: Bounds[] = [];
        for (const piece of matchPieces(geometry.index, match)) {
          const node = geometry.spans[piece.item]?.firstChild;
          if (
            !(node instanceof Text) ||
            !node.isConnected ||
            piece.end > node.length ||
            piece.start >= piece.end
          )
            continue;
          const range = document.createRange();
          range.setStart(node, piece.start);
          range.setEnd(node, piece.end);
          for (const rect of range.getClientRects()) {
            if (rect.width && rect.height) appendBounds(bounds, rect);
          }
        }
        for (const rect of bounds) {
          const marker = document.createElement("div");
          marker.className = "pdf-find-marker";
          marker.dataset.active = String(match.id === activeId);
          marker.style.left = percent((rect.left - page.left) / page.width);
          marker.style.top = percent((rect.top - page.top) / page.height);
          marker.style.width = percent((rect.right - rect.left) / page.width);
          marker.style.height = percent((rect.bottom - rect.top) / page.height);
          fragment.append(marker);
          if (match.id === activeId) firstActive ??= marker;
        }
      }
      overlay.replaceChildren(fragment);
      if (firstActive) onReveal(firstActive);
    });
    return () => cancelAnimationFrame(frame);
  }, [activeId, geometry, matches, onReveal, rotation]);

  return (
    <>
      {geometry?.rotation === rotation && (
        <TextMarkupLayer viewport={geometry.viewport} markups={markups} />
      )}
      <div
        ref={highlights}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-1"
      />
      <div
        className="absolute top-0 left-0 z-2 origin-top-left"
        style={
          {
            "--pdf-layer-scale": TEXT_LAYER_SCALE,
            transform: `scale(${scale / TEXT_LAYER_SCALE})`,
          } as CSSProperties
        }
      >
        <div ref={text} className="pdf-text-layer" />
      </div>
      {linksEnabled && targets?.rotation === rotation && (
        <div className="pointer-events-none absolute inset-0 z-3">
          {targets.links.map((link, index) => {
            const style = linkPosition(link, targets.viewport);
            const className =
              "pdf-page-link pointer-events-auto absolute rounded-sm outline-offset-1";
            if ("url" in link.target) {
              return (
                <a
                  key={index}
                  className={className}
                  style={style}
                  href={link.target.url}
                  title={link.target.url}
                  aria-label={`Open external PDF link to ${link.target.url}`}
                  target="_blank"
                  rel="noopener noreferrer"
                />
              );
            }
            const { destination } = link.target;
            return (
              <button
                key={index}
                type="button"
                aria-label="Go to linked PDF location"
                className={className}
                style={style}
                onClick={() => onLink(destination)}
              />
            );
          })}
        </div>
      )}
    </>
  );
});
