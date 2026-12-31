import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ command }) => ({
  root: __dirname,
  /** A build's addresses are relative, so it runs from any folder. */
  base: command === "build" ? "./" : "/",
  plugins: [react()],
  build: { chunkSizeWarningLimit: 900 },
}));
