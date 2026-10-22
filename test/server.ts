import { createServer } from "vite";
import { once } from "node:events";
import { environment } from "./environment.ts";
import { fileURLToPath } from "node:url";

const server = await createServer({
  configFile: false,
  root: fileURLToPath(import.meta.resolve("./fixture")),
  mode: "production",
  server: { port: environment.port, strictPort: true, hmr: false },
});

await server.listen();
server.printUrls();

await Promise.race([once(process, "SIGINT"), once(process, "SIGTERM"), once(process, "SIGHUP")]);
await server.close();
