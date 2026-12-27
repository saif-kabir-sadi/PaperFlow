import { Files } from "lucide-react";
import { useReducedMotion } from "motion/react";
import * as m from "motion/react-m";
import emptyLibrary from "@/assets/empty-library.webp";

export function LibraryPage() {
  const reduceMotion = useReducedMotion();

  return (
    <>
      <h1 className="page-title">Document library</h1>
      <section
        aria-labelledby="all-documents"
        className="workspace-panel mt-7 overflow-hidden rounded-xl border border-border bg-card shadow-panel sm:mt-9"
      >
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-border px-4 py-4 sm:px-6">
          <h2
            id="all-documents"
            className="flex items-center gap-2.5 text-sm font-semibold"
          >
            <Files
              className="size-4 text-muted-foreground"
              aria-hidden="true"
            />
            All documents
          </h2>
          <span className="text-xs font-medium text-muted-foreground">
            0 documents
          </span>
        </div>
        <div className="flex min-h-96 flex-col items-center justify-center px-5 py-12 text-center sm:min-h-[27rem]">
          <div className="library-art relative mb-5 grid h-42 w-full max-w-68 place-items-center sm:h-50">
            <m.img
              src={emptyLibrary}
              alt=""
              width={368}
              height={360}
              className="relative h-auto w-39 sm:w-46"
              initial={reduceMotion ? false : { y: 6 }}
              animate={{ y: 0 }}
              transition={{ duration: 0.22, ease: "easeOut" }}
              fetchPriority="high"
            />
          </div>
          <h3 className="text-[22px] font-semibold tracking-tight">
            No documents yet
          </h3>
          <p className="mt-2.5 max-w-xs text-sm leading-6 text-muted-foreground">
            Imported PDFs will appear here.
          </p>
        </div>
      </section>
    </>
  );
}
