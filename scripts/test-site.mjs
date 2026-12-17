import { access } from "node:fs/promises";
import path from "node:path";

import { freePort, killAll, root, run, startServer, stopServer, waitForUrl } from "./lib/proc.mjs";

const started = Date.now();
const nextBin = path.join(root, "node_modules", "next", "dist", "bin", "next");
const playwrightCli = path.join(root, "node_modules", "@playwright", "test", "cli.js");
const playwrightArgs = process.argv.slice(2);
let server;

function log(message) {
  console.log(`[test:site] ${message}`);
}

async function cleanup() {
  if (server) await stopServer(server);
  killAll();
}

async function main() {
  await access(path.join(root, ".next", "BUILD_ID")).catch(() => {
    throw new Error("No hay build de producción. Ejecutá pnpm build antes de pnpm test:site.");
  });

  const port = await freePort();
  const url = `http://127.0.0.1:${port}`;
  server = startServer(process.execPath, [nextBin, "start", "-p", String(port), "-H", "127.0.0.1"]);
  await waitForUrl(url, 60_000);
  log(`Sitio de producción en ${url}`);

  await run(process.execPath, [playwrightCli, "test", "-c", path.join(root, "tests", "site", "playwright.config.ts"), ...playwrightArgs], {
    env: { MT_UI_TEST_BASE_URL: url },
  });
}

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => {
    cleanup().finally(() => process.exit(130));
  });
}

let exitCode = 0;
try {
  await main();
  log(`OK en ${((Date.now() - started) / 1000).toFixed(1)} s`);
} catch (error) {
  console.error(`[test:site] FALLÓ: ${error instanceof Error ? error.message : error}`);
  exitCode = 1;
} finally {
  await cleanup();
}
process.exit(exitCode);
