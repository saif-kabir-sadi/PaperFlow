import "@fontsource-variable/inter";
import "@fontsource-variable/noto-sans-bengali";
import "@/styles/index.css";
import { LazyMotion, domAnimation } from "motion/react";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router/dom";
import { router } from "@/app/router";
import { connectTheme } from "@/features/appearance/theme-store";

const disconnectTheme = connectTheme(window);
import.meta.hot?.dispose(disconnectTheme);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <LazyMotion features={domAnimation} strict>
      <RouterProvider router={router} />
    </LazyMotion>
  </StrictMode>,
);
