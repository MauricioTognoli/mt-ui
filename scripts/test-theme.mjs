import { readFile } from "node:fs/promises";
import path from "node:path";

import { toSrgb } from "./lib/color.mjs";
import { contrastKinds, contrastPairs, measurePair } from "./lib/contrast-pairs.mjs";
import {
  colorTokens,
  generatedCssPath,
  loadTheme,
  radiusScale,
  renderThemeCss,
  root,
} from "./lib/theme.mjs";

const showReport = process.argv.includes("--report");
const failures = [];
const rows = [];

function fail(message) {
  failures.push(message);
}

function checkStructure({ theme, light, dark }) {
  const lightColors = Object.keys(light).filter((name) => name !== "radius");
  const sameSet = (a, b) => a.length === b.length && a.every((name) => b.includes(name));

  if (!sameSet(lightColors, colorTokens)) {
    fail(`light no coincide con la lista de tokens: ${lightColors.join(", ")}`);
  }
  if (!sameSet(Object.keys(dark), colorTokens)) {
    fail(`dark no coincide con la lista de tokens: ${Object.keys(dark).join(", ")}`);
  }
  if (light.radius !== "0.5rem") fail("--radius base debe ser 0.5rem");
  if ("radius" in dark) fail("--radius no debe definirse en dark");

  for (const name of colorTokens) {
    const mapped = theme[`color-${name}`];
    if (mapped !== `var(--${name})`) fail(`theme.color-${name} debe ser var(--${name})`);
    for (const [mode, values] of [
      ["light", light],
      ["dark", dark],
    ]) {
      try {
        const { inGamut } = toSrgb(values[name]);
        if (!inGamut) fail(`${mode}.${name} queda fuera de sRGB: ${values[name]}`);
      } catch (error) {
        fail(`${mode}.${name}: ${error.message}`);
      }
    }
  }

  const expectedKeys = [...colorTokens.map((name) => `color-${name}`), ...radiusScale.map((name) => `radius-${name}`)];
  const themeKeys = Object.keys(theme);
  if (!sameSet(themeKeys, expectedKeys)) {
    fail(`theme define claves inesperadas o faltantes: ${themeKeys.join(", ")}`);
  }
  if (theme["radius-lg"] !== "var(--radius)") fail("radius-lg debe ser var(--radius)");
  for (const name of radiusScale.filter((entry) => entry !== "lg")) {
    if (!/^calc\(var\(--radius\) \* [\d.]+\)$/.test(theme[`radius-${name}`] ?? "")) {
      fail(`radius-${name} debe derivarse de --radius`);
    }
  }
}

function checkContrast(mode, tokens) {
  for (const pair of contrastPairs()) {
    const { ratio, min, status } = measurePair(pair, tokens);
    rows.push({ mode, label: pair.label, role: contrastKinds[pair.kind].label, value: ratio, min: min ?? 0 });
    if (status === "fail") {
      fail(`${mode} ${pair.label}: ${ratio.toFixed(2)}:1 < ${min}:1 (${contrastKinds[pair.kind].label})`);
    }
  }
}

async function checkGenerated(source) {
  const first = renderThemeCss(source);
  const second = renderThemeCss(source);
  if (first !== second) fail("La generación del CSS no es determinista");
  let current;
  try {
    current = await readFile(generatedCssPath, "utf8");
  } catch {
    fail(`Falta ${path.relative(root, generatedCssPath)}; ejecutá pnpm theme:generate`);
    return;
  }
  if (current !== first) {
    fail(`${path.relative(root, generatedCssPath)} está desactualizado; ejecutá pnpm theme:generate`);
  }
}

const standardNames = new Set(colorTokens.filter((name) => !name.startsWith("mt-")).concat("radius"));

async function checkRegistryItems({ registry }) {
  for (const item of registry.items) {
    if (item.type !== "registry:ui") continue;
    const vars = item.cssVars ?? {};
    for (const [bucket, values] of Object.entries(vars)) {
      for (const name of Object.keys(values)) {
        const bare = name.replace(/^color-/, "");
        if (standardNames.has(bare)) {
          fail(`${item.name} declara el token estándar ${name} en cssVars.${bucket}`);
        }
        if (bucket !== "theme" && !name.startsWith("mt-")) {
          fail(`${item.name} declara ${name} sin prefijo mt-`);
        }
        if (bucket === "theme" && !name.startsWith("animate-mt-")) {
          fail(`${item.name} declara cssVars.theme.${name}; solo se admiten animate-mt-*`);
        }
      }
    }
    const keyframes = [];
    for (const selector of Object.keys(item.css ?? {})) {
      const match = /^@keyframes (mt-[a-z0-9-]+)$/.exec(selector);
      if (!match) fail(`${item.name} declara css.${selector}; solo se admiten @keyframes mt-*`);
      else keyframes.push(match[1]);
    }
    const animationVars = Object.entries(item.cssVars?.theme ?? {});
    for (const [name, value] of animationVars) {
      if (!keyframes.includes(String(value).split(" ")[0])) {
        fail(`${item.name}: ${name} referencia keyframes que el item no define`);
      }
    }
    for (const file of item.files ?? []) {
      const source = await readFile(path.join(root, file.path), "utf8");
      for (const used of source.matchAll(/animate-(mt-[a-z0-9-]+)/g)) {
        if (!animationVars.some(([name]) => name === `animate-${used[1]}`)) {
          fail(`${file.path} usa animate-${used[1]} sin declararla en cssVars.theme de ${item.name}`);
        }
      }
      for (const line of source.match(/[^\s"]*animate-mt-[^\s"]*/g) ?? []) {
        if (!line.startsWith("motion-safe:")) fail(`${file.path}: ${line} debe ir con motion-safe:`);
      }
      if (/tw-animate|animate-in|animate-out|framer-motion/.test(source)) {
        fail(`${file.path} depende de una librería de animación`);
      }
      if (/\bdark:/.test(source)) fail(`${file.path} usa dark:; debe depender solo de variables`);
      if (/next-themes|theme-provider/.test(source)) fail(`${file.path} depende del ThemeProvider`);
      if (/ring-\[|ring-ring\/|shadow-\[/.test(source)) fail(`${file.path} usa un indicador de foco o sombra arbitrarios`);
    }
  }
}

function printReport() {
  for (const mode of ["light", "dark"]) {
    console.log(`\n== ${mode} ==`);
    for (const row of rows.filter((entry) => entry.mode === mode)) {
      const status = row.min === 0 ? "info" : row.value >= row.min ? "ok  " : "FALLA";
      console.log(`${status} ${row.value.toFixed(2).padStart(6)}:1  ${row.label}`);
    }
  }
}

try {
  const source = await loadTheme();
  checkStructure(source);
  checkContrast("light", source.light);
  checkContrast("dark", source.dark);
  await checkGenerated(source);
  await checkRegistryItems(source);
} catch (error) {
  fail(error instanceof Error ? error.message : String(error));
}

if (showReport) printReport();

if (failures.length > 0) {
  console.error(`[test:theme] FALLÓ (${failures.length})`);
  for (const message of failures) console.error(` - ${message}`);
  process.exit(1);
}
console.log(`[test:theme] OK (${rows.length} comprobaciones de contraste)`);
