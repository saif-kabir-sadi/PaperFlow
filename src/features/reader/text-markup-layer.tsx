import type { PageViewport } from "pdfjs-dist";
import { memo } from "react";
import { projectQuad } from "@/features/reader/markup-geometry";
import type {
  MarkupKind,
  PdfPoint,
  PdfQuad,
} from "@/features/reader/markup-types";
import type { PageMarkup } from "@/features/reader/use-text-markups";

function interpolate(a: PdfPoint, b: PdfPoint, fraction: number): PdfPoint {
  return [a[0] + (b[0] - a[0]) * fraction, a[1] + (b[1] - a[1]) * fraction];
}

function distance(a: PdfPoint, b: PdfPoint) {
  return Math.hypot(b[0] - a[0], b[1] - a[1]);
}

function markupShape(
  quad: PdfQuad,
  kind: MarkupKind,
  color: string,
  key: number,
) {
  const points = (values: PdfPoint[]) =>
    values.map((value) => value.join(",")).join(" ");
  if (kind === "highlight")
    return <polygon key={key} points={points(quad)} fill={color} />;
  const [topLeft, topRight, bottomRight, bottomLeft] = quad;
  const height = distance(topLeft, bottomLeft);
  const fraction = kind === "strikeout" ? 0.5 : 0.92;
  const start = interpolate(topLeft, bottomLeft, fraction);
  const end = interpolate(topRight, bottomRight, fraction);
  const weight = Math.min(3, Math.max(0.55, height * 0.075));
  if (kind !== "squiggly") {
    return (
      <polyline
        key={key}
        points={points([start, end])}
        fill="none"
        stroke={color}
        strokeWidth={weight}
        strokeLinecap="round"
      />
    );
  }
  const segments = Math.max(
    2,
    Math.min(
      512,
      Math.round(distance(start, end) / Math.max(1.25, weight * 1.6)),
    ),
  );
  const amplitude = Math.min(2, height * 0.09);
  const wave = Array.from({ length: segments + 1 }, (_, index): PdfPoint => {
    const [x, y] = interpolate(start, end, index / segments);
    const offset =
      index === 0 || index === segments ? 0 : amplitude * (index % 2 ? -1 : 1);
    return [
      x + ((bottomLeft[0] - topLeft[0]) / height) * offset,
      y + ((bottomLeft[1] - topLeft[1]) / height) * offset,
    ];
  });
  return (
    <polyline
      key={key}
      points={points(wave)}
      fill="none"
      stroke={color}
      strokeWidth={weight}
      strokeLinejoin="round"
      strokeLinecap="round"
    />
  );
}

export const TextMarkupLayer = memo(function TextMarkupLayer({
  viewport,
  markups,
}: {
  viewport: PageViewport;
  markups: PageMarkup[];
}) {
  if (!markups.length) return null;
  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${viewport.width} ${viewport.height}`}
      preserveAspectRatio="none"
      className="pointer-events-none absolute inset-0 z-1 h-full w-full mix-blend-multiply"
    >
      {markups.map(({ record, quads }) => (
        <g
          key={record.id}
          data-markup-id={record.id}
          data-markup-kind={record.kind}
          data-markup-color={record.color}
          opacity={record.opacity}
        >
          {quads.map((quad, index) =>
            markupShape(
              projectQuad(quad, viewport),
              record.kind,
              record.color,
              index,
            ),
          )}
        </g>
      ))}
    </svg>
  );
});
