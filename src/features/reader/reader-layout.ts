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

export interface PageSlot extends Size {
  number: number;
  top: number;
  left: number;
}

export function pageLayout(
  sizes: Size[],
  pages: number[] | null,
  scale: number,
  viewportWidth: number,
  spread: boolean,
) {
  const numbers = pages ?? sizes.map((_, index) => index + 1);
  const slots: PageSlot[] = numbers.map((number) => ({
    number,
    width: Math.max(1, sizes[number - 1]!.width * scale),
    height: Math.max(1, sizes[number - 1]!.height * scale),
    top: BOARD_PADDING,
    left: BOARD_PADDING,
  }));
  const paperWidth = spread
    ? slots.reduce(
        (sum, slot) => sum + slot.width,
        PAGE_GAP * Math.max(0, slots.length - 1),
      )
    : slots.reduce((max, slot) => Math.max(max, slot.width), 0);
  const width = Math.max(viewportWidth, paperWidth + BOARD_PADDING * 2);
  let top = BOARD_PADDING;
  let left = (width - paperWidth) / 2;
  for (const slot of slots) {
    slot.left = spread ? left : (width - slot.width) / 2;
    slot.top = top;
    if (spread) left += slot.width + PAGE_GAP;
    else top += slot.height + PAGE_GAP;
  }
  const height = spread
    ? slots.reduce((max, slot) => Math.max(max, slot.height), 0) +
      BOARD_PADDING * 2
    : top - PAGE_GAP + BOARD_PADDING;
  return { slots, width, height };
}

export function pageIndexAt(slots: PageSlot[], offset: number) {
  let low = 0;
  let high = slots.length - 1;
  while (low < high) {
    const middle = Math.ceil((low + high) / 2);
    if (slots[middle]!.top <= offset) low = middle;
    else high = middle - 1;
  }
  return low;
}

export interface Point {
  x: number;
  y: number;
}

export function anchorPage(
  previous: PageSlot,
  next: PageSlot,
  offset: Point,
  focus: Point,
) {
  return {
    x:
      next.left +
      ((offset.x + focus.x - previous.left) / previous.width) * next.width -
      focus.x,
    y:
      next.top +
      ((offset.y + focus.y - previous.top) / previous.height) * next.height -
      focus.y,
  };
}
