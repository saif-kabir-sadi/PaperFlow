import type { PDFDocumentProxy, PDFPageProxy } from "pdfjs-dist";

export type PdfLink = {
  bounds: [number, number, number, number];
  target: { url: string } | { destination: string | unknown[] };
};

export function safePdfUrl(value: unknown) {
  if (typeof value !== "string") return undefined;
  try {
    const url = new URL(value);
    if (
      (url.protocol === "https:" || url.protocol === "http:") &&
      !url.username &&
      !url.password
    )
      return url.href;
    if (url.protocol === "mailto:") return url.href;
  } catch {
    // The document has no trusted base URL for relative links.
  }
  return undefined;
}

export async function pageLinks(page: PDFPageProxy): Promise<PdfLink[]> {
  const annotations: unknown[] = await page.getAnnotations({
    intent: "display",
  });
  const links: PdfLink[] = [];
  for (const annotation of annotations) {
    if (
      typeof annotation !== "object" ||
      annotation === null ||
      !("subtype" in annotation) ||
      annotation.subtype !== "Link" ||
      !("rect" in annotation)
    )
      continue;
    const rect: unknown = annotation.rect;
    if (
      !Array.isArray(rect) ||
      rect.length !== 4 ||
      !rect.every(
        (value: unknown) => typeof value === "number" && Number.isFinite(value),
      )
    )
      continue;
    const bounds = rect as PdfLink["bounds"];
    const url = safePdfUrl("url" in annotation ? annotation.url : undefined);
    const destination = "dest" in annotation ? annotation.dest : undefined;
    if (url) links.push({ bounds, target: { url } });
    else if (
      (typeof destination === "string" && destination.length > 0) ||
      Array.isArray(destination)
    )
      links.push({ bounds, target: { destination } });
  }
  return links;
}

export async function resolveDestination(
  pdf: PDFDocumentProxy,
  destination: string | unknown[],
) {
  const explicit: unknown =
    typeof destination === "string"
      ? await pdf.getDestination(destination)
      : destination;
  if (!Array.isArray(explicit)) return undefined;
  const first: unknown = explicit[0];
  let index: number;
  if (typeof first === "number" && Number.isInteger(first)) index = first;
  else if (
    typeof first === "object" &&
    first !== null &&
    "num" in first &&
    "gen" in first &&
    typeof first.num === "number" &&
    Number.isInteger(first.num) &&
    first.num > 0 &&
    typeof first.gen === "number" &&
    Number.isInteger(first.gen) &&
    first.gen >= 0
  ) {
    index = await pdf.getPageIndex({ num: first.num, gen: first.gen });
  } else return undefined;
  if (index < 0 || index >= pdf.numPages) return undefined;
  const kind: unknown = explicit[1];
  const name =
    typeof kind === "object" && kind !== null && "name" in kind
      ? kind.name
      : undefined;
  const coordinate = (value: unknown) =>
    typeof value === "number" && Number.isFinite(value) ? value : undefined;
  const x =
    name === "XYZ" || name === "FitV" || name === "FitBV" || name === "FitR"
      ? coordinate(explicit[2])
      : undefined;
  const y =
    name === "XYZ"
      ? coordinate(explicit[3])
      : name === "FitH" || name === "FitBH"
        ? coordinate(explicit[2])
        : name === "FitR"
          ? coordinate(explicit[5])
          : undefined;
  return { page: index + 1, x, y };
}
