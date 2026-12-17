import { cp, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { freePort, killAll, run, runPnpm, startServer, stopServer, waitForUrl } from "./lib/proc.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const registryDir = path.join(root, "public", "r");
const fixtureDir = path.join(root, "tests", "consumer", "fixture");
const items = ["mt-button", "mt-dialog"];
const started = Date.now();

const skipRegistryBuild = process.argv.includes("--no-registry-build");
const vite = process.argv.includes("--vite");
const framework = vite ? "vite" : "next";
const evidenceDir = path.join(root, "test-results", "consumer", framework);
let registryServer;
let workDir;

function log(message) {
  console.log(`[test:consumer] ${message}`);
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

async function cleanup() {
  killAll();
  if (registryServer) {
    registryServer.closeAllConnections?.();
    await new Promise((resolve) => registryServer.close(resolve));
    registryServer = undefined;
  }
  if (workDir && !process.env.MT_UI_KEEP_TMP) {
    await rm(workDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
  }
}

const customTheme = {
  primary: "oklch(0.7 0.19 50)",
  radius: "1rem",
  success: "oklch(0.6 0.2 140)",
  brand: "oklch(0.6 0.1 200)",
};

function blockBounds(css, selector) {
  const start = css.search(new RegExp(`(^|\\n)${selector.replace(/[.]/g, "\\.")}\\s*\\{`));
  if (start < 0) throw new Error(`globals.css de la consumidora no tiene ${selector}`);
  const open = css.indexOf("{", start);
  return { open, close: css.indexOf("}", open) };
}

function readVars(css, selector) {
  const { open, close } = blockBounds(css, selector);
  const vars = {};
  for (const match of css.slice(open + 1, close).matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) {
    vars[match[1]] = match[2].trim();
  }
  return vars;
}

function setVar(css, selector, name, value) {
  const { open, close } = blockBounds(css, selector);
  const body = css.slice(open + 1, close);
  const pattern = new RegExp(`(${name}\\s*:\\s*)[^;]+;`);
  const nextBody = pattern.test(body)
    ? body.replace(pattern, `$1${value};`)
    : `${body.replace(/\s*$/, "")}\n  ${name}: ${value};\n`;
  return css.slice(0, open + 1) + nextBody + css.slice(close);
}

function snapshotVars(css) {
  return {
    light: readVars(css, ":root"),
    dark: readVars(css, ".dark"),
    theme: readVars(css, "@theme inline"),
  };
}

function diffVars(before, after) {
  const added = [];
  const changed = [];
  const unchanged = [];
  for (const bucket of Object.keys(after)) {
    for (const [name, value] of Object.entries(after[bucket])) {
      const key = `${bucket}:${name}`;
      if (!(name in before[bucket])) added.push(key);
      else if (before[bucket][name] !== value) changed.push(key);
      else unchanged.push(key);
    }
    for (const name of Object.keys(before[bucket])) {
      if (!(name in after[bucket])) throw new Error(`La CLI eliminó ${bucket}:${name}`);
    }
  }
  return { added, changed, unchanged };
}

const consumerKeyframes = "\n@keyframes consumer-pulse {\n  50% {\n    opacity: 0.3;\n  }\n}\n";
const motionKeyframes = ["mt-overlay-in", "mt-overlay-out", "mt-dialog-in", "mt-dialog-out"];
const motionVars = motionKeyframes.map((name) => `animate-${name}`);

function normalize(css) {
  return css.replace(/\s+/g, " ").replace(/\s*;?\s*}/g, " }").trim();
}

function countOf(text, needle) {
  return text.split(needle).length - 1;
}

function stripMotion(css) {
  let result = css;
  for (const name of motionKeyframes) {
    const start = result.indexOf(`@keyframes ${name}`);
    if (start < 0) continue;
    let depth = 0;
    let end = result.indexOf("{", start);
    for (; end < result.length; end += 1) {
      if (result[end] === "{") depth += 1;
      if (result[end] === "}") {
        depth -= 1;
        if (depth === 0) break;
      }
    }
    result = result.slice(0, start) + result.slice(end + 1);
  }
  return result.replace(/\s*--animate-mt-(overlay|dialog)-(in|out)\s*:[^;}]+;?/g, "");
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function buildAndServe(appDir) {
  const bin = vite
    ? path.join(appDir, "node_modules", "vite", "bin", "vite.js")
    : path.join(appDir, "node_modules", "next", "dist", "bin", "next");
  if (vite) {
    await run(process.execPath, [path.join(appDir, "node_modules", "typescript", "bin", "tsc"), "--noEmit"], { cwd: appDir });
  }
  await run(process.execPath, [bin, "build"], { cwd: appDir });

  const appPort = await freePort();
  const appUrl = `http://127.0.0.1:${appPort}`;
  const args = vite
    ? ["preview", "--host", "127.0.0.1", "--port", String(appPort), "--strictPort"]
    : ["start", "-p", String(appPort), "-H", "127.0.0.1"];
  const server = startServer(process.execPath, [bin, ...args], { cwd: appDir });
  await waitForUrl(appUrl, 60_000);
  log(`Consumidora servida en ${appUrl}`);
  return { server, appUrl };
}

async function main() {
  const shadcnDir = path.join(root, "node_modules", "shadcn");
  const shadcnMeta = JSON.parse(await readFile(path.join(shadcnDir, "package.json"), "utf8"));
  const shadcnBin = path.join(shadcnDir, shadcnMeta.bin.shadcn ?? shadcnMeta.bin);
  const playwrightCli = path.join(root, "node_modules", "@playwright", "test", "cli.js");

  if (skipRegistryBuild) {
    log("Registry y tema existentes (--no-registry-build)");
    for (const name of [...items, "mt-theme"]) {
      await readFile(path.join(registryDir, `${name}.json`)).catch(() => {
        throw new Error(`Falta public/r/${name}.json: ejecutá pnpm registry:build o quitá --no-registry-build`);
      });
    }
  } else {
    log("Generando el registry");
    await runPnpm(["registry:build"]);
  }

  const registryPort = await startRegistryServer();
  const registryUrl = `http://127.0.0.1:${registryPort}/r`;
  log(`Registry servido en ${registryUrl}`);

  workDir = await mkdtemp(path.join(os.tmpdir(), "mt-ui-consumer-"));
  const appDir = path.join(workDir, "app");
  if (vite) {
    await cp(path.join(root, "tests", "consumer", "vite"), appDir, { recursive: true });
    for (const file of ["postcss.config.mjs", "src/app/page.tsx", "src/app/globals.css"]) {
      await cp(path.join(fixtureDir, file), path.join(appDir, file));
    }
  } else {
    await cp(fixtureDir, appDir, { recursive: true });
  }
  log(`Consumidora temporal en ${appDir}`);

  const cssPath = path.join(appDir, "src", "app", "globals.css");
  const addArgs = (names, extra = []) => [
    shadcnBin,
    "add",
    ...names.map((name) => `${registryUrl}/${name}.json`),
    "-y",
    ...extra,
    "--cwd",
    appDir,
  ];
  const playwright = (phase, appUrl) =>
    run(process.execPath, [playwrightCli, "test", "-c", path.join(root, "tests", "consumer", "playwright.config.ts")], {
      env: {
        MT_UI_CONSUMER_URL: appUrl,
        MT_UI_TEST_OUTPUT_DIR: path.join(evidenceDir, phase),
        MT_UI_FRAMEWORK: framework,
        MT_UI_PHASE: phase,
        MT_UI_CUSTOM_THEME: JSON.stringify(customTheme),
        MT_UI_REGISTRY_JSON: path.join(root, "registry.json"),
      },
    });

  if (vite) {
    await run("npm", ["install", "--no-audit", "--no-fund"], { cwd: appDir, shell: true });
  } else {
    await runPnpm(["install", "--ignore-workspace", "--prefer-offline"], { cwd: appDir });
  }
  await run(process.execPath, [shadcnBin, "init", "-d", "-y", "--cwd", appDir]);

  let css = await readFile(cssPath, "utf8");
  css = setVar(css, ":root", "--primary", customTheme.primary);
  css = setVar(css, ":root", "--radius", customTheme.radius);
  css = setVar(css, ":root", "--mt-success", customTheme.success);
  css = setVar(css, ":root", "--brand", customTheme.brand);
  css = setVar(css, "@theme inline", "--animate-consumer-pulse", "consumer-pulse 2s infinite");
  css += consumerKeyframes;
  await writeFile(cssPath, css);
  const customized = await readFile(cssPath, "utf8");
  const customizedVars = snapshotVars(customized);

  log("Fase custom: instalación individual sobre un tema propio");
  await run(process.execPath, addArgs(["mt-button"]));
  assert((await readFile(cssPath, "utf8")) === customized, "Instalar mt-button modificó el CSS de la consumidora");

  await run(process.execPath, addArgs(["mt-dialog"]));
  const withDialog = await readFile(cssPath, "utf8");
  const withDialogVars = snapshotVars(withDialog);
  const dialogDiff = diffVars(customizedVars, withDialogVars);
  log(`Variables agregadas por mt-dialog: ${dialogDiff.added.join(", ")}`);
  assert(dialogDiff.changed.length === 0, `mt-dialog sobrescribió variables: ${dialogDiff.changed.join(", ")}`);
  assert(
    dialogDiff.added.length === motionVars.length &&
      motionVars.every((name) => dialogDiff.added.includes(`theme:--${name}`)),
    `mt-dialog agregó variables inesperadas: ${dialogDiff.added.join(", ")}`,
  );
  assert(
    normalize(stripMotion(withDialog)) === normalize(customized),
    "mt-dialog modificó o eliminó CSS ajeno a sus animaciones",
  );
  assert(withDialog.includes("@keyframes consumer-pulse"), "mt-dialog eliminó los keyframes de la consumidora");
  for (const name of motionKeyframes) {
    assert(countOf(withDialog, `@keyframes ${name}`) === 1, `Keyframes ${name} duplicados o ausentes`);
  }

  await run(process.execPath, addArgs(items));
  assert((await readFile(cssPath, "utf8")) === withDialog, "Reinstalar mt-button y mt-dialog no es idempotente");
  log("mt-button no toca el CSS; mt-dialog solo agrega sus animaciones; la reinstalación es idempotente");

  let served = await buildAndServe(appDir);
  try {
    await playwright("custom", served.appUrl);
  } finally {
    await stopServer(served.server);
  }

  log("Fase theme: instalación explícita de mt-theme");
  await run(process.execPath, addArgs(["mt-theme"], ["--dry-run"]));
  assert(
    (await readFile(cssPath, "utf8")) === withDialog,
    "--dry-run modificó el CSS de la consumidora",
  );

  await run(process.execPath, addArgs(["mt-theme"]));
  const themed = await readFile(cssPath, "utf8");
  const themedVars = snapshotVars(themed);
  const diff = diffVars(withDialogVars, themedVars);
  log(`Variables agregadas por mt-theme (${diff.added.length}): ${diff.added.join(", ")}`);
  log(`Variables sobrescritas por mt-theme (${diff.changed.length}): ${diff.changed.join(", ")}`);

  const registryTheme = JSON.parse(await readFile(path.join(root, "registry.json"), "utf8")).items.find(
    (item) => item.name === "mt-theme",
  );
  const owned = new Set(
    ["light", "dark", "theme"].flatMap((bucket) =>
      Object.keys(registryTheme.cssVars[bucket] ?? {}).map((name) => `${bucket}:--${name}`),
    ),
  );
  for (const key of [...diff.added, ...diff.changed]) {
    assert(owned.has(key), `La CLI modificó una variable ajena a mt-theme: ${key}`);
  }
  assert(themedVars.light["--brand"] === customTheme.brand, "mt-theme borró --brand");
  assert(themedVars.light["--primary"] === registryTheme.cssVars.light.primary, "mt-theme no aplicó --primary");
  assert(diff.changed.includes("light:--mt-success"), "Se esperaba que mt-theme sobrescriba --mt-success");
  for (const key of diff.unchanged) {
    assert(!diff.changed.includes(key), `Inconsistencia en ${key}`);
  }

  await run(process.execPath, addArgs(["mt-theme"]));
  const rethemed = await readFile(cssPath, "utf8");
  assert(normalize(rethemed) === normalize(themed), "Reinstalar mt-theme cambió el CSS más allá del formato");
  if (rethemed !== themed) log("La CLI normalizó el espacio en blanco de la última declaración en la primera reinstalación");
  await run(process.execPath, addArgs(["mt-theme"]));
  assert((await readFile(cssPath, "utf8")) === rethemed, "Reinstalar mt-theme no converge a un archivo estable");
  log("Reinstalar mt-theme converge a un archivo estable");

  served = await buildAndServe(appDir);
  try {
    await playwright("theme", served.appUrl);
  } finally {
    await stopServer(served.server);
  }

  log("Fase conflicto: personalización propia de las animaciones");
  const ownKeyframes = "@keyframes consumer-in {\n  from {\n    opacity: 0.5;\n  }\n  to {\n    opacity: 1;\n  }\n}";
  let override = await readFile(cssPath, "utf8");
  override = setVar(override, "@theme inline", "--animate-mt-dialog-in", "consumer-in 1s linear");
  override += `\n${ownKeyframes}\n`;
  await writeFile(cssPath, override);
  const overrideBefore = await readFile(cssPath, "utf8");
  await run(process.execPath, addArgs(["mt-dialog"]));
  const overrideAfter = await readFile(cssPath, "utf8");
  assert(
    snapshotVars(overrideAfter).theme["--animate-mt-dialog-in"] === "consumer-in 1s linear",
    "mt-dialog sobrescribió --animate-mt-dialog-in personalizada",
  );
  assert(overrideAfter.includes("@keyframes consumer-in"), "mt-dialog eliminó keyframes propios de la consumidora");
  assert(normalize(overrideAfter) === normalize(overrideBefore), "Reinstalar mt-dialog cambió un CSS ya personalizado");
  assert(countOf(overrideAfter, "@keyframes mt-dialog-in") === 1, "Keyframes mt-dialog-in duplicados");
  log("Una --animate-mt-* propia se conserva al reinstalar mt-dialog: es la vía de personalización soportada");

  const customSameName = ownKeyframes.replace("consumer-in", "mt-dialog-in");
  const sameName = overrideAfter.replace(/@keyframes mt-dialog-in\s*\{[\s\S]*?\}\s*\}/, customSameName);
  assert(sameName !== overrideAfter, "No se pudo preparar el conflicto de keyframes homónimos");
  await writeFile(cssPath, sameName);
  await run(process.execPath, addArgs(["mt-dialog"]));
  const sameNameAfter = await readFile(cssPath, "utf8");
  const replaced = countOf(sameNameAfter, "scale: 0.97") >= 2;
  log(`Keyframes mt-dialog-in homónimos de la consumidora: ${replaced ? "reemplazados por la definición de MT UI" : "conservados"}`);
  assert(countOf(sameNameAfter, "@keyframes mt-dialog-in") === 1, "Keyframes mt-dialog-in duplicados tras el conflicto");
  assert(sameNameAfter.includes("@keyframes consumer-in"), "El conflicto eliminó keyframes ajenos");
  assert(sameNameAfter.includes("@keyframes consumer-pulse"), "El conflicto eliminó keyframes ajenos");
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
