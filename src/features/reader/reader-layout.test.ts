import { expect, it } from "vitest";
import {
  clampPage,
  clampZoom,
  getFitScale,
  rotateSize,
  scalePercent,
  visibleSpread,
} from "@/features/reader/reader-layout";

it("keeps an odd final page by itself and groups even pages with their spread", () => {
  expect(visibleSpread(2, 5)).toEqual([1, 2]);
  expect(visibleSpread(4, 5)).toEqual([3, 4]);
  expect(visibleSpread(5, 5)).toEqual([5]);
});

it("fits a rotated spread within both dimensions and keeps a fixed custom zoom", () => {
  const sizes = [
    rotateSize({ width: 480, height: 640 }, 90),
    { width: 480, height: 540 },
  ];
  const container = { width: 1000, height: 410 };
  const fitWidth = getFitScale("width", sizes, container, "spread");
  const fitPage = getFitScale("page", sizes, container, "spread");
  expect((sizes[0]!.width + sizes[1]!.width) * fitWidth + 16).toBeCloseTo(958);
  expect(fitPage * 540).toBeCloseTo(368);
  expect(scalePercent(getFitScale(125, sizes, container, "spread"))).toBe(125);
});

it("bounds page and zoom input", () => {
  expect(clampPage(0, 9)).toBe(1);
  expect(clampPage(17, 9)).toBe(9);
  expect(clampZoom(0)).toBe(10);
  expect(clampZoom(900)).toBe(400);
});
