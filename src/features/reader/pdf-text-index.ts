import type { PDFDocumentProxy, PDFPageProxy } from "pdfjs-dist";

type TextContent = Awaited<ReturnType<PDFPageProxy["getTextContent"]>>;
type Run = {
  item: number;
  start: number;
  end: number;
  originalOffsets?: number[];
};
export type PageIndex = { text: string; runs: Run[] };
export type Match = { id: string; page: number; start: number; end: number };
export type Query = {
  term: string;
  caseSensitive: boolean;
  wholeWord: boolean;
};

const graphemes = new Intl.Segmenter(undefined, { granularity: "grapheme" });

export function indexPage(
  items: { str: string; hasEOL: boolean }[],
): PageIndex {
  let text = "";
  const runs: Run[] = [];
  for (const [item, run] of items.entries()) {
    const normalized = run.str.normalize("NFC");
    if (normalized) {
      let originalOffsets: number[] | undefined;
      if (normalized !== run.str) {
        originalOffsets = [0];
        for (const { segment, index } of graphemes.segment(run.str)) {
          const normalizedSegment = segment.normalize("NFC");
          for (
            let offset = 1;
            offset <= normalizedSegment.length;
            offset += 1
          ) {
            originalOffsets.push(
              index +
                Math.round(
                  (segment.length * offset) / normalizedSegment.length,
                ),
            );
          }
        }
      }
      runs.push({
        item,
        start: text.length,
        end: text.length + normalized.length,
        originalOffsets,
      });
      text += normalized;
    }
    if (run.hasEOL && text && !/\s$/u.test(text)) text += " ";
  }
  return { text, runs };
}

export function queryPattern({ term, caseSensitive, wholeWord }: Query) {
  const literal = term
    .normalize("NFC")
    .trim()
    .split(/\s+/u)
    .map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
    .join("\\s+");
  if (!literal) return undefined;
  const word = "[\\p{L}\\p{M}\\p{N}\\p{Pc}\\u200c\\u200d]";
  return new RegExp(
    wholeWord ? `(?<!${word})${literal}(?!${word})` : literal,
    caseSensitive ? "gu" : "giu",
  );
}

export function findPageMatches(
  index: PageIndex,
  page: number,
  pattern: RegExp,
): Match[] {
  return Array.from(index.text.matchAll(pattern), (entry) => ({
    id: `${page}:${entry.index}`,
    page,
    start: entry.index,
    end: entry.index + entry[0].length,
  }));
}

export function matchPieces(index: PageIndex, match: Match) {
  const { runs } = index;
  let lo = 0;
  let hi = runs.length;
  while (lo < hi) {
    const middle = Math.floor((lo + hi) / 2);
    if (runs[middle]!.end <= match.start) lo = middle + 1;
    else hi = middle;
  }
  const pieces: { item: number; start: number; end: number }[] = [];
  for (let i = lo; i < runs.length; i += 1) {
    const run = runs[i]!;
    if (run.start >= match.end) break;
    const start = Math.max(match.start, run.start) - run.start;
    const end = Math.min(match.end, run.end) - run.start;
    pieces.push({
      item: run.item,
      start: run.originalOffsets?.[start] ?? start,
      end: run.originalOffsets?.[end] ?? end,
    });
  }
  return pieces;
}

export class PdfTextIndex {
  private content = new Map<number, Promise<TextContent>>();
  private indices = new Map<number, PageIndex>();

  constructor(readonly pdf: PDFDocumentProxy) {}

  getContent(number: number) {
    const cached = this.content.get(number);
    if (cached) {
      this.content.delete(number);
      this.content.set(number, cached);
      return cached;
    }
    const request = this.pdf
      .getPage(number)
      .then((page) => page.getTextContent());
    this.content.set(number, request);
    void request.catch(() => {
      if (this.content.get(number) === request) this.content.delete(number);
    });
    if (this.content.size > 12) {
      const oldest = this.content.keys().next();
      if (!oldest.done) this.content.delete(oldest.value);
    }
    return request;
  }

  getPageIndex(number: number, content: TextContent) {
    let index = this.indices.get(number);
    if (!index) {
      index = indexPage(content.items.filter((item) => "str" in item));
      this.indices.set(number, index);
    }
    return index;
  }

  async search(query: Query, signal: AbortSignal) {
    const pattern = queryPattern(query);
    const matches: Match[] = [];
    let hasText = false;
    let failures = 0;
    if (!pattern) return { matches, hasText, failures };
    for (
      let page = 1;
      page <= this.pdf.numPages && !signal.aborted;
      page += 2
    ) {
      const numbers = page < this.pdf.numPages ? [page, page + 1] : [page];
      const batch = await Promise.allSettled(
        numbers.map(
          async (number) =>
            this.indices.get(number) ??
            this.getPageIndex(number, await this.getContent(number)),
        ),
      );
      if (signal.aborted) break;
      for (const [offset, result] of batch.entries()) {
        if (result.status === "rejected") {
          failures += 1;
          continue;
        }
        hasText ||= Boolean(result.value.text.trim());
        for (const match of findPageMatches(
          result.value,
          numbers[offset]!,
          pattern,
        ))
          matches.push(match);
      }
      // Give input and paint a turn even when every page is cached.
      if (page % 24 === 23)
        await new Promise<void>((resolve) => setTimeout(resolve, 0));
    }
    return { matches, hasText, failures };
  }
}
