# PaperFlow

PaperFlow is a local-first PDF workspace under development. Phase 1 provides the application shell, document library empty state and appearance controls.

## Start locally

Use Node.js 24.15 or later in the 24 LTS line and npm.

```sh
npm ci
npm run dev
```

Open the URL printed by Vite. The library is at `/` and appearance settings are at `/appearance`. To change the name shown in the sidebar and page titles, copy `.env.example` to `.env.local`, edit `VITE_APP_NAME` and restart Vite. Build-time `VITE_` variables are public.

Select Light, Dark or System from the top bar or Appearance. Your choice is saved in this browser and synced across open tabs. System follows changes to the device color scheme.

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

See [Architecture](docs/ARCHITECTURE.md), the [Roadmap](ROADMAP.md) and the [Changelog](CHANGELOG.md).
