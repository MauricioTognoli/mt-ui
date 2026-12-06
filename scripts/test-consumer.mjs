import { spawn } from "node:child_process";
import { cp, mkdtemp, readFile, rm } from "node:fs/promises";
import http from "node:http";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const registryDir = path.join(root, "public", "r");
const fixtureDir = path.join(root, "tests", "consumer", "fixture");
const items = ["mt-button", "mt-dialog"];
const started = Date.now();

const children = new Set();
let registryServer;
let workDir;

function log(message) {
  console.log(`[test:consumer] ${message}`);
}

function killTree(child) {
  if (child.exitCode !== null || child.pid === undefined) return;
  if (process.platform === "win32") {
    spawn("taskkill", ["/pid", String(child.pid), "/T", "/F"], { stdio: "ignore" });
  } else {
    try {
      process.kill(-child.pid, "SIGTERM");
    } catch {
      child.kill("SIGTERM");
    }
  }
}

const detached = process.platform !== "win32";

function run(command, args, options = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      stdio: "inherit",
      shell: options.shell ?? false,
      detached,
      cwd: options.cwd ?? root,
      env: { ...process.env, ...options.env },
    });
    children.add(child);
    child.on("error", reject);
    child.on("exit", (code) => {
      children.delete(child);
      if (code === 0) resolve();
      else reject(new Error(`${command} ${args.join(" ")} terminó con código ${code}`));
    });
  });
}

function runPnpm(args, options = {}) {
  return run("pnpm", args, { ...options, shell: true });
}

function freePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.on("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
  });
}

async function startRegistryServer() {
  registryServer = http.createServer(async (req, res) => {
    const { pathname } = new URL(req.url ?? "/", "http://127.0.0.1");
    const match = /^\/r\/([a-z0-9-]+\.json)$/.exec(pathname);
    if (!match) {
      res.writeHead(404).end();
      return;
    }
    try {
      const body = await readFile(path.join(registryDir, match[1]));
      res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" }).end(body);
    } catch {
      res.writeHead(404).end();
    }
  });
  await new Promise((resolve) => registryServer.listen(0, "127.0.0.1", resolve));
  return registryServer.address().port;
}

async function waitForUrl(url, timeoutMs) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(url);
      if (response.ok) return;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 250));
      continue;
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`No respondió a tiempo: ${url}`);
}

async function cleanup() {
  for (const child of children) killTree(child);
  children.clear();
  if (registryServer) {
    registryServer.closeAllConnections?.();
    await new Promise((resolve) => registryServer.close(resolve));
    registryServer = undefined;
  }
  if (workDir && !process.env.MT_UI_KEEP_TMP) {
    await rm(workDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
  }
}

async function main() {
  const shadcnDir = path.join(root, "node_modules", "shadcn");
  const shadcnMeta = JSON.parse(await readFile(path.join(shadcnDir, "package.json"), "utf8"));
  const shadcnBin = path.join(shadcnDir, shadcnMeta.bin.shadcn ?? shadcnMeta.bin);
  const playwrightCli = path.join(root, "node_modules", "@playwright", "test", "cli.js");

  log("Generando el registry");
  await runPnpm(["registry:build"]);

  const registryPort = await startRegistryServer();
  const registryUrl = `http://127.0.0.1:${registryPort}/r`;
  log(`Registry servido en ${registryUrl}`);

  workDir = await mkdtemp(path.join(os.tmpdir(), "mt-ui-consumer-"));
  const appDir = path.join(workDir, "app");
  await cp(fixtureDir, appDir, { recursive: true });
  log(`Consumidora temporal en ${appDir}`);

  await runPnpm(["install", "--ignore-workspace", "--prefer-offline"], { cwd: appDir });
  await run(process.execPath, [shadcnBin, "init", "-d", "-y", "--cwd", appDir]);
  await run(process.execPath, [
    shadcnBin,
    "add",
    ...items.map((name) => `${registryUrl}/${name}.json`),
    "-y",
    "--cwd",
    appDir,
  ]);

  const nextBin = path.join(appDir, "node_modules", "next", "dist", "bin", "next");
  await run(process.execPath, [nextBin, "build"], { cwd: appDir });

  const appPort = await freePort();
  const appUrl = `http://127.0.0.1:${appPort}`;
  const server = spawn(process.execPath, [nextBin, "start", "-p", String(appPort), "-H", "127.0.0.1"], {
    cwd: appDir,
    stdio: "inherit",
    detached,
  });
  children.add(server);
  server.on("exit", () => children.delete(server));
  await waitForUrl(appUrl, 60_000);
  log(`Consumidora servida en ${appUrl}`);

  await run(process.execPath, [playwrightCli, "test", "-c", path.join(root, "tests", "consumer", "playwright.config.ts")], {
    env: {
      MT_UI_CONSUMER_URL: appUrl,
      MT_UI_TEST_OUTPUT_DIR: path.join(workDir, "test-results"),
    },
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
  console.error(`[test:consumer] FALLÓ: ${error instanceof Error ? error.message : error}`);
  exitCode = 1;
} finally {
  await cleanup();
}
process.exit(exitCode);
