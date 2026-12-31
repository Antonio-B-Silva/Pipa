import tailwind from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  base: "./",
  plugins: [react(), tailwind()],
  // Um só pacote local: o tamanho não viaja pela internet.
  build: { target: "esnext", chunkSizeWarningLimit: 4000 },
});
