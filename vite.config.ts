import { defineConfig } from "vite";

export default defineConfig({
  // Keep scripts, styles, and fonts relative to the deployed page so the same
  // build works at a domain root or a static host's repository subdirectory.
  base: "./",
});
