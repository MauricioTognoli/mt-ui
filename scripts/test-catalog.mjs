import { mkdtemp, mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

import { writeFilesAtomically } from "./lib/atomic.mjs";
import {
  CatalogValidationError,
  draftsEnabled,
  examplesPath,
  loadSources,
  manifestPath,
  publicOutputDir,
  publicRegistryPath,
  renderGenerated,
  resolveCatalog,
  root,
  validateSources,
} from "./lib/catalog.mjs";
import { buildPublicRegistry, pruneStalePublicFiles, publicHomepage, publicRegistryUrl } from "./lib/public-registry.mjs";
import { componentStyles, loadTheme, renderThemeCss } from "./lib/theme.mjs";

const [nodeMajor, nodeMinor] = process.versions.node.split(".").map(Number);
if (nodeMajor < 22 || (nodeMajor === 22 && nodeMinor < 18)) {
  console.error(`[test:catalog] requiere Node 22.18 o superior (importa módulos .ts con la eliminación de tipos de Node); versión actual: ${process.versions.node}`);
  process.exit(1);
}

const production = process.argv.includes("--no-drafts");
const failures = [];
let checks = 0;

function fail(message) {
  failures.push(message);
}

function check(condition, message) {
  checks += 1;
  if (!condition) fail(message);
}

async function readOrNull(file) {
  try {
    return await readFile(file, "utf8");
  } catch {
    return null;
  }
}

const now = new Date("2026-12-10T12:00:00Z");

function expectCodes(label, sources, codes, options = {}) {
  const { errors } = validateSources(sources, { now, ...options });
  const found = new Set(errors.map((error) => error.code));
  for (const code of codes) {
    check(found.has(code), `${label}: se esperaba el error ${code}; se obtuvo ${[...found].join(", ") || "ninguno"}`);
  }
  if (codes.length === 0) {
    check(errors.length === 0, `${label}: no debía haber errores: ${errors.map((error) => error.message).join("; ")}`);
  }
}

function registryItem(sources, id) {
  return sources.registry.items.find((item) => item.name === id);
}

function fixtureSources() {
  const entry = (category, related) => ({
    status: "published",
    category,
    tags: ["sample"],
    publishedAt: "2026-12-01",
    featured: false,
    defaultExample: "default",
    examples: [{ id: "default", title: "Default" }],
    related,
  });
  return {
    registry: {
      name: "fixture",
      homepage: "http://localhost:3000",
      items: [
        {
          name: "mt-button",
          type: "registry:ui",
          title: "MT Button",
          description: "A button.",
          dependencies: ["class-variance-authority"],
          registryDependencies: ["utils"],
          files: [{ path: "src/registry/mt-ui/mt-button.tsx", type: "registry:ui" }],
        },
        {
          name: "mt-dialog",
          type: "registry:ui",
          title: "MT Dialog",
          description: "A dialog.",
          dependencies: ["@radix-ui/react-dialog"],
          registryDependencies: ["utils"],
          cssVars: { theme: { "animate-mt-dialog-in": "mt-dialog-in 200ms" } },
          css: { "@keyframes mt-dialog-in": { from: { opacity: "0" }, to: { opacity: "1" } } },
          files: [{ path: "src/registry/mt-ui/mt-dialog.tsx", type: "registry:ui" }],
        },
        { name: "mt-theme", type: "registry:theme", title: "MT Theme", description: "A theme.", cssVars: { theme: {}, light: {}, dark: {} } },
      ],
    },
    categories: [
      { id: "forms", title: "Forms", description: "Forms.", order: 1 },
      { id: "layout", title: "Layout", description: "Layout.", order: 2 },
      { id: "overlays", title: "Overlays", description: "Overlays.", order: 3 },
    ],
    entries: {
      "mt-button": { raw: entry("forms", ["mt-dialog"]), exampleFiles: ["default.tsx"] },
      "mt-dialog": { raw: entry("overlays", ["mt-button"]), exampleFiles: ["default.tsx"] },
    },
    files: {
      "src/registry/mt-ui/mt-button.tsx": 'import { cva } from "class-variance-authority";\nimport { cn } from "@/lib/utils";\n',
      "src/registry/mt-ui/mt-dialog.tsx": 'import * as Dialog from "@radix-ui/react-dialog";\nimport { cn } from "@/lib/utils";\n',
    },
    problems: [],
  };
}

function negativeCases(base) {
  const variant = (mutate) => {
    const copy = structuredClone(base);
    mutate(copy);
    return copy;
  };
  const entry = (sources, id) => sources.entries[id].raw;
  const validEntry = () => ({
    status: "published",
    category: "forms",
    publishedAt: "2026-12-01",
    defaultExample: "default",
    examples: [{ id: "default", title: "Default" }],
  });

  expectCodes("línea base", base, []);

  expectCodes("registry con nombre duplicado", variant((s) => s.registry.items.push(structuredClone(registryItem(s, "mt-button")))), ["duplicate-registry-name"]);
  expectCodes("slug duplicado", variant((s) => (entry(s, "mt-dialog").slug = "button")), ["duplicate-slug"]);
  expectCodes("slug inválido", variant((s) => (entry(s, "mt-dialog").slug = "Not Kebab")), ["invalid-slug"]);
  expectCodes("categoría inexistente", variant((s) => (entry(s, "mt-button").category = "nope")), ["unknown-category"]);
  expectCodes("categoría secundaria inexistente", variant((s) => (entry(s, "mt-button").categories = ["nope"])), ["unknown-category"]);
  expectCodes("categoría principal repetida entre las secundarias", variant((s) => (entry(s, "mt-button").categories = ["forms"])), ["repeated-category"]);
  expectCodes("categorías secundarias repetidas", variant((s) => (entry(s, "mt-button").categories = ["layout", "layout"])), ["repeated-category"]);
  expectCodes("categoría duplicada en categories.json", variant((s) => s.categories.push({ ...s.categories[0], order: 99 })), ["duplicate-category"]);
  expectCodes("archivo fuente inexistente", variant((s) => (s.files["src/registry/mt-ui/mt-button.tsx"] = null)), ["missing-source-file"]);
  expectCodes("ejemplo declarado sin archivo", variant((s) => entry(s, "mt-button").examples.push({ id: "ghost", title: "Ghost" })), ["missing-example-file"]);
  expectCodes("ejemplo principal inexistente", variant((s) => (entry(s, "mt-button").defaultExample = "ghost")), ["unknown-default-example"]);
  expectCodes("ejemplo principal ausente en un item público", variant((s) => delete entry(s, "mt-button").defaultExample), ["missing-default-example"]);
  expectCodes("item público sin ejemplos", variant((s) => (entry(s, "mt-button").examples = [])), ["missing-examples"]);
  expectCodes("ejemplos duplicados", variant((s) => entry(s, "mt-button").examples.push({ id: "default", title: "Again" })), ["duplicate-example"]);
  expectCodes("id de ejemplo inválido", variant((s) => (entry(s, "mt-button").examples[0].id = "Default")), ["invalid-example-id"]);
  expectCodes("publicado sin fecha (aún sin lanzamiento público)", variant((s) => delete entry(s, "mt-button").publishedAt), []);
  {
    const undated = variant((s) => delete entry(s, "mt-button").publishedAt);
    check(validateSources(undated, { now }).warnings.some((warning) => warning.code === "missing-published-date"), "un item público sin publishedAt debe generar un aviso");
    const item = resolveCatalog(undated, { now }).manifest.items.find((candidate) => candidate.id === "mt-button");
    check(item.publishedAt === undefined && !("publishedAt" in item), "sin publishedAt el manifiesto no inventa una fecha");
  }
  expectCodes("fecha imposible", variant((s) => (entry(s, "mt-button").publishedAt = "2026-02-30")), ["invalid-published-date"]);
  expectCodes("fecha con formato inválido", variant((s) => (entry(s, "mt-button").publishedAt = "06/12/2026")), ["invalid-published-date"]);
  expectCodes("fecha futura en un item público", variant((s) => (entry(s, "mt-button").publishedAt = "2026-12-11")), ["future-published-date"]);
  expectCodes("fecha futura en un item experimental", variant((s) => {
    entry(s, "mt-button").status = "experimental";
    entry(s, "mt-button").publishedAt = "2099-01-01";
  }), ["future-published-date"]);
  expectCodes("borrador con fecha futura", variant((s) => {
    entry(s, "mt-button").status = "draft";
    entry(s, "mt-button").publishedAt = "2099-01-01";
    entry(s, "mt-dialog").related = [];
  }), []);
  expectCodes("borrador sin ejemplo principal ni fecha", variant((s) => {
    const draft = entry(s, "mt-button");
    draft.status = "draft";
    delete draft.defaultExample;
    delete draft.publishedAt;
    entry(s, "mt-dialog").related = [];
  }), []);
  expectCodes("etiqueta fuera de kebab-case", variant((s) => (entry(s, "mt-button").tags = ["Not Kebab"])), ["invalid-tag"]);
  expectCodes("etiquetas duplicadas", variant((s) => (entry(s, "mt-button").tags = ["a", "a"])), ["duplicate-tag"]);
  expectCodes("estado inválido", variant((s) => (entry(s, "mt-button").status = "deprecated")), ["invalid-status"]);
  expectCodes("campo desconocido", variant((s) => (entry(s, "mt-button").aliases = ["x"])), ["unknown-field"]);
  expectCodes("campo con tipo incorrecto", variant((s) => (entry(s, "mt-button").featured = "yes")), ["invalid-field"]);
  expectCodes("falta item.json", variant((s) => delete s.entries["mt-button"]), ["missing-entry"]);
  expectCodes("carpeta de catálogo huérfana", variant((s) => (s.entries["mt-ghost"] = { raw: validEntry(), exampleFiles: ["default.tsx"] })), ["orphan-entry"]);
  expectCodes("entrada para un tipo fuera del catálogo", variant((s) => (s.entries["mt-theme"] = { raw: validEntry(), exampleFiles: ["default.tsx"] })), ["entry-for-non-catalog-type"]);
  expectCodes("JSON ilegible", variant((s) => s.problems.push({ code: "invalid-json", item: "mt-button", message: "no es JSON válido" })), ["invalid-json"]);
  expectCodes("dependencia circular", variant((s) => {
    registryItem(s, "mt-button").registryDependencies.push("mt-dialog");
    registryItem(s, "mt-dialog").registryDependencies.push("mt-button");
  }), ["circular-dependency"]);
  expectCodes("dependencia de sí mismo", variant((s) => registryItem(s, "mt-button").registryDependencies.push("mt-button")), ["circular-dependency"]);
  expectCodes("dependencia de un borrador desde un item público", variant((s) => {
    entry(s, "mt-dialog").status = "draft";
    registryItem(s, "mt-button").registryDependencies.push("mt-dialog");
  }), ["public-depends-on-draft"]);
  expectCodes("referencia editorial a un borrador desde un item público", variant((s) => (entry(s, "mt-dialog").status = "draft")), ["public-references-draft"]);
  expectCodes("related inexistente", variant((s) => (entry(s, "mt-button").related = ["mt-ghost"])), ["unknown-related"]);
  expectCodes("related hacia sí mismo", variant((s) => (entry(s, "mt-button").related = ["mt-button"])), ["self-related"]);
  expectCodes("related hacia un item fuera del catálogo", variant((s) => (entry(s, "mt-button").related = ["mt-theme"])), ["unknown-related"]);
  expectCodes("dependencia local inexistente", variant((s) => registryItem(s, "mt-button").registryDependencies.push("mt-ghost")), ["unknown-dependency"]);
  expectCodes("referencia remota no admitida", variant((s) => registryItem(s, "mt-button").registryDependencies.push("https://example.invalid/r/x.json")), ["unsupported-dependency"]);
  expectCodes("referencia con namespace no admitida", variant((s) => registryItem(s, "mt-button").registryDependencies.push("@acme/x")), ["unsupported-dependency"]);
  expectCodes("dependencia externa sin declarar", variant((s) => (registryItem(s, "mt-dialog").dependencies = [])), ["undeclared-external-dependency"]);
  expectCodes("utils sin declarar", variant((s) => (registryItem(s, "mt-button").registryDependencies = [])), ["undeclared-shadcn-dependency"]);
  const importLine = (spec) => `\nimport { Button } from "${spec}";\n`;
  const dialogImports = (extra) => (s) => {
    s.files["src/registry/mt-ui/mt-dialog.tsx"] += extra;
  };
  expectCodes("import relativo a otro item sin declarar", variant(dialogImports(importLine("./mt-button"))), ["undeclared-local-dependency"]);
  expectCodes("import con alias de consumidora a otro item sin declarar", variant(dialogImports(importLine("@/components/ui/mt-button"))), ["undeclared-local-dependency"]);
  expectCodes("import relativo declarado", variant((s) => {
    dialogImports(importLine("./mt-button"))(s);
    registryItem(s, "mt-dialog").registryDependencies.push("mt-button");
  }), []);
  expectCodes("import con alias @/registry no admitido", variant(dialogImports(importLine("@/registry/mt-ui/mt-button"))), ["unsupported-import"]);
  expectCodes("item de varios archivos sin target", variant((s) => {
    s.files["src/registry/mt-ui/extra.tsx"] = "export const extra = 1;\n";
    registryItem(s, "mt-button").files.push({ path: "src/registry/mt-ui/extra.tsx", type: "registry:ui" });
  }), ["missing-target"]);
  expectCodes("item de varios archivos con target", variant((s) => {
    const files = registryItem(s, "mt-button").files;
    files[0].target = "components/ui/mt-button/index.tsx";
    s.files["src/registry/mt-ui/extra.tsx"] = "export const extra = 1;\n";
    files.push({ path: "src/registry/mt-ui/extra.tsx", type: "registry:ui", target: "components/ui/mt-button/parts.tsx" });
  }), []);
  expectCodes("item sin título en el registry", variant((s) => delete registryItem(s, "mt-button").title), ["missing-registry-field"]);
  expectCodes("tema sin entrada de catálogo", variant(() => {}), []);
  expectCodes("bloque con slug propio dentro de otro tipo", variant((s) => {
    registryItem(s, "mt-dialog").type = "registry:block";
    entry(s, "mt-dialog").slug = "button";
  }), []);
}

function manifestCases(base) {
  const variant = (mutate) => {
    const copy = structuredClone(base);
    mutate(copy);
    return copy;
  };

  const published = resolveCatalog(base, { now }).manifest;
  check(published.includesDrafts === false, "el manifiesto de producción no debe declarar borradores");
  check(published.items.map((item) => item.id).join() === "mt-button,mt-dialog", "el manifiesto debe listar mt-button y mt-dialog en orden");
  const button = published.items.find((item) => item.id === "mt-button");
  check(button.slug === "button" && button.kind === "component", "el slug se deriva sin el prefijo mt- y el tipo es component");
  check(button.title === "MT Button" && button.dependencies.shadcn.join() === "utils", "título y dependencias se derivan del registry");
  check(button.dependencies.external.join() === "class-variance-authority" && button.dependencies.local.length === 0, "las dependencias externas se separan de las locales");
  check(button.files[0].path === "src/registry/mt-ui/mt-button.tsx" && button.files[0].type === "registry:ui", "los archivos conservan ruta y tipo");
  const dialog = published.items.find((item) => item.id === "mt-dialog");
  check(dialog.traits.animated && dialog.traits.customCss && !dialog.traits.multiFile, "los rasgos técnicos de mt-dialog se derivan del registry");
  check(!button.traits.animated && !button.traits.customCss, "mt-button no tiene rasgos de animación ni CSS propio");

  const first = renderGenerated(resolveCatalog(base, { now }).manifest);
  const second = renderGenerated(resolveCatalog(structuredClone(base), { now }).manifest);
  check(JSON.stringify(first) === JSON.stringify(second), "dos generaciones consecutivas deben ser idénticas");
  check(!JSON.stringify(first).includes("\\r"), "la salida generada debe usar saltos de línea LF");

  const withDraft = variant((s) => {
    s.entries["mt-dialog"].raw.status = "draft";
    s.entries["mt-button"].raw.related = [];
  });
  const production = resolveCatalog(withDraft, { now }).manifest;
  check(production.items.map((item) => item.id).join() === "mt-button", "el manifiesto de producción excluye los borradores");
  const generated = Object.values(renderGenerated(production)).join("\n");
  check(!generated.includes("mt-dialog"), "los archivos generados de producción no deben nombrar un borrador");
  const development = resolveCatalog(withDraft, { includeDrafts: true, now }).manifest;
  check(development.includesDrafts === true && development.items.length === 2, "el modo con borradores incluye el borrador");
  check(development.items.find((item) => item.id === "mt-dialog").status === "draft", "el borrador conserva su estado");

  const experimental = variant((s) => (s.entries["mt-dialog"].raw.status = "experimental"));
  check(resolveCatalog(experimental, { now }).manifest.items.some((item) => item.id === "mt-dialog"), "experimental es público y entra en el manifiesto de producción");

  let thrown;
  try {
    resolveCatalog(variant((s) => (s.entries["mt-button"].raw.category = "nope")), { now });
  } catch (error) {
    thrown = error;
  }
  check(thrown instanceof CatalogValidationError && thrown.errors[0].code === "unknown-category", "los datos inválidos deben impedir la generación con errores descriptivos");

  return withDraft;
}

async function publicRegistryCases(base, withDraft) {
  const draftRegistry = buildPublicRegistry(base.registry, withDraft, { homepage: "/" });
  check(!draftRegistry.items.some((item) => item.name === "mt-dialog"), "el registry público excluye los borradores");
  check(draftRegistry.items.some((item) => item.name === "mt-theme"), "el registry público conserva los items fuera del catálogo");
  check(!JSON.stringify(draftRegistry).includes("mt-dialog-in"), "el registry público no contiene el CSS de un borrador");
  check(base.registry.items.some((item) => item.name === "mt-dialog"), "el registry fuente no se modifica");
  check(draftRegistry.homepage === "/", "el homepage público se define por configuración");
  check(publicHomepage({}) === "/" && publicHomepage({ MT_UI_SITE_URL: "https://example.test" }) === "https://example.test", "el homepage público sale de MT_UI_SITE_URL");
  check(publicHomepage({ MT_UI_SITE_URL: "https://example.test/" }) === "https://example.test", "el origen se normaliza sin barra final");
  check(publicRegistryUrl({}) === undefined, "sin variables no hay URL base del registry");
  check(publicRegistryUrl({ MT_UI_SITE_URL: "https://example.test" }) === "https://example.test/r", "la URL del registry se deriva del sitio");
  check(publicRegistryUrl({ MT_UI_SITE_URL: "https://a.test", MT_UI_REGISTRY_URL: "https://b.test/r/" }) === "https://b.test/r", "MT_UI_REGISTRY_URL tiene prioridad");
  for (const bad of ["not a url", "ftp://example.test"]) {
    let rejected = false;
    try {
      publicHomepage({ MT_UI_SITE_URL: bad });
    } catch {
      rejected = true;
    }
    check(rejected, `MT_UI_SITE_URL inválida debe rechazarse: ${bad}`);
  }
  const withLocal = structuredClone(base);
  withLocal.registry.items.find((item) => item.name === "mt-dialog").registryDependencies.push("mt-button");
  const linked = buildPublicRegistry(withLocal.registry, withLocal, { registryUrl: "http://127.0.0.1:41234/r/" });
  check(linked.items.find((item) => item.name === "mt-dialog").registryDependencies.join() === "utils,http://127.0.0.1:41234/r/mt-button.json", "las dependencias entre items propios pasan a URLs absolutas configurables");
  let missingBase = false;
  try {
    buildPublicRegistry(withLocal.registry, withLocal, {});
  } catch {
    missingBase = true;
  }
  check(missingBase, "sin URL base, una dependencia entre items propios debe fallar");

  const theme = await loadTheme({ includeDrafts: true });
  const visible = { ...base.registry, items: draftRegistry.items };
  const cssWithDraft = renderThemeCss({ ...theme, visibleRegistry: base.registry });
  const cssProduction = renderThemeCss({ ...theme, visibleRegistry: visible });
  check(cssWithDraft.includes("@keyframes mt-dialog-in"), "el CSS con borradores incluye sus animaciones");
  check(!cssProduction.includes("mt-dialog-in"), "el CSS de producción no incluye animaciones de borradores");
  check(Object.keys(componentStyles(visible).theme).length === 0, "sin items animados públicos no hay variables animate-mt-*");

  const dir = await mkdtemp(path.join(os.tmpdir(), "mt-ui-prune-"));
  try {
    for (const name of ["registry", "mt-button", "mt-dialog", "mt-retired", "mt-theme", "unrelated", "mt-other-registry"]) {
      await writeFile(path.join(dir, `${name}.json`), "{}");
    }
    await writeFile(path.join(dir, "notes.txt"), "keep");
    const removed = await pruneStalePublicFiles({
      outputDir: dir,
      keep: new Set(["mt-button", "mt-theme"]),
      known: new Set(["mt-button", "mt-dialog", "mt-theme", "mt-retired"]),
    });
    const left = (await readdir(dir)).sort();
    check(removed.sort().join() === "mt-dialog.json,mt-retired.json", `la limpieza debe eliminar solo items conocidos y retirados: ${removed.join()}`);
    check(left.join() === "mt-button.json,mt-other-registry.json,mt-theme.json,notes.txt,registry.json,unrelated.json", `la limpieza no debe tocar archivos ajenos: ${left.join()}`);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

async function filesystemCases() {
  const dir = await mkdtemp(path.join(os.tmpdir(), "mt-ui-catalog-"));
  try {
    const itemsRoot = path.join(dir, "items");
    await mkdir(path.join(itemsRoot, "mt-one", "examples"), { recursive: true });
    await mkdir(path.join(itemsRoot, "mt-broken"), { recursive: true });
    await mkdir(path.join(itemsRoot, "mt-empty"), { recursive: true });
    await writeFile(path.join(itemsRoot, "mt-one", "item.json"), JSON.stringify({ status: "draft", category: "forms", examples: [] }));
    await writeFile(path.join(itemsRoot, "mt-one", "examples", "default.tsx"), "export default function X() { return null; }\n");
    await writeFile(path.join(itemsRoot, "mt-broken", "item.json"), "{ not json");
    await writeFile(path.join(dir, "registry.json"), JSON.stringify({ items: [] }));
    await writeFile(path.join(dir, "categories.json"), "[]");
    const sources = await loadSources({ registryFile: path.join(dir, "registry.json"), categoriesFile: path.join(dir, "categories.json"), itemsRoot, baseDir: dir });
    const codes = sources.problems.map((problem) => `${problem.code}:${problem.item}`).sort();
    check(codes.join() === "invalid-json:mt-broken,missing-file:mt-empty", `el cargador debe informar JSON inválido y archivos faltantes: ${codes.join()}`);
    check(sources.entries["mt-one"].exampleFiles.join() === "default.tsx", "el cargador lista los archivos de ejemplos");

    const first = path.join(dir, "out", "a.ts");
    const second = path.join(dir, "out", "blocked", "b.ts");
    await mkdir(second, { recursive: true });
    await writeFile(first, "old");
    let failed = false;
    try {
      await writeFilesAtomically({ [first]: "new", [second]: "new" });
    } catch {
      failed = true;
    }
    check(failed, "escribir sobre un destino inválido debe fallar");
    check((await readFile(first, "utf8")) === "old", "un fallo no debe dejar la generación parcialmente escrita");
    check((await readdir(path.dirname(first))).every((name) => !name.endsWith(".tmp")), "un fallo no debe dejar temporales");

    const unchanged = await writeFilesAtomically({ [first]: "old" });
    check(unchanged.length === 0, "no se reescriben archivos sin cambios");
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

async function isNewCases() {
  const { isNewItem, NEW_ITEM_WINDOW_DAYS, parseCatalogDate } = await import(pathToFileURL(path.join(root, "src", "catalog", "lib", "is-new.ts")).href);
  const at = (value) => new Date(`${value}T15:30:00Z`);
  check(NEW_ITEM_WINDOW_DAYS === 30, "la ventana de novedad es de 30 días");
  check(isNewItem("2026-12-06", at("2026-12-06")) === true, "publicado hoy es nuevo");
  check(isNewItem("2026-12-06", at("2027-01-04")) === true, "a los 29 días sigue siendo nuevo");
  check(isNewItem("2026-12-06", at("2027-01-05")) === false, "a los 30 días deja de ser nuevo");
  check(isNewItem("2026-12-06", at("2026-12-05")) === false, "una fecha futura no es nueva");
  check(isNewItem(undefined, at("2026-12-06")) === false, "sin fecha no es nuevo");
  check(isNewItem("2026-12-06", at("2026-12-10"), 3) === false && isNewItem("2026-12-06", at("2026-12-08"), 3) === true, "la ventana es configurable");
  check(isNewItem("2026-12-06", new Date("2026-12-06T23:59:59Z")) === true, "el cálculo usa días UTC y no la hora");
  check(parseCatalogDate("2026-02-30") === null && parseCatalogDate("2026-12-06") !== null && parseCatalogDate("2026-1-6") === null, "las fechas se validan como calendario real");
  const { parseIsoDate } = await import("./lib/catalog.mjs");
  for (const sample of ["2026-12-06", "2026-02-30", "2024-02-29", "2025-02-29", "2026-13-01", "abc"]) {
    check(parseIsoDate(sample) === parseCatalogDate(sample), `parseIsoDate y parseCatalogDate coinciden en ${sample}`);
  }
}

async function importSource(...segments) {
  return import(pathToFileURL(path.join(root, ...segments)).href);
}

async function routingCases() {
  const select = await importSource("src", "catalog", "lib", "select.ts");
  const routes = await importSource("src", "catalog", "lib", "routes.ts");
  const metadata = await importSource("src", "catalog", "lib", "metadata.ts");
  const siteUrl = await importSource("src", "lib", "site-url.ts");

  const categories = [
    { id: "overlays", title: "Overlays", description: "", order: 4 },
    { id: "forms", title: "Forms", description: "", order: 1 },
    { id: "layout", title: "Layout", description: "", order: 3 },
  ];
  const make = (id, kind, title, category, extra = {}) => ({
    id,
    kind,
    slug: id.replace(/^mt-/, ""),
    status: "published",
    title,
    description: `${title} description`,
    category,
    categories: [],
    tags: [],
    featured: false,
    related: [],
    examples: [],
    ...extra,
  });
  const items = [
    make("mt-dialog", "component", "MT Dialog", "overlays", { categories: ["forms"] }),
    make("mt-input", "component", "MT Input", "forms", { publishedAt: "2030-01-01" }),
    make("mt-button", "component", "MT Button", "forms"),
    make("mt-alpha", "component", "MT Alpha", "forms", { title: "MT Button" }),
    make("mt-hero", "block", "MT Hero", "layout", { featured: true }),
    make("mt-footer", "block", "MT Footer", "layout"),
    make("mt-draft", "component", "MT Draft", "forms", { status: "draft" }),
  ];
  const components = items.filter((item) => item.kind === "component" && item.status !== "draft");

  check(select.displayTitle({ title: "MT Button" }) === "Button", "displayTitle debe quitar el prefijo MT");
  check(select.displayTitle({ title: "Button" }) === "Button", "displayTitle no debe tocar títulos sin prefijo");
  check(select.displayTitle({ title: "MTX Panel" }) === "MTX Panel", "displayTitle solo quita 'MT ' completo");

  check(select.isVisible({ status: "draft" }, false) === false, "un borrador no es visible sin includeDrafts");
  check(select.isVisible({ status: "draft" }, true) === true, "un borrador es visible con includeDrafts");
  check(["published", "experimental"].every((status) => select.isVisible({ status }, false)), "published y experimental son visibles");

  const sorted = select.sortItems(components, categories);
  check(sorted.map((item) => item.id).join() === "mt-alpha,mt-button,mt-input,mt-dialog", `orden inesperado: ${sorted.map((item) => item.id)}`);
  check(components[0].id === "mt-dialog", "sortItems no debe mutar la entrada");
  const unknownCategory = select.sortItems([make("mt-z", "component", "MT Z", "nope"), make("mt-a", "component", "MT A", "overlays")], categories);
  check(unknownCategory[0].id === "mt-a", "una categoría desconocida va al final");
  const reversed = select.sortItems([...components].reverse(), categories);
  check(reversed.map((item) => item.id).join() === sorted.map((item) => item.id).join(), "el orden no depende del orden de entrada ni de publishedAt");

  check(select.itemCategoryIds({ category: "forms", categories: ["forms", "layout"] }).join() === "forms,layout", "itemCategoryIds no debe duplicar la principal");
  check(select.categoriesWithItems(components, categories).map((category) => category.id).join() === "forms,overlays", "categoriesWithItems: solo con contenido y por orden");
  check(select.categoriesWithItems([], categories).length === 0, "sin items no hay categorías");
  check(select.categoriesWithItems([make("mt-x", "component", "MT X", "overlays", { categories: ["layout"] })], categories).map((category) => category.id).join() === "layout,overlays", "las categorías secundarias cuentan como contenido");

  check(select.filterByCategory(components, "forms").map((item) => item.id).sort().join() === "mt-alpha,mt-button,mt-dialog,mt-input", "filtrar incluye principal y secundaria");
  check(select.filterByCategory(components, "overlays").length === 1, "filtrar por una categoría principal");
  check(select.filterByCategory(components, "nope").length === 0, "una categoría inexistente no devuelve nada");
  const twice = make("mt-dup", "component", "MT Dup", "forms", { categories: ["forms", "forms"] });
  check(select.filterByCategory([twice], "forms").length === 1, "un item no se duplica en los resultados");

  check(select.findItem(items, "component", "hero") === undefined, "un slug de bloque no resuelve como componente");
  check(select.findItem(items, "block", "hero")?.id === "mt-hero", "findItem por tipo y slug");
  check(select.findItem(items, "block", "button") === undefined, "un slug de componente no resuelve como bloque");

  const related = select.resolveRelated({ related: ["mt-input", "mt-missing", "mt-button"] }, components);
  check(related.map((item) => item.id).join() === "mt-input,mt-button", "related conserva el orden y descarta lo que no es público");

  const blocks = select.sortItems(items.filter((item) => item.kind === "block"), categories);
  check(select.adjacentItems(sorted[0], sorted).previous === undefined, "el primero no tiene anterior");
  check(select.adjacentItems(sorted[0], sorted).next?.id === sorted[1].id, "el primero tiene siguiente");
  check(select.adjacentItems(sorted.at(-1), sorted).next === undefined, "el último no tiene siguiente");
  const middle = select.adjacentItems(sorted[1], [...sorted, ...blocks]);
  check(middle.previous?.id === sorted[0].id && middle.next?.id === sorted[2].id, "anterior y siguiente dentro del mismo tipo");
  check(select.adjacentItems(blocks.at(-1), [...sorted, ...blocks]).next === undefined, "no cruza de tipo al final");
  check(select.adjacentItems(blocks[0], [...sorted, ...blocks]).previous === undefined, "no cruza de tipo al inicio");
  check(Object.keys(select.adjacentItems(make("mt-ghost", "component", "MT Ghost", "forms"), sorted)).length === 0, "un item ausente no tiene vecinos");
  check(select.featuredItems(items).map((item) => item.id).join() === "mt-hero", "featuredItems");

  check(routes.itemHref(items[0]) === "/components/dialog", "itemHref de un componente");
  check(routes.itemHref(items[4]) === "/blocks/hero", "itemHref de un bloque");
  check(routes.listHref("component") === "/components", "listHref sin filtro");
  check(routes.listHref("block", "data-display") === "/blocks?category=data-display", "listHref con filtro");
  check(routes.listHref("component", "a b") === "/components?category=a%20b", "listHref codifica la categoría");

  check(siteUrl.resolveSiteUrl(undefined) === undefined, "sin dominio no hay URL");
  check(siteUrl.resolveSiteUrl("   ") === undefined, "un dominio vacío no cuenta");
  check(siteUrl.resolveSiteUrl("https://ui.example.test/") === "https://ui.example.test", "se quita la barra final");
  check(siteUrl.resolveSiteUrl("http://127.0.0.1:43210") === "http://127.0.0.1:43210", "acepta un puerto dinámico");
  for (const invalid of ["ui.example.test", "ftp://ui.example.test", "not a url"]) {
    let rejected = false;
    try {
      siteUrl.resolveSiteUrl(invalid);
    } catch {
      rejected = true;
    }
    check(rejected, `debe rechazar ${invalid}`);
  }

  const item = items[2];
  const plain = metadata.itemMetadata(item, undefined);
  check(plain.title === "Button" && plain.description === item.description, "metadatos: título y descripción del catálogo");
  check(plain.alternates === undefined && plain.openGraph?.url === undefined, "sin dominio no hay canónica ni og:url");
  check(plain.openGraph?.title === "Button | MT UI" && plain.openGraph?.siteName === "MT UI", "Open Graph básico");
  check(!JSON.stringify(plain).match(/localhost|127\.0\.0\.1|http/), "sin dominio no hay URLs absolutas");
  const absolute = metadata.itemMetadata(item, "https://ui.example.test");
  check(absolute.alternates?.canonical === "https://ui.example.test/components/button", "canónica con dominio configurado");
  check(absolute.openGraph?.url === "https://ui.example.test/components/button", "og:url con dominio configurado");
  const override = metadata.itemMetadata({ ...item, seo: { title: "Custom title", description: "Custom description" } }, undefined);
  check(override.title === "Custom title" && override.description === "Custom description" && override.openGraph?.title === "Custom title | MT UI", "los overrides editoriales mandan");
  const list = metadata.listMetadata("block", "https://ui.example.test");
  check(list.title === "Blocks" && list.alternates?.canonical === "https://ui.example.test/blocks", "metadatos del listado");
  check(metadata.listMetadata("component", undefined).title === "Components", "título del listado de componentes");
}

async function artifactCases(base) {
  const includeDrafts = draftsEnabled();
  const { manifest } = resolveCatalog(base, { includeDrafts });
  const expected = renderGenerated(manifest);
  const manifestText = await readOrNull(manifestPath);
  const examplesText = await readOrNull(examplesPath);
  if (manifestText === null || examplesText === null) {
    fail("Falta el manifiesto generado; ejecutá pnpm catalog:generate");
    return;
  }
  const recorded = /"includesDrafts": (true|false)/.exec(manifestText)?.[1];
  if (production) {
    check(recorded === "false", "el manifiesto de producción no puede incluir borradores; ejecutá pnpm catalog:generate sin MT_UI_DRAFTS");
    check(!draftsEnabled(), "la comprobación de producción no admite MT_UI_DRAFTS");
  }
  const mode = recorded === "true" ? resolveCatalog(base, { includeDrafts: true }).manifest : resolveCatalog(base).manifest;
  const expectedForMode = renderGenerated(mode);
  check(manifestText === expectedForMode[manifestPath], "src/catalog/generated/catalog.ts está desactualizado; ejecutá pnpm catalog:generate");
  check(examplesText === expectedForMode[examplesPath], "src/catalog/generated/examples.ts está desactualizado; ejecutá pnpm catalog:generate");
  void expected;

  const drafts = Object.entries(base.entries).filter(([, entry]) => entry.raw?.status === "draft").map(([id]) => id);
  if (recorded === "false") {
    for (const id of drafts) {
      check(!manifestText.includes(`"${id}"`) && !examplesText.includes(id), `el manifiesto de producción expone el borrador ${id}`);
    }
  }
  const css = await readOrNull(path.join(root, "src", "styles", "mt-theme.generated.css"));
  if (css !== null && recorded === "false") {
    for (const id of drafts) {
      for (const selector of Object.keys(base.registry.items.find((item) => item.name === id)?.css ?? {})) {
        check(!css.includes(selector), `el CSS de producción contiene ${selector} del borrador ${id}`);
      }
    }
  }

  const registryText = await readOrNull(publicRegistryPath);
  const outputExists = (await readOrNull(path.join(publicOutputDir, "registry.json"))) !== null;
  if (registryText === null || !outputExists) return;
  const publicNames = JSON.parse(registryText).items.map((item) => item.name).sort();
  const draftNames = new Set(drafts);
  check(!publicNames.some((name) => draftNames.has(name)), "el registry público intermedio contiene un borrador");
  const indexNames = JSON.parse(await readFile(path.join(publicOutputDir, "registry.json"), "utf8")).items.map((item) => item.name).sort();
  check(indexNames.join() === publicNames.join(), `public/r/registry.json no coincide con el registry público: ${indexNames.join()} vs ${publicNames.join()}`);
  for (const name of draftNames) {
    check((await readOrNull(path.join(publicOutputDir, `${name}.json`))) === null, `public/r/${name}.json expone un borrador`);
  }
  for (const name of publicNames) {
    check((await readOrNull(path.join(publicOutputDir, `${name}.json`))) !== null, `falta public/r/${name}.json`);
  }
  const extra = (await readdir(publicOutputDir)).filter((file) => file.endsWith(".json") && file !== "registry.json" && !publicNames.includes(file.slice(0, -5)));
  check(extra.length === 0, `public/r contiene artefactos obsoletos: ${extra.join(", ")}`);
  for (const name of ["registry", ...publicNames]) {
    const text = await readFile(path.join(publicOutputDir, `${name}.json`), "utf8");
    check(!/localhost|127\.0\.0\.1/.test(text), `public/r/${name}.json contiene una URL local`);
    for (const id of draftNames) check(!text.includes(id), `public/r/${name}.json referencia el borrador ${id}`);
  }
}

try {
  const sources = await loadSources();
  const { errors, warnings } = validateSources(sources);
  for (const error of errors) fail(`[${error.code}] ${error.message}`);
  for (const warning of warnings) console.warn(`[test:catalog] aviso [${warning.code}] ${warning.message}`);
  if (errors.length === 0) {
    const fixture = fixtureSources();
    negativeCases(fixture);
    const withDraft = manifestCases(fixture);
    await publicRegistryCases(fixture, withDraft);
    await filesystemCases();
    await isNewCases();
    await routingCases();
    await artifactCases(sources);
  }
} catch (error) {
  fail(error instanceof Error ? (error.stack ?? error.message) : String(error));
}

if (failures.length > 0) {
  console.error(`[test:catalog] FALLÓ (${failures.length})`);
  for (const message of failures) console.error(` - ${message}`);
  process.exit(1);
}
console.log(`[test:catalog] OK (${checks} comprobaciones)`);
