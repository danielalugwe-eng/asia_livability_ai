import react from "@vitejs/plugin-react";
import { readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { defineConfig, type Plugin } from "vite";
import type { Country } from "./src/lib/data.ts";
import { withoutDraftChanges, withoutDrafts } from "./src/lib/publish.ts";

/** Removes unapproved text and its photos from the public build. The preview build keeps them. */
function hideDrafts(): Plugin {
  let out = "";
  return {
    name: "hide-drafts",
    apply: (config, { command, mode }) => command === "build" && mode !== "drafts" && config.build?.write !== false,
    configResolved: (config) => {
      out = config.build.outDir;
    },
    closeBundle() {
      const folder = join(out, "data", "countries");
      const countries: Country[] = readdirSync(folder).map((name) => JSON.parse(readFileSync(join(folder, name), "utf-8")));
      const changes = join(out, "data", "changes.json");
      writeFileSync(changes, JSON.stringify(withoutDraftChanges(JSON.parse(readFileSync(changes, "utf-8")), countries)));
      for (const name of readdirSync(folder)) {
        const country = withoutDrafts(JSON.parse(readFileSync(join(folder, name), "utf-8")));
        writeFileSync(join(folder, name), JSON.stringify(country));
        const kept = new Set(country.places.map((place) => place.photo?.file));
        const photos = join(out, "photos", country.iso3);
        for (const photo of readdirSync(join(out, "photos")).includes(country.iso3) ? readdirSync(photos) : []) {
          if (!kept.has(photo)) rmSync(join(photos, photo));
        }
      }
    },
  };
}

// The site needs only its own files, so the browser may refuse everything else.
const POLICY = "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; form-action 'none'";
const policy: Plugin = {
  name: "content-policy",
  apply: "build",
  transformIndexHtml: () => [{ tag: "meta", attrs: { "http-equiv": "Content-Security-Policy", content: POLICY }, injectTo: "head-prepend" }],
};

// Relative paths and hash routing let the static build run from any folder.
export default defineConfig({
  base: "./",
  build: { license: { fileName: "licences/third-party.md" } },
  plugins: [react(), hideDrafts(), policy],
  test: { include: ["src/**/*.test.ts"] },
} as Parameters<typeof defineConfig>[0]);
