import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    // Evita que o Vite tente apagar dist/ inteiro antes de escrever — alguns
    // ambientes (ex.: pastas montadas via bridge) não permitem unlink de arquivos.
    emptyOutDir: false,
  },
});
