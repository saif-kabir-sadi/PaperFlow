import { expect, it } from "vitest";
import { safePdfUrl } from "@/features/reader/pdf-links";
import {
  findPageMatches,
  indexPage,
  matchPieces,
  queryPattern,
} from "@/features/reader/pdf-text-index";

const run = (str: string, hasEOL = false) => ({ str, hasEOL });
const matches = (
  text: string,
  term: string,
  wholeWord = false,
  caseSensitive = false,
) =>
  findPageMatches(
    indexPage([run(text)]),
    1,
    queryPattern({ term, wholeWord, caseSensitive })!,
  );

it("finds a literal across PDF runs and line breaks", () => {
  const index = indexPage([
    run("See C++", true),
    run("notes and C++"),
    run(" tips"),
  ]);
  const found = findPageMatches(
    index,
    2,
    queryPattern({
      term: "C++ notes",
      wholeWord: false,
      caseSensitive: false,
    })!,
  );
  expect(found).toHaveLength(1);
  expect(found[0]?.id).toBe("2:4");
  expect(matchPieces(index, found[0]!)).toEqual([
    { item: 0, start: 4, end: 7 },
    { item: 1, start: 0, end: 5 },
  ]);
});

it("respects case and whole-word boundaries in English and Bengali", () => {
  expect(
    matches("Needle needle needles needle_2", "needle", true),
  ).toHaveLength(2);
  expect(
    matches("Needle needle needles needle_2", "needle", true, true),
  ).toHaveLength(1);
  expect(matches("বাংলা বাংলাভাষা বাংলা", "বাংলা", true)).toHaveLength(2);
  expect(matches("বাংলা বাংলাভাষা বাংলা", "বাংলা")).toHaveLength(3);
});

it("maps normalized characters to original DOM offsets", () => {
  const index = indexPage([run("Cafe\u0301")]);
  const found = findPageMatches(
    index,
    1,
    queryPattern({ term: "é", wholeWord: false, caseSensitive: false })!,
  );
  expect(matchPieces(index, found[0]!)).toEqual([
    { item: 0, start: 3, end: 5 },
  ]);
});

it("accepts only permitted external PDF link schemes and discards credentials", () => {
  expect(safePdfUrl("https://example.test/a")).toBe("https://example.test/a");
  expect(safePdfUrl("mailto:reader@example.test")).toBe(
    "mailto:reader@example.test",
  );
  for (const value of [
    "javascript:alert(1)",
    "file:///C:/tmp/report.pdf",
    "data:text/html,test",
    "//example.test",
    "https://name:password@example.test/",
  ]) {
    expect(safePdfUrl(value)).toBeUndefined();
  }
});
