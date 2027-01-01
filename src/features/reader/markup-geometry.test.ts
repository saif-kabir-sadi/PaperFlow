import type { PageViewport } from "pdfjs-dist";
import { expect, it } from "vitest";
import { projectQuad, toPdfQuad } from "@/features/reader/markup-geometry";
import type { PdfQuad } from "@/features/reader/markup-types";

const original: PdfQuad = [
  [30, 190],
  [70, 190],
  [70, 170],
  [30, 170],
];

function viewport(rotation: number) {
  const sideways = rotation % 180 !== 0;
  return {
    width: sideways ? 200 : 100,
    height: sideways ? 100 : 200,
    convertToViewportPoint(x: number, y: number) {
      if (rotation === 90) return [y - 20, x - 10];
      if (rotation === 180) return [110 - x, y - 20];
      if (rotation === 270) return [220 - y, 110 - x];
      return [x - 10, 220 - y];
    },
    convertToPdfPoint(x: number, y: number) {
      if (rotation === 90) return [y + 10, x + 20];
      if (rotation === 180) return [110 - x, y + 20];
      if (rotation === 270) return [110 - y, 220 - x];
      return [x + 10, 220 - y];
    },
  } as PageViewport;
}

it.each([0, 90, 180, 270])(
  "retains the same coordinates and baseline orientation when captured at %i degrees",
  (rotation) => {
    const view = viewport(rotation);
    const points = projectQuad(original, view).map(([x, y]) => [
      50 + 2 * x,
      90 + 2 * y,
    ]);
    const x = points.map(([value]) => value!);
    const y = points.map((point) => point[1]!);
    const captured = toPdfQuad(
      {
        left: Math.min(...x),
        right: Math.max(...x),
        top: Math.min(...y),
        bottom: Math.max(...y),
      },
      {
        left: 50,
        right: 50 + 2 * view.width,
        top: 90,
        bottom: 90 + 2 * view.height,
      },
      view,
      rotation,
    );
    expect(captured).toEqual(original);
    expect(projectQuad(captured!, viewport((rotation + 90) % 360))).toEqual(
      projectQuad(original, viewport((rotation + 90) % 360)),
    );
  },
);

it("clips ranges at the displayed CropBox and skips empty selections", () => {
  const box = { left: 50, right: 250, top: 90, bottom: 490 };
  expect(
    toPdfQuad(
      { left: 40, right: 90, top: 110, bottom: 130 },
      box,
      viewport(0),
      0,
    ),
  ).toEqual([
    [10, 210],
    [30, 210],
    [30, 200],
    [10, 200],
  ]);
  expect(
    toPdfQuad(
      { left: 20, right: 40, top: 100, bottom: 130 },
      box,
      viewport(0),
      0,
    ),
  ).toBeUndefined();
});
