# Reader performance

The Phase 4 and Phase 5 production builds were measured in headless Microsoft Edge 159.0.4402.78 on the same Windows development machine. The viewport was 1280 × 850 at device pixel ratio 2. Each run generated the same 520-page vector PDF, opened it from the library, visited pages 2–25, 260 and 520, then scrolled for 75 animation frames. The first-page timer runs from the library click to the first completed canvas, after the file is imported.

| Metric                                                              |   Phase 4 |   Phase 5 |
| ------------------------------------------------------------------- | --------: | --------: |
| First rendered page                                                 |    433 ms |    414 ms |
| Median jump to a rendered page                                      |     50 ms |     43 ms |
| 95th-percentile frame interval during the scroll sample             |   16.9 ms |   17.1 ms |
| Mounted page slots after the visits                                 |       520 |         4 |
| Displayed canvas backing estimate after the visits                  | 171.3 MiB |  22.1 MiB |
| Main-thread JavaScript heap after the visits and forced GC          |   8.1 MiB |   6.7 MiB |
| Mounted page slots and displayed backing estimate after reader exit | 0 / 0 MiB | 0 / 0 MiB |

The clear difference in this run was retained page surfaces. The frame interval was essentially unchanged. Initial displayed backing was 11.1 MiB before and 22.1 MiB after because the virtual reader prepares adjacent pages. Canvas backing is estimated from displayed RGBA pixel dimensions. The estimate excludes the detached cache, whose maximum is 12 million pixels (approximately 45.8 MiB RGBA), transient render buffers, PDF worker memory and GPU allocations. The JavaScript heap measurement covers the browser page isolate. Timings are samples on one machine.

## Reproduce

```sh
npm run build
npx playwright install chromium
npm run profile:reader
```

Set `PLAYWRIGHT_CHANNEL=msedge` in the environment to use installed Edge. The profiler starts a local production preview on port 4178 and prints a JSON report. The Playwright suite also exercises a mixed-size 520-page PDF on desktop and mobile layouts, verifies cache reuse and release, and checks wheel and touchscreen focal zoom.

The reader measures pages on demand. It reads each original Blob into memory when opening the document. Image decoding and the maximum practical PDF size depend on the browser and the document.

A separate smoke test used a 33.4 MiB, 12-page synthetic PDF containing high-resolution JPEGs and mixed portrait and landscape pages. The reader rendered the first page and restored the final landscape page after reload in both desktop and mobile Edge layouts. The largest visible backing canvases sampled after reload were 1,448,380 pixels in desktop and 706,888 pixels in mobile. A Poppler image of the first page was used to check the browser render visually.
