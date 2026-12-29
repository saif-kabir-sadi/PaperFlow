import {
  getDocument,
  GlobalWorkerOptions,
  PasswordResponses,
  VerbosityLevel,
} from "pdfjs-dist";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";

GlobalWorkerOptions.workerSrc = workerUrl;

export interface PdfPasswordRequest {
  incorrect: boolean;
  submit: (password: string) => void;
  cancel: () => void;
}

export function loadPdf(
  bytes: ArrayBuffer,
  onPassword?: (request: PdfPasswordRequest) => void,
) {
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
  if (onPassword) {
    task.onPassword = (
      update: (value: string | Error) => void,
      reason: number,
    ) => {
      onPassword({
        incorrect: reason === PasswordResponses.INCORRECT_PASSWORD,
        submit: (password) => update(password),
        cancel: () => update(new Error("PDF password entry canceled.")),
      });
    };
  }
  return task;
}
