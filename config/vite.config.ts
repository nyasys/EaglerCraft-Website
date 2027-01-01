import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, type ViteDevServer } from "vite";
import { createStaticPageMiddleware, writeStaticPages } from "../scripts/static-pages.ts";

function staticPages() {
  return {
    name: "static-pages",
    configureServer(server: ViteDevServer) {
      const publicDirectory = path.resolve(__dirname, "../public");
      server.middlewares.use(createStaticPageMiddleware(publicDirectory));
    },
    closeBundle() {
      const publicDirectory = path.resolve(__dirname, "../public");
      const clientDirectory = path.resolve(__dirname, "../dist/client");
      writeStaticPages(publicDirectory, clientDirectory);
    },
  };
}

export default defineConfig({
  plugins: [
    staticPages(),
    tailwindcss(),
    tanstackStart({
      server: { entry: "server" },
      router: {
        generatedRouteTree: "../.tanstack/routeTree.gen.ts",
      },
    }),
    react(),
  ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "../src"),
    },
    tsconfigPaths: true,
  },
});
