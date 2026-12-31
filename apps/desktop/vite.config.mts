import tailwind from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  base: "./",
  plugins: [react(), tailwind()],
  // A single local bundle: its size never travels the internet.
  build: { target: "esnext", chunkSizeWarningLimit: 4000 },
});
