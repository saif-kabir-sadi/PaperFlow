# Changelog

## Unreleased

- Added persistent highlights, underlines, strikeouts and squiggly underlines with preset or custom colors and adjustable opacity.
- Added multi-line and multi-page PDF-coordinate markup, editing, deletion and reader-session undo and redo.
- Added a version 2 database store for grouped markups, leaving existing PDF blobs intact.

- Added the PDF.js text layer, multi-line and multi-page selection, and a floating copy toolbar.
- Added document-wide search, transient match markers, case and whole-word controls, keyboard navigation and an image-only PDF message.
- Added safe external links and internal PDF destinations, with tests for Bengali Unicode extraction and search.

- Virtualized continuous page rendering, prioritized visible PDF work and bounded the cache of reusable canvases.
- Added trackpad and touchscreen zoom gestures, immediate bitmap previews, and full-resolution redraws that preserve the focal point.
- Reduced document opening work by measuring pages on demand and released library thumbnail URLs outside the viewport.
- Added 520-page, cache, gesture and render profiling coverage.

- Added an in-app PDF reader with continuous, single and two-page modes, page jumping, zoom, fit controls, rotation and fullscreen.
- Added per-document reading position, browser history support, loading skeletons and render retry.
- Added password prompts for protected PDFs during import and reading, preserving only the encrypted original.

- Added searchable grid and list views with previews, document size and page count, sorting, Favorites and Recent.
- Added display-name editing, context menus, original downloads, multi-selection and bulk actions.
- Added Trash, restore and confirmed permanent deletion of documents and their stored previews.
- Added multi-file PDF selection and drag-and-drop with progress and per-file results.
- Added local PDF validation, byte-identical deduplication, metadata extraction and first-page previews stored in IndexedDB.
- Added storage usage, a persistent storage request and recovery from quota failures.
- Added database transaction and browser import tests.

## 0.1.0

- Set up React, Vite, strict TypeScript, Tailwind CSS and shadcn-compatible UI primitives.
- Added the responsive workspace, document library empty state, and a shared light, dark and system theme preference.
- Added route recovery, keyboard navigation, reduced-motion handling and self-hosted Inter and Noto Sans Bengali fonts.
- Configured ESLint, Prettier, Vitest, React Testing Library and Playwright.
