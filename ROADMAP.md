# Roadmap

Phase 5 is complete. Phase 6 is the next scheduled milestone.

The repository began with a README. The planning checklist records the documentation established here and the detailed domain design still to be tracked.

## Phase 0 — Planning & Architecture

- [x] Inspect the repository.
- [x] Define application architecture.
- [ ] Define data models.
- [ ] Define PDF rendering strategy.
- [ ] Define annotation coordinate strategy.
- [x] Define local storage strategy.
- [ ] Define future cloud synchronization strategy.
- [x] Create ROADMAP.md with checkboxes.
- [x] Create AGENTS.md with development rules.
- [x] Create README.md.
- [x] Create architecture documentation.
- [x] Document risks and technical limitations.

## Phase 1 — Project Setup & Design System

- [x] Initialize React, Vite and TypeScript.
- [x] Configure Tailwind CSS.
- [x] Configure shadcn/ui.
- [x] Configure routing.
- [x] Configure ESLint and Prettier.
- [x] Configure testing.
- [x] Create application shell.
- [x] Implement responsive sidebar.
- [x] Implement top navigation.
- [x] Implement light, dark and system themes.
- [x] Create reusable UI components.
- [x] Create a polished library empty state.
- [x] Create responsive mobile navigation.
- [x] Configure global typography and design tokens.

Acceptance

- [x] Application starts without errors.
- [x] Theme persists after reload.
- [x] Layout works on desktop and mobile.
- [x] Production build passes.

## Phase 2 — PDF Upload & Persistent Storage

- [x] Configure IndexedDB using Dexie.
- [x] Implement PDF file upload.
- [x] Implement drag-and-drop upload.
- [x] Support multiple PDF uploads.
- [x] Validate PDF files.
- [x] Handle invalid and corrupted PDFs.
- [x] Extract document metadata.
- [x] Detect duplicate documents using file fingerprints.
- [x] Store original PDF files as Blobs.
- [x] Generate first-page thumbnails.
- [x] Display upload progress.
- [x] Implement storage usage information.
- [x] Handle storage quota errors.
- [x] Request persistent browser storage when supported.
- [x] Preserve documents after browser refresh.

Acceptance

- [x] Uploaded PDFs remain available after reload.
- [x] Multiple files can be uploaded.
- [x] Duplicate files are handled gracefully.
- [x] Original files remain unchanged.

## Phase 3 — Document Library

- [x] Implement document grid view.
- [x] Implement document list view.
- [x] Implement document cards.
- [x] Display PDF thumbnails.
- [x] Display page count and file size.
- [x] Rename documents.
- [x] Favorite and unfavorite documents.
- [x] Implement recent documents.
- [x] Implement document search.
- [x] Implement sorting and filtering.
- [x] Implement multi-select.
- [x] Implement bulk actions.
- [x] Implement context menus.
- [x] Implement trash and restore.
- [x] Implement permanent deletion with confirmation.
- [x] Implement download original PDF.

## Phase 4 — Core PDF Reader

- [x] Integrate PDF.js.
- [x] Configure PDF.js web worker.
- [x] Render PDF pages.
- [x] Implement continuous vertical scrolling.
- [x] Implement single-page mode.
- [x] Implement two-page mode.
- [x] Implement page navigation.
- [x] Implement jump to page.
- [x] Implement page number input.
- [x] Implement zoom in and out.
- [x] Implement custom zoom percentage.
- [x] Implement fit to width.
- [x] Implement fit to page.
- [x] Implement page rotation.
- [x] Implement fullscreen.
- [x] Implement browser history navigation.
- [x] Handle password-protected PDFs.
- [x] Implement loading skeletons.
- [x] Implement rendering error recovery.
- [x] Automatically save last reading position.
- [x] Restore reading position when reopening.

## Phase 5 — Performance & Smooth Rendering

- [x] Virtualize PDF pages.
- [x] Render visible pages and nearby pages.
- [x] Lazy-load thumbnails.
- [x] Implement intelligent page caching.
- [x] Cancel unnecessary render tasks.
- [x] Release unused canvas memory.
- [x] Prevent unnecessary React re-renders.
- [x] Optimize high-DPI displays.
- [x] Implement smooth zoom preview.
- [x] Re-render at final zoom resolution.
- [x] Maintain scroll position during zoom.
- [x] Optimize large PDF handling.
- [x] Support trackpad and touch gestures.
- [x] Test with large documents and 500+ page PDFs.
- [x] Profile memory usage and rendering performance.

## Phase 6 — Text Selection & Search

- [ ] Implement accurate PDF.js text layer.
- [ ] Support text selection across multiple lines.
- [ ] Support selection across pages.
- [ ] Implement copy selected text.
- [ ] Implement floating selection toolbar.
- [ ] Implement in-document search.
- [ ] Highlight search results.
- [ ] Implement next and previous match.
- [ ] Display search result count.
- [ ] Implement case-sensitive search.
- [ ] Implement whole-word search.
- [ ] Implement Ctrl/Cmd + F.
- [ ] Implement external and internal PDF links safely.
- [ ] Support Bengali and English text where the PDF contains usable text mappings.
- [ ] Detect scanned PDFs without selectable text.

## Phase 7 — Text Highlighting

- [ ] Implement text highlighting.
- [ ] Support multiple highlight colors.
- [ ] Yellow, green, blue, pink, orange and purple.
- [ ] Implement custom highlight colors.
- [ ] Implement highlight opacity.
- [ ] Implement underline.
- [ ] Implement strikeout.
- [ ] Implement squiggly underline.
- [ ] Implement multiline highlighting.
- [ ] Implement multipage highlighting.
- [ ] Edit existing highlights.
- [ ] Delete highlights.
- [ ] Change highlight colors.
- [ ] Highlight selected text using keyboard shortcuts.
- [ ] Automatically save highlights.
- [ ] Restore highlights when reopening.
- [ ] Store selected text with each highlight.
- [ ] Implement undo and redo.

## Phase 8 — Notes & Comments

- [ ] Add sticky notes anywhere on a PDF page.
- [ ] Attach notes to highlights.
- [ ] Add comments to annotations.
- [ ] Edit notes.
- [ ] Delete notes.
- [ ] Move sticky notes.
- [ ] Support basic Markdown formatting.
- [ ] Automatically save note changes.
- [ ] Implement annotation sidebar.
- [ ] Display all highlights and notes.
- [ ] Group annotations by page.
- [ ] Filter annotations by color and type.
- [ ] Search annotations.
- [ ] Click an annotation to navigate to its location.
- [ ] Display creation and modification timestamps.
- [ ] Implement copy annotation text.

## Phase 9 — Drawing & Advanced Annotation

- [ ] Freehand drawing.
- [ ] Pen tool.
- [ ] Marker tool.
- [ ] Highlighter pen.
- [ ] Eraser tool.
- [ ] Straight line.
- [ ] Arrow.
- [ ] Rectangle.
- [ ] Circle and ellipse.
- [ ] Text box.
- [ ] Color picker.
- [ ] Stroke width.
- [ ] Opacity controls.
- [ ] Select annotations.
- [ ] Move annotations.
- [ ] Resize annotations.
- [ ] Duplicate annotations.
- [ ] Delete annotations.
- [ ] Lock annotations.
- [ ] Undo and redo.
- [ ] Touch and stylus support.
- [ ] Pressure-sensitive drawing where supported.

## Phase 10 — Bookmarks & Reading Experience

- [ ] Page bookmarks.
- [ ] Custom bookmark names.
- [ ] Bookmark management.
- [ ] Page thumbnails sidebar.
- [ ] PDF outline and table of contents.
- [ ] Reading progress indicator.
- [ ] Continue reading section.
- [ ] Reading history.
- [ ] Focus mode.
- [ ] Presentation mode.
- [ ] Fullscreen reading.
- [ ] Sepia reading mode.
- [ ] Dark page mode.
- [ ] Custom reading background.
- [ ] Adjustable page spacing.
- [ ] Horizontal scrolling.
- [ ] Auto scrolling with adjustable speed.
- [ ] Reading time tracking.
- [ ] Open multiple documents in tabs.
- [ ] Restore previous reading session.

## Phase 11 — Collections & Organization

- [ ] Create collections.
- [ ] Nested folders.
- [ ] Drag documents between folders.
- [ ] Custom document tags.
- [ ] Tag colors.
- [ ] Smart collections.
- [ ] Advanced filtering.
- [ ] Global document search.
- [ ] Full-text search across documents.
- [ ] Search across highlights and notes.
- [ ] Background text indexing.
- [ ] Document details panel.
- [ ] Custom document metadata.
- [ ] Bulk organization actions.

## Phase 12 — Export & Backup

- [ ] Download original PDF.
- [ ] Export PDF with flattened annotations.
- [ ] Export editable PDF annotations where supported.
- [ ] Export highlights as Markdown.
- [ ] Export notes as TXT.
- [ ] Export annotations as JSON.
- [ ] Export annotation summaries as PDF.
- [ ] Copy all highlights.
- [ ] Print document.
- [ ] Print annotated document.
- [ ] Export selected pages.
- [ ] Backup entire local library.
- [ ] Restore library from backup.
- [ ] Import annotation JSON.
- [ ] Validate imported backup files.

## Phase 13 — PDF Editing Tools

- [ ] Merge PDFs.
- [ ] Split PDF.
- [ ] Extract pages.
- [ ] Delete pages.
- [ ] Reorder pages using drag and drop.
- [ ] Rotate individual pages.
- [ ] Insert blank pages.
- [ ] Add page numbers.
- [ ] Add text watermark.
- [ ] Add image watermark.
- [ ] Convert PDF pages to images.
- [ ] Convert images to PDF.
- [ ] Fill supported PDF forms.
- [ ] Add handwritten visual signatures.
- [ ] Explore PDF compression where reliable.

## Phase 14 — Settings & Productivity

- [ ] General settings.
- [ ] Appearance settings.
- [ ] Reader preferences.
- [ ] Default zoom.
- [ ] Default reading mode.
- [ ] Default highlight color.
- [ ] Default drawing preferences.
- [ ] Keyboard shortcut customization.
- [ ] Command palette using Ctrl/Cmd + K.
- [ ] Storage management.
- [ ] Import and export settings.
- [ ] Reset settings.
- [ ] English and Bengali interface support.
- [ ] Accessibility settings.
- [ ] Reduced motion support.
- [ ] Keyboard-only navigation.

## Phase 15 — Offline Support & PWA

- [ ] Configure Progressive Web App.
- [ ] Installable application.
- [ ] Offline application shell.
- [ ] Offline PDF reading.
- [ ] Offline annotations.
- [ ] Service worker configuration.
- [ ] Application update notifications.
- [ ] Safe cache versioning.
- [ ] Offline status indicator.
- [ ] Mobile and tablet optimization.
- [ ] Touch-friendly toolbar.
- [ ] Responsive reader panels.
- [ ] File opening integration where supported.

## Phase 16 — Authentication & Cloud Sync

- [ ] Integrate Supabase.
- [ ] Email authentication.
- [ ] Google authentication where configured.
- [ ] User profile.
- [ ] Private PDF storage.
- [ ] Cloud document synchronization.
- [ ] Annotation synchronization.
- [ ] Bookmark synchronization.
- [ ] Reading progress synchronization.
- [ ] Multi-device support.
- [ ] Offline synchronization queue.
- [ ] Conflict resolution.
- [ ] Retry failed synchronization.
- [ ] Cloud storage usage.
- [ ] Optional local-only mode.
- [ ] Migrate local documents with user consent.
- [ ] Implement and test Row Level Security.
- [ ] Keep storage buckets private.

## Phase 17 — OCR & Advanced Reading

- [ ] Integrate OCR for scanned PDFs.
- [ ] Evaluate Tesseract.js for local OCR.
- [ ] Support English and Bengali OCR.
- [ ] Run OCR in background workers.
- [ ] Show OCR progress.
- [ ] Allow OCR cancellation.
- [ ] Cache extracted text.
- [ ] Enable searchable scanned pages.
- [ ] Enable highlighting using OCR bounding boxes.
- [ ] Implement text-to-speech.
- [ ] Voice selection.
- [ ] Reading speed control.
- [ ] Read selected text aloud.
- [ ] Dictionary integration where available.
- [ ] Translation integration with user consent.

## Phase 18 — Optional AI Study Assistant

- [ ] Chat with PDF.
- [ ] Summarize document.
- [ ] Summarize selected text.
- [ ] Explain difficult paragraphs.
- [ ] Generate study notes.
- [ ] Generate flashcards.
- [ ] Generate quizzes.
- [ ] Ask questions about selected pages.
- [ ] Include clickable page citations.
- [ ] Save generated study materials.
- [ ] Support Bengali and English responses.
- [ ] Implement AI usage settings.
- [ ] Keep API keys on the server.
- [ ] Require consent before sending document content to external AI providers.

## Phase 19 — Testing & Production Readiness

- [ ] Comprehensive unit tests.
- [ ] Integration tests.
- [ ] End-to-end tests.
- [ ] Cross-browser testing.
- [ ] Mobile testing.
- [ ] Accessibility audit.
- [ ] Performance audit.
- [ ] Memory leak testing.
- [ ] Large PDF stress testing.
- [ ] Corrupted PDF testing.
- [ ] Password-protected PDF testing.
- [ ] Annotation alignment testing.
- [ ] Database migration testing.
- [ ] Backup and restore testing.
- [ ] Security review.
- [ ] Dependency audit.
- [ ] Error boundaries.
- [ ] Production error handling.
- [ ] Optimize bundle size.
- [ ] Configure GitHub Actions.
- [ ] Finalize documentation.
- [ ] Prepare deployment configuration.
- [ ] Prepare first stable release.
