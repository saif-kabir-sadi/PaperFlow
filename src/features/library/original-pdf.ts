import { getOriginal } from "@/lib/database/document-actions";

export async function accessOriginal(id: string, mode: "open" | "download") {
  const tab = mode === "open" ? window.open("", "_blank") : null;
  if (mode === "open" && !tab)
    throw new Error(
      "Allow pop-ups to open the original PDF, or use Download original.",
    );
  if (tab) tab.opener = null;
  let url: string | undefined;
  try {
    const { blob, filename } = await getOriginal(id, mode === "open");
    url = URL.createObjectURL(blob);
    const objectUrl = url;
    if (tab) {
      tab.location.replace(objectUrl);
      const timer = window.setInterval(() => {
        if (!tab.closed) return;
        window.clearInterval(timer);
        URL.revokeObjectURL(objectUrl);
      }, 3000);
    } else {
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = filename;
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
    }
  } catch (error) {
    tab?.close();
    if (url) URL.revokeObjectURL(url);
    throw error;
  }
}
