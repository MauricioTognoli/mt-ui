import { rm, stat } from "node:fs/promises";
import path from "node:path";

import { classifyRegistryDependency, isPubliclyVisible } from "./catalog.mjs";

function normalizedOrigin(name, value) {
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`${name} debe ser una URL absoluta: ${value}`);
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") throw new Error(`${name} debe usar http o https: ${value}`);
  return url.href.replace(/\/+$/, "");
}

export function publicHomepage(env = process.env) {
  return env.MT_UI_SITE_URL ? normalizedOrigin("MT_UI_SITE_URL", env.MT_UI_SITE_URL) : "/";
}

export function publicRegistryUrl(env = process.env) {
  if (env.MT_UI_REGISTRY_URL) return normalizedOrigin("MT_UI_REGISTRY_URL", env.MT_UI_REGISTRY_URL);
  if (env.MT_UI_SITE_URL) return `${publicHomepage(env)}/r`;
  return undefined;
}

export function buildPublicRegistry(registry, sources, { homepage = "/", registryUrl } = {}) {
  const names = new Set(registry.items.map((item) => item.name));
  const base = registryUrl?.replace(/\/+$/, "");
  const items = registry.items
    .filter((item) => isPubliclyVisible(item, sources))
    .map((item) => {
      if (!item.registryDependencies) return item;
      const registryDependencies = item.registryDependencies.map((dependency) => {
        if (classifyRegistryDependency(dependency, names) !== "local") return dependency;
        if (!base) {
          throw new Error(`${item.name} depende de ${dependency}: definí MT_UI_REGISTRY_URL (URL base donde se publica el registry) para generar referencias absolutas`);
        }
        return `${base}/${dependency}.json`;
      });
      return { ...item, registryDependencies };
    });
  return { ...registry, homepage, items };
}

export async function pruneStalePublicFiles({ outputDir, keep, known }) {
  const removed = [];
  for (const name of known) {
    if (keep.has(name) || name === "registry") continue;
    const file = path.join(outputDir, `${name}.json`);
    try {
      await stat(file);
    } catch {
      continue;
    }
    await rm(file, { force: true });
    removed.push(`${name}.json`);
  }
  return removed;
}
