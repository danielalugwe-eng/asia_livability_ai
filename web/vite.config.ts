import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// Relative paths and hash routing let the static build run from any folder.
export default defineConfig({
  base: "./",
  plugins: [react()],
  test: { include: ["src/**/*.test.ts"] },
} as Parameters<typeof defineConfig>[0]);
