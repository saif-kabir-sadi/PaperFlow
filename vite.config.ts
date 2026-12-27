import tailwind from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { viteStaticCopy } from "vite-plugin-static-copy";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [
    react(),
    tailwind(),
    viteStaticCopy({
      targets: [
        ...["cmaps", "standard_fonts", "wasm", "iccs"].map((directory) => ({
          src: `node_modules/pdfjs-dist/${directory}/*`,
          dest: `pdf-assets/${directory}`,
          rename: { stripBase: true as const },
        })),
        {
          src: "node_modules/pdfjs-dist/LICENSE",
          dest: "pdf-assets",
          rename: { stripBase: true },
        },
      ],
    }),
  ],
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: "react-runtime",
              test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/,
            },
          ],
        },
      },
    },
  },
  test: {
    include: ["src/**/*.test.{ts,tsx}"],
    environment: "jsdom",
    setupFiles: ["./src/tests/setup.ts"],
  },
});
