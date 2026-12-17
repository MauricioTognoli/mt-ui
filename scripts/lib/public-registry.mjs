import { rm, stat } from "node:fs/promises";
import path from "node:path";

import { classifyRegistryDependency, isPubliclyVisible } from "./catalog.mjs";

import { getSiteUrl, getRegistryUrl } from "../../src/lib/site-url.ts";

export function publicHomepage(env = process.env) {
  return getSiteUrl(env) ?? "/";
}

export const publicRegistryUrl = getRegistryUrl;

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
