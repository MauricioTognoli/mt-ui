import path from "node:path";

import { writeFilesAtomically } from "./lib/atomic.mjs";
import {
  CatalogValidationError,
  draftsEnabled,
  formatProblems,
  loadSources,
  renderGenerated,
  resolveCatalog,
  root,
} from "./lib/catalog.mjs";

try {
  const includeDrafts = draftsEnabled();
  const { manifest, warnings } = resolveCatalog(await loadSources(), { includeDrafts });
  const written = await writeFilesAtomically(renderGenerated(manifest));
  for (const warning of warnings) console.warn(`[catalog:generate] aviso [${warning.code}] ${warning.message}`);
  const mode = includeDrafts ? "con borradores" : "sin borradores";
  const suffix = written.length > 0 ? written.map((file) => path.relative(root, file)).join(", ") : "sin cambios";
  console.log(`[catalog:generate] ${manifest.items.length} items ${mode}: ${suffix}`);
} catch (error) {
  if (error instanceof CatalogValidationError) {
    console.error(`[catalog:generate] FALLÓ (${error.errors.length})\n${formatProblems(error.errors)}`);
  } else {
    console.error(`[catalog:generate] FALLÓ: ${error instanceof Error ? error.message : error}`);
  }
  process.exit(1);
}
