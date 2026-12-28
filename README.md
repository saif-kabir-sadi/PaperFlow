# PaperFlow

PaperFlow is a local-first PDF workspace under development. Phase 3 adds document browsing and management on top of local PDF import.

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

Original PDFs are stored byte-for-byte in IndexedDB alongside separate metadata and first-page thumbnails. Import runs locally and requires HTTPS or localhost for browser fingerprinting. Unlock password-protected files before importing them. Each import reads one complete PDF into memory and checks its structure and first page.

The storage panel shows total original PDF bytes and the browser's estimate when available. You can request persistent storage from that panel. The browser decides whether to grant it. The library is specific to this browser profile and origin, and clearing site data removes it.

## Manage your library

Switch between grid and list views to see first-page previews, page counts and file sizes. Search by display name, original filename, PDF title or author. Sort by name, file size, page count or recency.

Use a document's actions menu or right-click it to rename it, favorite it, download the original or move it to Trash. Opening a document uses the browser's PDF viewer in a new tab and adds it to Recent. Use the checkboxes for bulk favorites, trash, restore and permanent deletion. Trash keeps original files until you confirm permanent deletion. Downloads use the original filename and source bytes.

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
