import { expect, it } from "vitest";
import { RasterCache } from "@/features/reader/raster-cache";
import { RenderQueue } from "@/features/reader/render-queue";
import {
  anchorPage,
  pageIndexAt,
  pageLayout,
} from "@/features/reader/reader-layout";

function raster(key: string, width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return { key, canvas, rotation: 0 };
}

it("returns a recent raster by ownership and frees evicted backing stores", () => {
  const cache = new RasterCache(100, 2);
  const old = raster("old", 6, 10);
  const recent = raster("recent", 6, 10);
  cache.put(1, old);
  cache.put(2, recent);
  expect(old.canvas.width).toBe(0);
  expect(cache.take(1)).toBeUndefined();
  expect(cache.take(2)).toBe(recent);
  expect(recent.canvas.width).toBe(6);
  expect(cache.take(2)).toBeUndefined();
  cache.put(2, recent);
  cache.clear();
  expect(recent.canvas.width).toBe(0);
});

it("runs visible jobs ahead of overscan, with two active slots and queued cancellation", async () => {
  const queue = new RenderQueue();
  const started: string[] = [];
  let unblock = () => {};
  queue.enqueue(2, async () => {
    started.push("nearby");
  });
  const canceled = queue.enqueue(0, async () => {
    started.push("canceled");
  });
  let active: AbortSignal | undefined;
  const visible = queue.enqueue(0, (signal) => {
    active = signal;
    started.push("visible");
    return new Promise<void>((resolve) => {
      unblock = resolve;
    });
  });
  queue.enqueue(1, async () => {
    started.push("next");
  });
  canceled.cancel();
  await Promise.resolve();
  expect(started).toEqual(["visible", "next"]);
  visible.cancel();
  expect(active?.aborted).toBe(true);
  unblock();
  await Promise.resolve();
  await Promise.resolve();
  expect(started).toEqual(["visible", "next", "nearby"]);
});

it("keeps the same document point when a variable-height layout changes", () => {
  const sizes = [
    { width: 480, height: 640 },
    { width: 550, height: 400 },
  ];
  const before = pageLayout(sizes, null, 1, 400, false);
  const after = pageLayout(sizes, null, 2, 400, false);
  const focus = { x: 110, y: 90 };
  const offset = { x: 44, y: 705 };
  const index = pageIndexAt(before.slots, offset.y + focus.y);
  expect(index).toBe(1);
  const result = anchorPage(
    before.slots[index]!,
    after.slots[index]!,
    offset,
    focus,
  );
  expect(result).toEqual({ x: 178, y: 1464 });
  expect(after.height).toBe(2136);
});
