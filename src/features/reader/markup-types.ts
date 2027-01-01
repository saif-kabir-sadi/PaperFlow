export const markupKinds = [
  "highlight",
  "underline",
  "strikeout",
  "squiggly",
] as const;
export type MarkupKind = (typeof markupKinds)[number];

export const markupLabels: Record<MarkupKind, string> = {
  highlight: "Highlight",
  underline: "Underline",
  strikeout: "Strikeout",
  squiggly: "Squiggly underline",
};

export const markupColors = [
  { name: "Yellow", value: "#facc15" },
  { name: "Green", value: "#22c55e" },
  { name: "Blue", value: "#3b82f6" },
  { name: "Pink", value: "#ec4899" },
  { name: "Orange", value: "#f97316" },
  { name: "Purple", value: "#a855f7" },
] as const;

export type MarkupStyle = { color: string; opacity: number };
export type PdfPoint = [number, number];
/** Top-left, top-right, bottom-right, bottom-left in text reading orientation. */
export type PdfQuad = [PdfPoint, PdfPoint, PdfPoint, PdfPoint];
export type MarkupPage = { page: number; quads: PdfQuad[] };

export type TextMarkup = MarkupStyle & {
  id: string;
  documentId: string;
  kind: MarkupKind;
  selectedText: string;
  pages: MarkupPage[];
  createdAt: number;
  updatedAt: number;
  revision: string;
};
