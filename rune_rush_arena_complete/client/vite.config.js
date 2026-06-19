import { fileURLToPath, URL } from "node:url";
import { defineConfig } from "vite";

const projectRoot = fileURLToPath(new URL("..", import.meta.url));

export default defineConfig({
  build: {
    chunkSizeWarningLimit: 850
  },
  resolve: {
    alias: {
      shared: fileURLToPath(new URL("../shared", import.meta.url))
    }
  },
  server: {
    fs: {
      allow: [projectRoot]
    }
  }
});
