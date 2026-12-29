/** **The reader for every site**: the view of a system's cards, built alone and put in mndsite beside this
 *  repository (`vendor/reader/`), which copies it into each site that has cards. */
import { cpSync, existsSync, rmSync, mkdtempSync, renameSync, statSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "vite";
import react from "@vitejs/plugin-react";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const home = ["../mndsite-landing", "../mndsite"].map((d) => join(ROOT, d)).find((d) => existsSync(join(d, "package.json")));
if (!home) { console.error("  There is no mndsite beside this repository"); process.exit(1); }
const out = mkdtempSync(join(tmpdir(), "mnd-reader-"));
await build({ configFile: false, root: join(ROOT, "apps/web"), base: "./", publicDir: false, logLevel: "warn", plugins: [react()],
  build: { outDir: out, emptyOutDir: true, chunkSizeWarningLimit: 900, rollupOptions: { input: join(ROOT, "apps/web/reader.html"),
    output: { entryFileNames: "reader.js", chunkFileNames: "[name].js", assetFileNames: "[name][extname]" } } } });
renameSync(join(out, "reader.html"), join(out, "index.html"));
const to = join(home, "vendor/reader");
rmSync(to, { recursive: true, force: true });
cpSync(out, to, { recursive: true });
rmSync(out, { recursive: true, force: true });
for (const f of readdirSync(to)) console.log(`  ${f}  ${Math.round(statSync(join(to, f)).size / 1024)} kB`);
