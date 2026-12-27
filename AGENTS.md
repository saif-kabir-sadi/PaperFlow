# PaperFlow development instructions

Read this file, ROADMAP.md and the relevant implementation before starting a phase. Check Git status and preserve existing changes. Implement the requested phase and wait for an explicit instruction before starting another.

- Use React, strict TypeScript and feature folders. Keep cross-feature UI in `src/components` and domain logic in its owning feature or library.
- Use semantic theme tokens, Inter with Noto Sans Bengali fallback, keyboard-accessible controls and responsive layouts. Honor reduced motion and expose actions when they work.
- Keep the workspace local-first. Preserve original PDFs and existing data across storage migrations when storage is introduced. Store annotation geometry in PDF page coordinates when annotations are introduced.
- Run lint, formatting checks, type checks, relevant automated tests, the production build and browser verification before reporting completion. Update the README, roadmap and changelog as needed.
- Use conventional commits and exact commands for the current branch. Leave commits and pushes for the user unless explicitly authorized. Exclude credentials and user PDFs.
- Use English for source, comments, documentation and commits. Communicate project progress in Bengali.
