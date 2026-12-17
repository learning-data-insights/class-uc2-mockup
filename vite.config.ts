import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// A relative base, so the build works under any GitHub Pages path.
export default defineConfig({
  base: "./",
  plugins: [react(), tailwindcss()],
  test: { environment: "node" },
});
