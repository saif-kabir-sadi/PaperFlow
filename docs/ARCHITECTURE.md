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

Store PDF files as original blobs in IndexedDB, separate from metadata and thumbnails. Introduce versioned Dexie migrations alongside the storage feature. Keep the PDF rendering worker and canvas lifecycle inside the reader features. Keep annotation geometry in PDF page coordinates and transform it through PDF.js viewports so layout, zoom and rotation can change independently of storage. Cloud synchronization is an optional layer after the local workflow is complete.

Storage quotas, PDF canvas memory and browser differences in text selection require testing as those features are introduced. Current application data consists of the browser-local appearance preference.
