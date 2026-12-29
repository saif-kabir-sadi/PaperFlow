import { createBrowserRouter } from "react-router";
import { appearanceRoute, libraryRoute, readerRoute } from "@/app/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { ErrorPage, NotFoundPage } from "@/components/layout/error-pages";
import { AppearancePage } from "@/features/appearance/appearance-page";
import { LibraryPage } from "@/features/library/library-page";
import { ReaderLoading } from "@/features/reader/reader-frame";

export const router = createBrowserRouter([
  {
    path: readerRoute.pattern,
    HydrateFallback: ReaderLoading,
    ErrorBoundary: ErrorPage,
    lazy: {
      Component: async () =>
        (await import("@/features/reader/reader-page")).ReaderPage,
    },
  },
  {
    path: "/",
    Component: AppShell,
    ErrorBoundary: ErrorPage,
    children: [
      { index: true, handle: libraryRoute.label, Component: LibraryPage },
      {
        path: appearanceRoute.path,
        handle: appearanceRoute.label,
        Component: AppearancePage,
      },
      { path: "*", handle: "Page not found", Component: NotFoundPage },
    ],
  },
]);
