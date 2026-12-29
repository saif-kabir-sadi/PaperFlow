import { getOriginal } from "@/lib/database/document-actions";

export async function downloadOriginal(id: string) {
  const { blob, filename } = await getOriginal(id);
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  try {
    link.click();
  } finally {
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }
}
