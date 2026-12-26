import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { nitro } from "nitro/vite";
import { defineConfig } from "vite";
import viteTsConfigPaths from "vite-tsconfig-paths";

export default defineConfig(({ command }) => ({
  plugins: [
    // Maps TypeScript path aliases (like "@/...") from tsconfig.json so Vite understands them.
    viteTsConfigPaths({ projects: ["./tsconfig.json"] }),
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
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));
