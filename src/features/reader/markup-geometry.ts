import type { PageViewport } from "pdfjs-dist";
import type { PdfPoint, PdfQuad } from "@/features/reader/markup-types";

type Bounds = { left: number; top: number; right: number; bottom: number };
const pageViewports = new WeakMap<Element, PageViewport>();

export function registerMarkupViewport(layer: Element, viewport: PageViewport) {
  pageViewports.set(layer, viewport);
  return () => pageViewports.delete(layer);
}

export function markupViewport(layer: Element) {
  return pageViewports.get(layer);
}

export function toPdfQuad(
  rect: Bounds,
  layer: Bounds,
  viewport: PageViewport,
  textRotation: number,
): PdfQuad | undefined {
  const width = layer.right - layer.left;
  const height = layer.bottom - layer.top;
  const left = Math.max(rect.left, layer.left);
  const top = Math.max(rect.top, layer.top);
  const right = Math.min(rect.right, layer.right);
  const bottom = Math.min(rect.bottom, layer.bottom);
  if (width <= 0 || height <= 0 || right - left < 0.1 || bottom - top < 0.1)
    return undefined;

  const corners: PdfQuad = [
    [left, top],
    [right, top],
    [right, bottom],
    [left, bottom],
  ];
  // Restore text-relative corner order when the viewport or run is quarter-turned.
  const turns = ((Math.round(textRotation / 90) % 4) + 4) % 4;
  return corners.map((_, index) => {
    const [x, y] = corners[(index + turns) % 4]!;
    return viewport.convertToPdfPoint(
      ((x - layer.left) / width) * viewport.width,
      ((y - layer.top) / height) * viewport.height,
    ) as PdfPoint;
  }) as PdfQuad;
}

export function projectQuad(quad: PdfQuad, viewport: PageViewport): PdfQuad {
  return quad.map(
    ([x, y]) => viewport.convertToViewportPoint(x, y) as PdfPoint,
  ) as PdfQuad;
}
