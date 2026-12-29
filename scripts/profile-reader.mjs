/* global fetch, document, requestAnimationFrame */
import { spawn } from "node:child_process";
import { Buffer } from "node:buffer";
import process from "node:process";
import console from "node:console";
import { URL } from "node:url";
import { performance } from "node:perf_hooks";
import { setTimeout } from "node:timers/promises";
import { chromium } from "@playwright/test";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

const origin = "http://127.0.0.1:4178";
const port = new URL(origin).port;
const existing = await fetch(origin)
  .then(() => true)
  .catch(() => false);
if (existing) throw new Error(`Port ${port} is already in use.`);
const server = spawn(
  process.execPath,
  [
    "node_modules/vite/bin/vite.js",
    "preview",
    "--host",
    "127.0.0.1",
    "--port",
    port,
    "--strictPort",
  ],
  { stdio: "inherit" },
);

let browser;
try {
  for (let attempt = 0; ; attempt += 1) {
    if (
      await fetch(origin)
        .then((response) => response.ok)
        .catch(() => false)
    )
      break;
    if (attempt === 80 || server.exitCode !== null)
      throw new Error("Run npm run build before profiling.");
    await setTimeout(250);
  }
  browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL });
  const fixture = await PDFDocument.create();
  const font = await fixture.embedFont(StandardFonts.Helvetica);
  for (let number = 1; number <= 520; number += 1) {
    const sheet = fixture.addPage([480, 640]);
    sheet.drawRectangle({
      x: 36,
      y: 415,
      width: 408,
      height: 175,
      color: rgb(0.17, 0.22, 0.62),
    });
    sheet.drawText(`PaperFlow reader benchmark · Page ${number}`, {
      x: 54,
      y: 494,
      size: 19,
      font,
      color: rgb(1, 1, 1),
    });
  }
  const page = await browser.newPage({
    viewport: { width: 1280, height: 850 },
    deviceScaleFactor: 2,
  });
  const cdp = await page.context().newCDPSession(page);
  const metric = async () => {
    const geometry = await page.evaluate(() => {
      const canvases = document.querySelectorAll("canvas[data-rendered]");
      return {
        mountedPageSlots: document.querySelectorAll("[data-page]").length,
        displayedRasterMiB:
          Math.round(
            Array.from(canvases).reduce(
              (sum, canvas) =>
                canvas.dataset.rendered === "true"
                  ? sum + canvas.width * canvas.height * 4
                  : sum,
              0,
            ) / 104857.6,
          ) / 10,
      };
    });
    await cdp.send("HeapProfiler.collectGarbage");
    const { usedSize } = await cdp.send("Runtime.getHeapUsage");
    return {
      ...geometry,
      mainThreadJsHeapMiB: Math.round(usedSize / 104857.6) / 10,
    };
  };
  await page.goto(origin);
  await page.getByRole("button", { name: "Add PDFs" }).waitFor();
  await page.locator('input[type="file"]').setInputFiles({
    name: "reader-benchmark.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from(await fixture.save()),
  });
  const open = page.getByRole("link", { name: "reader-benchmark.pdf" });
  await open.waitFor();
  const renderedPage = (number) =>
    page.locator(`[data-page="${number}"] canvas[data-rendered="true"]`);
  const start = performance.now();
  await open.click();
  await renderedPage(1).waitFor();
  const firstPageMs = Math.round(performance.now() - start);
  const first = await metric();
  const jump = page.getByRole("textbox", { name: "Page number" });
  const visitTimes = [];
  for (const number of [
    ...Array.from({ length: 24 }, (_, index) => index + 2),
    260,
    520,
  ]) {
    const visit = performance.now();
    await jump.fill(String(number));
    await jump.press("Enter");
    await renderedPage(number).waitFor();
    visitTimes.push(performance.now() - visit);
  }
  await page.waitForTimeout(250);
  const afterVisits = await metric();
  const board = page.getByRole("region", { name: "PDF pages" });
  const scroll = await board.evaluate(async (node) => {
    const intervals = [];
    let previous = performance.now();
    for (let frame = 0; frame < 75; frame += 1) {
      const time = await new Promise(requestAnimationFrame);
      intervals.push(time - previous);
      previous = time;
      node.scrollTop -= 68;
    }
    return intervals.slice(1).sort((a, b) => a - b);
  });
  await page.getByRole("link", { name: "Back to library" }).click();
  await page.getByRole("heading", { name: "Document library" }).waitFor();
  const afterExit = await metric();
  visitTimes.sort((a, b) => a - b);
  console.log(
    JSON.stringify(
      {
        browser: browser.version(),
        documentPages: 520,
        viewport: "1280 × 850 at DPR 2",
        firstPageMs,
        medianJumpMs: Math.round(visitTimes[Math.floor(visitTimes.length / 2)]),
        scrollFrameP95Ms:
          Math.round(scroll[Math.floor(scroll.length * 0.95)] * 10) / 10,
        first,
        afterVisits,
        afterExit,
      },
      null,
      2,
    ),
  );
} finally {
  await browser?.close();
  server.kill();
}
