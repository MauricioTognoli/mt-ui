import { readFile } from "node:fs/promises";
import path from "node:path";

import { draftsEnabled, loadSources, publicRegistry } from "./catalog.mjs";
import { root, registryPath } from "./paths.mjs";

export { root, registryPath };
export const generatedCssPath = path.join(root, "src", "styles", "mt-theme.generated.css");
export const themeItemName = "mt-theme";

export const colorTokens = [
  "background",
  "foreground",
  "card",
  "card-foreground",
  "popover",
  "popover-foreground",
  "primary",
  "primary-foreground",
  "secondary",
  "secondary-foreground",
  "muted",
  "muted-foreground",
  "accent",
  "accent-foreground",
  "destructive",
  "destructive-foreground",
  "mt-success",
  "mt-success-foreground",
  "mt-warning",
  "mt-warning-foreground",
  "mt-info",
  "mt-info-foreground",
  "border",
  "input",
  "ring",
];

export const radiusScale = ["xs", "sm", "md", "lg", "xl", "2xl"];

export async function loadRegistry() {
  return JSON.parse(await readFile(registryPath, "utf8"));
}

export async function loadTheme({ includeDrafts = draftsEnabled() } = {}) {
  const registry = await loadRegistry();
  const item = registry.items?.find((entry) => entry.name === themeItemName);
  if (!item) throw new Error(`registry.json no define el item ${themeItemName}`);
  if (item.type !== "registry:theme") {
    throw new Error(`${themeItemName} debe ser de tipo registry:theme`);
  }
  const { theme, light, dark } = item.cssVars ?? {};
  if (!theme || !light || !dark) {
    throw new Error(`${themeItemName} debe definir cssVars.theme, cssVars.light y cssVars.dark`);
  }
  const visibleRegistry = includeDrafts ? registry : publicRegistry(registry, await loadSources());
  return { registry, visibleRegistry, item, theme, light, dark };
}


export function block(selector, entries) {
  const lines = Object.entries(entries).map(([name, value]) => `  --${name}: ${value};`);
  return `${selector} {\n${lines.join("\n")}\n}`;
}

function renderRule(selector, body, depth = 0) {
  const pad = "  ".repeat(depth);
  const lines = Object.entries(body).map(([key, value]) =>
    typeof value === "string" ? `${pad}  ${key}: ${value};` : renderRule(key, value, depth + 1),
  );
  return `${pad}${selector} {\n${lines.join("\n")}\n${pad}}`;
}

export function componentStyles(registry) {
  const theme = {};
  const rules = [];
  for (const item of registry.items) {
    if (item.name === themeItemName) continue;
    for (const [name, value] of Object.entries(item.cssVars?.theme ?? {})) {
      if (name in theme && theme[name] !== value) {
        throw new Error(`${item.name} redefine ${name} con otro valor`);
      }
      theme[name] = value;
    }
    for (const [selector, body] of Object.entries(item.css ?? {})) {
      rules.push(renderRule(selector, body));
    }
  }
  return { theme, rules };
}

export function renderThemeCss({ registry, visibleRegistry = registry, theme, light, dark }) {
  const extra = componentStyles(visibleRegistry);
  const blocks = [
    block(":root", light),
    block(".dark", dark),
    block("@theme inline", { ...theme, ...extra.theme }),
    ...extra.rules,
  ];
  return `${blocks.join("\n\n")}\n`;
}
