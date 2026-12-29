import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "e2e",
  workers: 4,
  use: { baseURL: "http://localhost:4173" },
  // 4173 is the public build; 4174 is the preview build that shows drafts.
  webServer: [
    { command: "npx vite preview --port 4173 --strictPort --bypass-lock", url: "http://localhost:4173", reuseExistingServer: false },
    { command: "npx vite preview --outDir dist-preview --port 4174 --strictPort --bypass-lock", url: "http://localhost:4174", reuseExistingServer: false },
  ],
});
