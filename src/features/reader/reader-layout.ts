export type ReadingMode = "continuous" | "single" | "spread";
export type Zoom = "width" | "page" | number;
export interface Size {
  width: number;
  height: number;
}

export const PAGE_GAP = 16;
export const BOARD_PADDING = 20;
export const MIN_ZOOM = 10;
export const MAX_ZOOM = 400;
const CSS_POINT = 96 / 72;

export function clampPage(page: number, count: number) {
  return Math.min(count, Math.max(1, Math.round(page)));
}

export function clampZoom(percent: number) {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Math.round(percent)));
}

export function visibleSpread(page: number, count: number) {
  const first = 2 * Math.floor((page - 1) / 2) + 1;
  return first < count ? [first, first + 1] : [first];
}

export function rotateSize(size: Size, rotation: number) {
  return rotation % 180 ? { width: size.height, height: size.width } : size;
}

export function getFitScale(
  zoom: Zoom,
  sizes: Size[],
  container: Size,
  mode: ReadingMode,
) {
  if (typeof zoom === "number") return (zoom / 100) * CSS_POINT;
  const width = sizes.reduce(
    (max, size) =>
      mode === "spread" ? max + size.width : Math.max(max, size.width),
    0,
  );
  const height = sizes.reduce((max, size) => Math.max(max, size.height), 1);
  const spreadGap = mode === "spread" && sizes.length > 1 ? PAGE_GAP : 0;
  const widthScale =
    Math.max(1, container.width - BOARD_PADDING * 2 - spreadGap - 2) /
    Math.max(1, width);
  const heightScale =
    Math.max(1, container.height - BOARD_PADDING * 2 - 2) / height;
  return Math.min(
    (MAX_ZOOM / 100) * CSS_POINT,
    zoom === "page" ? Math.min(widthScale, heightScale) : widthScale,
  );
}

export function scalePercent(scale: number) {
  return Math.max(1, Math.round((scale / CSS_POINT) * 100));
}
