import { createBrowserRouter } from "react-router";
import { appearanceRoute, libraryRoute } from "@/app/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { ErrorPage, NotFoundPage } from "@/components/layout/error-pages";
import { AppearancePage } from "@/features/appearance/appearance-page";
import { LibraryPage } from "@/features/library/library-page";

export const router = createBrowserRouter([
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
