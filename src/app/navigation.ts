import { LibraryBig, Paintbrush } from "lucide-react";

export const libraryRoute = { path: "/", label: "Library", icon: LibraryBig };
export const readerRoute = {
  pattern: "/read/:documentId",
  to: (id: string) => `/read/${encodeURIComponent(id)}`,
};
export const appearanceRoute = {
  path: "/appearance",
  label: "Appearance",
  icon: Paintbrush,
};
