import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

// Only the story gallery uses Vite; the library continues to build with tsc.
export default defineConfig({
  root: fileURLToPath(new URL("..", import.meta.url)),
  appType: "mpa",
  server: {
    host: "127.0.0.1",
    port: 3100,
    strictPort: true,
    watch: {
      ignored: ["**/playwright-report/**", "**/test-results/**", "**/dist/**"],
    },
  },
});
