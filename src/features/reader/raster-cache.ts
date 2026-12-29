export interface Raster {
  key: string;
  rotation: number;
  canvas: HTMLCanvasElement;
}

export function releaseCanvas(canvas: HTMLCanvasElement) {
  canvas.remove();
  canvas.width = canvas.height = 0;
}

export class RasterCache {
  private entries = new Map<number, Raster>();
  private pixels = 0;

  constructor(
    private maxPixels = 12_000_000,
    private maxEntries = 6,
  ) {}

  take(page: number) {
    const raster = this.entries.get(page);
    if (raster) {
      this.entries.delete(page);
      this.pixels -= raster.canvas.width * raster.canvas.height;
    }
    return raster;
  }

  put(page: number, raster: Raster) {
    const previous = this.take(page);
    if (previous && previous.canvas !== raster.canvas)
      releaseCanvas(previous.canvas);
    const pixels = raster.canvas.width * raster.canvas.height;
    if (pixels === 0 || pixels > this.maxPixels) {
      releaseCanvas(raster.canvas);
      return;
    }
    raster.canvas.remove();
    this.entries.set(page, raster);
    this.pixels += pixels;
    while (
      this.pixels > this.maxPixels ||
      this.entries.size > this.maxEntries
    ) {
      const first = this.entries.keys().next();
      if (first.done) break;
      const evicted = this.take(first.value);
      if (evicted) releaseCanvas(evicted.canvas);
    }
  }

  clear() {
    for (const { canvas } of this.entries.values()) releaseCanvas(canvas);
    this.entries.clear();
    this.pixels = 0;
  }
}
