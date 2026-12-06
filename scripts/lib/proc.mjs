import { spawn } from "node:child_process";
import net from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
export const children = new Set();
export const detached = process.platform !== "win32";

export function killTree(child) {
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

export function killAll() {
  for (const child of children) killTree(child);
  children.clear();
}

export function run(command, args, options = {}) {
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

export function runPnpm(args, options = {}) {
  return run("pnpm", args, { ...options, shell: true });
}

export function freePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.on("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
  });
}

export async function waitForUrl(url, timeoutMs) {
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

export function startServer(command, args, options = {}) {
  const server = spawn(command, args, {
    cwd: options.cwd ?? root,
    stdio: "inherit",
    detached,
    env: { ...process.env, ...options.env },
  });
  children.add(server);
  server.on("exit", () => children.delete(server));
  return server;
}

export async function stopServer(server) {
  killTree(server);
  await new Promise((resolve) => {
    if (server.exitCode !== null) resolve();
    else server.once("exit", resolve);
  });
  children.delete(server);
}
