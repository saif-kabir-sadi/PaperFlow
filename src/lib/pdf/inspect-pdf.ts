import { loadPdf, type PdfPasswordRequest } from "@/lib/pdf/load-pdf";

export class PdfImportError extends Error {}

function readMetadata(value: unknown, key: string) {
  if (typeof value !== "object" || value === null) return undefined;
  const entry: unknown = Reflect.get(value, key);
  return typeof entry === "string"
    ? entry.trim().slice(0, 512) || undefined
    : undefined;
}

export async function inspectPdf(
  bytes: ArrayBuffer,
  onPreview: () => void,
  onPassword: (request: PdfPasswordRequest) => void,
) {
  let passwordProtected = false;
  let canceled = false;
  const task = loadPdf(bytes, (request) => {
    passwordProtected = true;
    onPassword({
      ...request,
      cancel: () => {
        canceled = true;
        request.cancel();
      },
    });
  });
  try {
    const pdf = await task.promise;
    if (pdf.numPages < 1) throw new Error("Missing pages");
    if (passwordProtected) {
      await pdf.getPage(1);
      return {
        pageCount: pdf.numPages,
        passwordProtected,
        thumbnail: undefined,
      };
    }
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
  } catch {
    if (canceled)
      throw new PdfImportError(
        "Password entry canceled. This PDF was not imported.",
      );
    throw new PdfImportError(
      "This PDF could not be read. It may be damaged or use unsupported features.",
    );
  } finally {
    await task.destroy().catch(() => undefined);
  }
}
