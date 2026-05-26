import { defineConfig } from "vite";
import path from "node:path";
import electron from "vite-plugin-electron/simple";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [
    react(),
    electron({
      main: {
        // Acceso directo al archivo principal
        entry: "electron/main.ts",
        vite: {
          build: {
            rollupOptions: {
              // ESTA ES LA MAGIA: Le decimos que NO empaquete Prisma
              external: ["@prisma/client", ".prisma/client"],
            },
          },
        },
      },
      preload: {
        input: "electron/preload.ts",
      },
      renderer: {},
    }),
  ],
});
