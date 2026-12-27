import {
  getDocument,
  GlobalWorkerOptions,
  PasswordException,
  VerbosityLevel,
} from "pdfjs-dist";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";

GlobalWorkerOptions.workerSrc = workerUrl;

export class PdfImportError extends Error {}

function readMetadata(value: unknown, key: string) {
  if (typeof value !== "object" || value === null) return undefined;
  const entry: unknown = Reflect.get(value, key);
  return typeof entry === "string"
    ? entry.trim().slice(0, 512) || undefined
    : undefined;
}

export async function inspectPdf(bytes: ArrayBuffer, onPreview: () => void) {
  const assets = `${import.meta.env.BASE_URL}pdf-assets/`;
  const task = getDocument({
    data: new Uint8Array(bytes),
    stopAtErrors: true,
    verbosity: VerbosityLevel.ERRORS,
    cMapUrl: `${assets}cmaps/`,
    cMapPacked: true,
    standardFontDataUrl: `${assets}standard_fonts/`,
    wasmUrl: `${assets}wasm/`,
    iccUrl: `${assets}iccs/`,
  });
  try {
    const pdf = await task.promise;
    if (pdf.numPages < 1) throw new Error("Missing pages");
    const { info } = await pdf.getMetadata();
    const page = await pdf.getPage(1);
    onPreview();
    const natural = page.getViewport({ scale: 1 });
    const longest = Math.max(natural.width, natural.height);
    if (
      !Number.isFinite(longest) ||
      natural.width <= 0 ||
      natural.height <= 0
    ) {
      throw new Error("Invalid page dimensions");
    }
    const viewport = page.getViewport({ scale: Math.min(1, 320 / longest) });
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.ceil(viewport.width));
    canvas.height = Math.max(1, Math.ceil(viewport.height));
    try {
      await page.render({ canvas, viewport, background: "#ffffff" }).promise;
      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (image) =>
            image ? resolve(image) : reject(new Error("Thumbnail unavailable")),
          "image/png",
        );
      });
      return {
        pageCount: pdf.numPages,
        title: readMetadata(info, "Title"),
        author: readMetadata(info, "Author"),
        thumbnail: { blob, width: canvas.width, height: canvas.height },
      };
    } finally {
      canvas.width = canvas.height = 0;
    }
  } catch (error) {
    if (error instanceof PasswordException) {
      throw new PdfImportError(
        "Unlock this password-protected PDF before importing it.",
      );
    }
    throw new PdfImportError(
      "This PDF could not be read. It may be damaged or use unsupported features.",
    );
  } finally {
    await task.destroy().catch(() => undefined);
  }
}
