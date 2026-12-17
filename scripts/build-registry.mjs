import { readFile } from "node:fs/promises";
import path from "node:path";

import { writeFilesAtomically } from "./lib/atomic.mjs";
import {
  CatalogValidationError,
  formatProblems,
  loadSources,
  publicOutputDir,
  publicRegistryPath,
  resolveCatalog,
  root,
} from "./lib/catalog.mjs";
import { run } from "./lib/proc.mjs";
import { buildPublicRegistry, publicHomepage, publicRegistryUrl, pruneStalePublicFiles } from "./lib/public-registry.mjs";

function option(name) {
  const index = process.argv.indexOf(name);
  return index >= 0 ? process.argv[index + 1] : undefined;
}

async function previousNames(file) {
  try {
    return JSON.parse(await readFile(file, "utf8")).items.map((item) => item.name);
  } catch {
    return [];
  }
}

try {
  const outputDir = path.resolve(root, option("--output") ?? publicOutputDir);
  const sources = await loadSources();
  resolveCatalog(sources, { includeDrafts: true });

  const previous = [...(await previousNames(publicRegistryPath)), ...(await previousNames(path.join(outputDir, "registry.json")))];
  const registry = buildPublicRegistry(sources.registry, sources, { homepage: publicHomepage(), registryUrl: publicRegistryUrl() });
  await writeFilesAtomically({ [publicRegistryPath]: `${JSON.stringify(registry, null, 2)}\n` });

  const shadcnDir = path.join(root, "node_modules", "shadcn");
  const meta = JSON.parse(await readFile(path.join(shadcnDir, "package.json"), "utf8"));
  const shadcnBin = path.join(shadcnDir, meta.bin.shadcn ?? meta.bin);
  await run(process.execPath, [shadcnBin, "build", publicRegistryPath, "-o", outputDir, "-c", root]);

  const keep = new Set(registry.items.map((item) => item.name));
  const known = new Set([...sources.registry.items.map((item) => item.name), ...previous]);
  const removed = await pruneStalePublicFiles({ outputDir, keep, known });
  const hidden = sources.registry.items.length - registry.items.length;
  console.log(`[registry:build] ${registry.items.length} items públicos, ${hidden} excluidos${removed.length > 0 ? `, eliminados: ${removed.join(", ")}` : ""}`);
} catch (error) {
  if (error instanceof CatalogValidationError) {
    console.error(`[registry:build] FALLÓ (${error.errors.length})\n${formatProblems(error.errors)}`);
  } else {
    console.error(`[registry:build] FALLÓ: ${error instanceof Error ? error.message : error}`);
  }
  process.exit(1);
}
