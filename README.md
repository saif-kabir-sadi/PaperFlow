# PaperFlow

PaperFlow is a local-first PDF workspace under development. Phase 7 adds persistent PDF text markup.

## Start locally

Use Node.js 24.15 or later in the 24 LTS line and npm.

```sh
npm ci
npm run dev
```

Open the URL printed by Vite. The library is at `/` and appearance settings are at `/appearance`. To change the name shown in the sidebar and page titles, copy `.env.example` to `.env.local`, edit `VITE_APP_NAME` and restart Vite. Build-time `VITE_` variables are public.

Select Light, Dark or System from the top bar or Appearance. Your choice is saved in this browser and synced across open tabs. System follows changes to the device color scheme.

## Import PDFs

Choose **Add PDFs** or drop files onto the **All documents** panel. You can import several files at once. PaperFlow reports each result, skips identical files even when they have different names, and keeps the successful imports if another file fails. Reload the page to see saved filenames.

Original PDFs are stored byte-for-byte in IndexedDB alongside separate metadata and first-page thumbnails. Import runs locally and requires HTTPS or localhost for browser fingerprinting. Each import reads one complete PDF into memory and checks its structure and first page. Password-protected PDFs prompt for a password during import and each time they are opened. PaperFlow keeps the encrypted original without a decrypted thumbnail or password.

The storage panel shows total original PDF bytes and the browser's estimate when available. You can request persistent storage from that panel. The browser decides whether to grant it. The library is specific to this browser profile and origin, and clearing site data removes it.

## Manage your library

Switch between grid and list views to see first-page previews, page counts and file sizes. Search by display name, original filename, PDF title or author. Sort by name, file size, page count or recency.

Use a document's actions menu or right-click it to rename it, favorite it, download the original or move it to Trash. Opening a PDF adds it to Recent. Use the checkboxes for bulk favorites, trash, restore and permanent deletion. Trash keeps original files until you confirm permanent deletion. Downloads use the original filename and source bytes.

## Read PDFs

Select a document name to open the reader. Choose continuous scrolling, single-page or two-page mode. Enter a page number or zoom percentage and press Enter. You can also fit the page to the available width or height, rotate the view, and use fullscreen when the browser supports it.

PaperFlow saves the current page for each document and restores it when you reopen the reader or reload the page. Browser Back and Forward move between the library and reader. Arrow Left and Arrow Right move between pages or spreads when the PDF area has keyboard focus. A failed page render can be retried in place.

Pinch with two fingers on a touchscreen or use trackpad pinch to zoom around the gesture. You can also hold Ctrl or Cmd while scrolling over the PDF. Ordinary scrolling pans the document. The reader previews the zoom immediately and sharpens the pages after the gesture settles.

## Select and find PDF text

Select text across lines or pages in continuous or two-page mode. Choose **Copy text** in the selection toolbar or use the browser's copy shortcut.

Open **Find in PDF** using the toolbar or Ctrl/Cmd+F. Use Enter or Shift+Enter to move between matches, and Escape to close search. **Match case** and **Whole words** refine the results. Search supports Bengali and English when the PDF supplies usable Unicode text. Search reports when a document has no selectable text, as is common with image-only scans. OCR is a separate roadmap phase.

PDF links can lead to another location in the document or open permitted external URLs. Search results and selections are local to the current reader session.

## Mark up PDF text

Select text and choose **Highlight**, **Underline**, **Strikeout** or **Squiggly underline**. Press **H** to highlight, **U** to underline, or **Shift+U** for a squiggly underline. A selection across several pages is saved as one markup.

Open **Text markups** to choose a preset or custom color and opacity for new markups. Select a saved entry to edit its type, color and opacity or delete it. Use the reader's Undo and Redo controls, or Ctrl/Cmd+Z and Ctrl/Cmd+Shift+Z, during the current reader session.

Markups and their selected excerpts are saved in this browser and restored when a PDF is reopened. The original file retains its source bytes. Markup excerpts, including excerpts from password-protected PDFs opened in the reader, are stored as plain text in this browser's IndexedDB.

## Verification

```sh
npm run lint
npm run format:check
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

Playwright serves the built application and checks desktop and mobile layouts. Set `PLAYWRIGHT_CHANNEL` to a supported installed channel such as `msedge` or `chrome` to use it in place of the bundled Chromium.

For static hosting, serve `dist/` and configure HTML fallback to `index.html` for client-side routes, including direct visits to `/appearance`.

See [Architecture](docs/ARCHITECTURE.md), [Database](docs/DATABASE.md), the [Roadmap](ROADMAP.md) and the [Changelog](CHANGELOG.md).

Run `npm run profile:reader` after building to profile a generated 520-page PDF. See the [reader performance report](docs/READER_PERFORMANCE.md) for the measurement method and results.
