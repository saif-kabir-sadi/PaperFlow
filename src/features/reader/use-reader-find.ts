import {
  useEffect,
  useEffectEvent,
  useMemo,
  useRef,
  useState,
  type RefObject,
} from "react";
import type {
  Match,
  PdfTextIndex,
  Query,
} from "@/features/reader/pdf-text-index";

type SearchResult = Awaited<ReturnType<PdfTextIndex["search"]>>;

export function useReaderFind(
  index: PdfTextIndex,
  currentPage: RefObject<number>,
  goTo: (page: number) => void,
) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState<Query>({
    term: "",
    caseSensitive: false,
    wholeWord: false,
  });
  const [result, setResult] = useState<{
    key: string;
    data: SearchResult;
    current: number;
  }>();
  const field = useRef<HTMLInputElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const key = JSON.stringify(query);
  const term = query.term.trim();
  const active = open && term && result?.key === key ? result : undefined;
  const selected = active?.data.matches[active.current];
  const jump = useEffectEvent(goTo);

  useEffect(() => {
    if (!open || !term) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      void index.search(query, controller.signal).then((data) => {
        if (controller.signal.aborted) return;
        const near = data.matches.findIndex(
          (match) => match.page >= currentPage.current,
        );
        const current = Math.max(0, near);
        setResult({ key, data, current });
        const match = data.matches[current];
        if (match && match.page !== currentPage.current) jump(match.page);
      });
    }, 120);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [currentPage, index, key, open, query, term]);

  function reveal() {
    if (!open) {
      setResult(undefined);
      setOpen(true);
    } else {
      field.current?.focus();
      field.current?.select();
    }
  }

  function close() {
    setOpen(false);
    trigger.current?.focus();
  }

  function step(direction: number) {
    const count = active?.data.matches.length ?? 0;
    if (!active || !count) return;
    const current = (active.current + direction + count) % count;
    const match = active.data.matches[current];
    if (!match) return;
    setResult({ ...active, current });
    if (match.page !== currentPage.current) goTo(match.page);
  }

  const onKey = useEffectEvent((event: KeyboardEvent) => {
    if (event.isComposing) return;
    if (
      (event.ctrlKey || event.metaKey) &&
      !event.altKey &&
      event.key.toLowerCase() === "f"
    ) {
      event.preventDefault();
      reveal();
    } else if (open && event.key === "Escape") {
      event.preventDefault();
      close();
    } else if (open && event.key === "F3") {
      event.preventDefault();
      step(event.shiftKey ? -1 : 1);
    }
  });

  useEffect(() => {
    const listener = (event: KeyboardEvent) => onKey(event);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);

  const matches = useMemo(() => {
    const pages = new Map<number, Match[]>();
    for (const match of active?.data.matches ?? []) {
      const existing = pages.get(match.page);
      if (existing) existing.push(match);
      else pages.set(match.page, [match]);
    }
    return pages;
  }, [active?.data]);

  return {
    open,
    query,
    setQuery,
    active,
    selected,
    matches,
    field,
    trigger,
    reveal,
    close,
    step,
  };
}
