import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { nitro } from "nitro/vite";
import { defineConfig } from "vite";

export default defineConfig(({ command }) => ({
  plugins: [
    // Compiles Tailwind CSS v4 utility classes.
    tailwindcss(),
    // TanStack Start handles file-based routing and SSR using src/server.ts.
    tanstackStart({
      server: { entry: "server" },
    }),
    // React plugin for JSX compilation and Fast Refresh during development.
    viteReact(),
    // Nitro bundles the production server output only during `vite build`.
    ...(command === "build" ? [nitro()] : []),
  ],
  resolve: {
    // Native Vite 8 tsconfig path resolution (replaces vite-tsconfig-paths plugin).
    tsconfigPaths: true,
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));
