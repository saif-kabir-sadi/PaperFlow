# Architecture

## Phase 1

| Location                  | Responsibility                                                       |
| ------------------------- | -------------------------------------------------------------------- |
| `src/app`                 | Route definitions, navigation metadata and application configuration |
| `src/components/layout`   | Workspace shell, responsive navigation and route recovery            |
| `src/components/ui`       | Shared shadcn-style components built on Radix and Tailwind           |
| `src/features/library`    | Document library view and empty state                                |
| `src/features/appearance` | Theme controls and Zustand preference state                          |
| `src/styles/index.css`    | Semantic theme variables, typography and layout styles               |
| `src/tests` and `e2e`     | DOM test setup and browser smoke coverage                            |

The app uses React Router's browser history. The desktop sidebar can collapse to icons. On mobile the same navigation is available through a modal sheet with a focus trap and Escape dismissal. Navigation between routes moves keyboard focus into the main content.

The HTML head reads `paperflow.theme` before CSS loads. The appearance store then applies and persists user choices, listens for system changes and synchronizes across tabs through storage events. Keep the bootstrap's storage key and default aligned with the store if either changes. When storage is blocked, the preference works for the current page session.

Tailwind maps utility classes to semantic CSS tokens. The light-mode interactive indigo and secondary text are slightly darker than the initial palette for text contrast. Fonts and the library illustration are served from the build.

## Illustration

The built-in ImageGen tool created the artwork for [the library empty state](../src/assets/empty-library.webp) and [the favicon](../public/paperflow.png). The generated image was cropped and resized for both uses.

> Create a small premium productivity app empty-state illustration for PaperFlow, a PDF document library. Isolated transparent background, no text, letters, logos or watermark. A single beautifully crafted ivory paper document with a small folded top-right corner, four understated lavender-grey short lines and a small pale lavender square abstract image placeholder, resting diagonally against a second thicker muted periwinkle file folder behind it. Restrained isometric 3D, matte ceramic-paper texture, a very small subtle contact shadow and soft directional lighting. Clean modern editorial hardware-product photography meets minimal sculptural icon, restrained grey-white and periwinkle palette with a few rich indigo edge accents. Center the compact object in the frame with modest safety margins, visually readable down to 180 pixels wide, no particles, hands, additional icons, surroundings, scenery or visible background.

## Planned application layers

Keep annotation geometry in PDF page coordinates and transform it through PDF.js viewports so layout, zoom and rotation can change independently of storage. Cloud synchronization is an optional layer after the local workflow is complete.

## Phase 2 import pipeline

The library processes one file at a time. It checks the PDF header, fingerprints the original bytes with Web Crypto, and checks for duplicates before loading PDF.js. PDF.js runs with a bundled worker and same-origin CMaps, font data, WASM and color profiles. Import reads document metadata, renders a bounded first-page PNG, and releases the canvas and worker after processing. [PDF.js API](https://mozilla.github.io/pdf.js/api/draft/module-pdfjsLib.html)

The library observes document metadata in IndexedDB. An import saves its metadata, original bytes and thumbnail in a single transaction, with a second duplicate check in the write transaction. See [Database](DATABASE.md).

## Phase 3 document management

The library derives search, sorting, selection and active views from metadata. Each visible or nearby document loads its own thumbnail Blob and releases the object URL when it unmounts. Opening or downloading an original fetches its Blob on demand. The in-app reader records the last access time after loading the document.

Document actions use transactions to check the current Trash state before changing records. Documents can be restored without touching either Blob, and permanent deletion removes the metadata, original and thumbnail together.

## Phase 4 reader

React Router gives each stored document a lazy-loaded `/read/:documentId` route. Import and reading share the same local PDF.js worker configuration. Reader sessions destroy their loading task and worker on navigation or retry.

Canvas renders preserve each page's intrinsic rotation and add the user's rotation. Single and two-page layouts mount the selected page or spread. The reader anchors explicit navigation and layout changes to the active page. Continuous scrolling updates the saved page as it moves through those slots. Native fullscreen is optional based on browser support. [Fullscreen API](https://developer.mozilla.org/en-US/docs/Web/API/Fullscreen_API)

## Phase 5 rendering and scrolling

Continuous mode measures the opening page, estimates the rest of the scroll track and updates dimensions when pages are fetched. TanStack Virtual mounts the visible range and two additional pages on either side when available. The scroll geometry keeps the active document point stable when estimates change. [TanStack Virtual API](https://tanstack.com/virtual/latest/docs/api/virtualizer)

The render queue runs at most two tasks and gives visible pages priority. A page leaving the window cancels queued or running work. Completed detached canvases can be reused through a per-document cache limited to six entries or 12 million backing pixels, whichever comes first. Eviction and document exit release canvas backing stores. The reader refreshes raster resolution for display density changes and caps each backing store at six million pixels. Layout dimensions remain independent of raster resolution. [PDF.js render task API](https://mozilla.github.io/pdf.js/api/draft/module-pdfjsLib-RenderTask.html)

Zoom changes resize existing bitmaps until the user pauses for 150 ms. The reader preserves the pointer or viewport focal point and swaps in completed high-DPI renders. A shared intersection observer loads and releases library thumbnail URLs near the viewport.

See [Reader performance](READER_PERFORMANCE.md) for the comparison and reproducible benchmark.

## Phase 6 PDF text and links

PDF.js supplies selectable text runs in page coordinates. The text layer uses the same page scale, rotation and user unit as the canvas. Continuous selection retains the text layers connecting the selection endpoints. Raster work still follows the virtual render window.

The reader keeps a small cache of full PDF.js text results and builds a compact Unicode text index per page. Search traverses the document locally in batches, reuses completed page indices and supersedes outdated queries. Match offsets map back to the original text runs so the DOM can draw transient search markers without rewriting selectable text. Search matches within a page and can span its line breaks. Copy follows PDF.js text order. Extraction quality depends on the PDF's text and Unicode mappings. [PDF.js page API](https://mozilla.github.io/pdf.js/api/draft/module-pdfjsLib-PDFPageProxy.html)

The reader exposes HTTP, HTTPS and mailto links and resolves named and explicit internal destinations through PDF.js. External links open with opener isolation. PDF actions such as scripts and file launches have no handler in the reader. [PDF.js document API](https://mozilla.github.io/pdf.js/api/draft/module-pdfjsLib-PDFDocumentProxy.html)

## Phase 7 text markup

The reader captures the selected portions of PDF.js text runs and converts each browser range rectangle into an ordered quadrilateral in the page's PDF coordinate space. It projects saved quads through the current viewport and renders markups in an SVG overlay. The text surface scales as a unit to keep font metrics stable through zoom. Markup geometry stays independent of scroll, zoom, rotation and device pixel ratio. Text drawn at an arbitrary angle uses the browser's axis-aligned range bounds. [PDF.js page API](https://mozilla.github.io/pdf.js/api/draft/module-pdfjsLib-PDFPageProxy.html)

The text markup store indexes records by document ID. One record groups the geometry and excerpt for every page in a selection. Undo and redo replay persisted changes during the current reader session. They check the recorded revision so another tab's updates are preserved. [Database](DATABASE.md)
