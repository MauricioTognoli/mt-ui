import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

import { registryPath, root } from "./paths.mjs";

export { root };
export const catalogDir = path.join(root, "src", "catalog");
export const itemsDir = path.join(catalogDir, "items");
export const categoriesPath = path.join(catalogDir, "categories.json");
export const generatedDir = path.join(catalogDir, "generated");
export const manifestPath = path.join(generatedDir, "catalog.ts");
export const examplesPath = path.join(generatedDir, "examples.ts");
export const publicRegistryPath = path.join(generatedDir, "registry.public.json");
export const publicOutputDir = path.join(root, "public", "r");

export const catalogRegistryTypes = ["registry:ui", "registry:component", "registry:block"];
export const statuses = ["draft", "experimental", "published"];
export const publicStatuses = ["experimental", "published"];
export const entryKeys = [
  "status",
  "slug",
  "category",
  "categories",
  "tags",
  "publishedAt",
  "featured",
  "defaultExample",
  "examples",
  "related",
  "seo",
];

const kebab = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const implicitPackages = new Set(["react", "react-dom"]);

export function draftsEnabled(argv = process.argv, env = process.env) {
  return argv.includes("--drafts") || env.MT_UI_DRAFTS === "1";
}

export function isCatalogType(type) {
  return catalogRegistryTypes.includes(type);
}

export function contentKind(type) {
  return type === "registry:block" ? "block" : "component";
}

export function isPublicStatus(status) {
  return publicStatuses.includes(status);
}

export function parseIsoDate(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const time = Date.UTC(year, month - 1, day);
  const date = new Date(time);
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
  return time;
}

export function startOfUtcDay(date) {
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
}

export class CatalogValidationError extends Error {
  constructor(errors) {
    super(`El catálogo tiene ${errors.length} error(es)`);
    this.errors = errors;
  }
}

export function formatProblems(problems) {
  return problems.map((problem) => ` - [${problem.code}] ${problem.message}`).join("\n");
}

async function readJson(file, problems, label) {
  let text;
  try {
    text = await readFile(file, "utf8");
  } catch {
    problems.push({ code: "missing-file", message: `Falta ${label}` });
    return undefined;
  }
  try {
    return JSON.parse(text);
  } catch (error) {
    problems.push({ code: "invalid-json", message: `${label} no es JSON válido: ${error.message}` });
    return undefined;
  }
}

async function readOptional(file) {
  try {
    return await readFile(file, "utf8");
  } catch {
    return null;
  }
}

export async function loadSources({ registryFile = registryPath, categoriesFile = categoriesPath, itemsRoot = itemsDir, baseDir = root } = {}) {
  const problems = [];
  const registry = await readJson(registryFile, problems, "registry.json");
  const categories = await readJson(categoriesFile, problems, "src/catalog/categories.json");
  const entries = {};
  let folders = [];
  try {
    folders = (await readdir(itemsRoot, { withFileTypes: true })).filter((entry) => entry.isDirectory()).map((entry) => entry.name);
  } catch {
    problems.push({ code: "missing-file", message: "Falta src/catalog/items" });
  }
  for (const id of folders.sort()) {
    const label = `src/catalog/items/${id}/item.json`;
    const itemProblems = [];
    const raw = await readJson(path.join(itemsRoot, id, "item.json"), itemProblems, label);
    for (const problem of itemProblems) problems.push({ ...problem, item: id });
    let exampleFiles = [];
    try {
      exampleFiles = (await readdir(path.join(itemsRoot, id, "examples"), { withFileTypes: true }))
        .filter((entry) => entry.isFile())
        .map((entry) => entry.name)
        .sort();
    } catch {
      exampleFiles = [];
    }
    entries[id] = { raw, exampleFiles };
  }
  const files = {};
  for (const item of registry?.items ?? []) {
    for (const file of item.files ?? []) {
      if (typeof file.path === "string" && !(file.path in files)) {
        files[file.path] = await readOptional(path.join(baseDir, file.path));
      }
    }
  }
  return { registry, categories, entries, files, problems };
}

export function classifyRegistryDependency(dependency, localNames) {
  if (localNames.has(dependency)) return "local";
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(dependency)) return "remote";
  if (dependency.startsWith("@")) return "namespaced";
  if (dependency.startsWith("mt-")) return "unknown-local";
  return "shadcn";
}

export function packageNameOf(specifier) {
  const parts = specifier.split("/");
  return specifier.startsWith("@") ? parts.slice(0, 2).join("/") : parts[0];
}

export function importSpecifiers(source) {
  const found = new Set();
  const patterns = [/\b(?:import|export)\s+(?:type\s+)?(?:[\w*{}\s,$]+?\s+from\s+)?["']([^"']+)["']/g, /\bimport\(\s*["']([^"']+)["']\s*\)/g];
  for (const pattern of patterns) {
    for (const match of source.matchAll(pattern)) found.add(match[1]);
  }
  return [...found];
}

function isPlainObject(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function validateShape(id, entry, add) {
  if (!isPlainObject(entry)) {
    add("invalid-entry", id, "item.json debe ser un objeto");
    return false;
  }
  let valid = true;
  const bad = (code, message) => {
    valid = false;
    add(code, id, message);
  };
  for (const key of Object.keys(entry)) {
    if (!entryKeys.includes(key)) bad("unknown-field", `item.json define el campo desconocido "${key}"`);
  }
  if (!statuses.includes(entry.status)) bad("invalid-status", `status debe ser uno de ${statuses.join(", ")}`);
  if (typeof entry.category !== "string" || entry.category === "") bad("invalid-category", "category debe ser un texto no vacío");
  for (const key of ["slug", "publishedAt", "defaultExample"]) {
    if (key in entry && typeof entry[key] !== "string") bad("invalid-field", `${key} debe ser un texto`);
  }
  if ("featured" in entry && typeof entry.featured !== "boolean") bad("invalid-field", "featured debe ser booleano");
  for (const key of ["categories", "tags", "related"]) {
    if (key in entry && !(Array.isArray(entry[key]) && entry[key].every((value) => typeof value === "string"))) {
      bad("invalid-field", `${key} debe ser una lista de textos`);
    }
  }
  if (!Array.isArray(entry.examples)) {
    bad("invalid-field", "examples debe ser una lista");
  } else {
    for (const example of entry.examples) {
      if (!isPlainObject(example) || typeof example.id !== "string" || typeof example.title !== "string" || example.title.trim() === "") {
        bad("invalid-example", "cada ejemplo necesita id y title de tipo texto");
        continue;
      }
      for (const key of Object.keys(example)) {
        if (!["id", "title", "description"].includes(key)) bad("unknown-field", `el ejemplo ${example.id} define el campo desconocido "${key}"`);
      }
      if ("description" in example && typeof example.description !== "string") bad("invalid-example", `la descripción del ejemplo ${example.id} debe ser un texto`);
    }
  }
  if ("seo" in entry) {
    if (!isPlainObject(entry.seo)) bad("invalid-field", "seo debe ser un objeto");
    else {
      for (const [key, value] of Object.entries(entry.seo)) {
        if (!["title", "description"].includes(key)) bad("unknown-field", `seo define el campo desconocido "${key}"`);
        else if (typeof value !== "string" || value.trim() === "") bad("invalid-field", `seo.${key} debe ser un texto no vacío`);
      }
    }
  }
  return valid;
}

function findCycle(graph) {
  const state = new Map();
  const stack = [];
  const visit = (node) => {
    state.set(node, 1);
    stack.push(node);
    for (const next of graph.get(node) ?? []) {
      if (state.get(next) === 1) return [...stack.slice(stack.indexOf(next)), next];
      if (!state.has(next)) {
        const cycle = visit(next);
        if (cycle) return cycle;
      }
    }
    stack.pop();
    state.set(node, 2);
    return null;
  };
  for (const node of graph.keys()) {
    if (!state.has(node)) {
      const cycle = visit(node);
      if (cycle) return cycle;
    }
  }
  return null;
}

export function validateSources(sources, { now = new Date() } = {}) {
  const errors = [];
  const warnings = [];
  const add = (code, item, message) => errors.push({ code, ...(item && { item }), message: item ? `${item}: ${message}` : message });
  const warn = (code, item, message) => warnings.push({ code, ...(item && { item }), message: item ? `${item}: ${message}` : message });

  for (const problem of sources.problems ?? []) {
    errors.push({ ...problem, message: problem.item ? `${problem.item}: ${problem.message}` : problem.message });
  }
  const registryItems = Array.isArray(sources.registry?.items) ? sources.registry.items : [];
  if (!Array.isArray(sources.registry?.items)) add("invalid-registry", undefined, "registry.json debe definir items");
  const categories = Array.isArray(sources.categories) ? sources.categories : [];
  if (sources.categories !== undefined && !Array.isArray(sources.categories)) {
    add("invalid-categories", undefined, "categories.json debe ser una lista");
  }

  const categoryIds = new Set();
  const categoryOrders = new Set();
  for (const category of categories) {
    if (!isPlainObject(category) || typeof category.id !== "string" || typeof category.title !== "string" || typeof category.description !== "string" || !Number.isInteger(category.order)) {
      add("invalid-categories", undefined, `categoría inválida: ${JSON.stringify(category)}`);
      continue;
    }
    if (!kebab.test(category.id)) add("invalid-categories", undefined, `la categoría ${category.id} debe estar en kebab-case`);
    if (categoryIds.has(category.id)) add("duplicate-category", undefined, `categoría duplicada: ${category.id}`);
    if (categoryOrders.has(category.order)) add("duplicate-category", undefined, `orden de categoría repetido: ${category.order}`);
    categoryIds.add(category.id);
    categoryOrders.add(category.order);
  }

  const names = new Map();
  for (const item of registryItems) {
    if (typeof item.name !== "string" || item.name === "") {
      add("invalid-registry", undefined, "hay un item del registry sin nombre");
      continue;
    }
    if (names.has(item.name)) add("duplicate-registry-name", item.name, "el nombre está repetido en registry.json");
    names.set(item.name, item);
  }
  const catalogItems = [...names.values()].filter((item) => isCatalogType(item.type));
  const catalogIds = new Set(catalogItems.map((item) => item.name));
  const statusOf = (id) => sources.entries[id]?.raw?.status;
  const isDraft = (id) => statusOf(id) === "draft";

  for (const id of Object.keys(sources.entries)) {
    if (!names.has(id)) add("orphan-entry", id, "existe una carpeta de catálogo sin item en registry.json");
    else if (!isCatalogType(names.get(id).type)) {
      add("entry-for-non-catalog-type", id, `el item es ${names.get(id).type}; solo ${catalogRegistryTypes.join(", ")} forman parte del catálogo`);
    }
  }

  const today = startOfUtcDay(now);
  const slugs = new Map();
  const validEntries = new Set();
  for (const item of catalogItems) {
    const id = item.name;
    const source = sources.entries[id];
    if (!source || source.raw === undefined) {
      if (!source) add("missing-entry", id, "falta src/catalog/items/<id>/item.json");
      continue;
    }
    const entry = source.raw;
    if (!validateShape(id, entry, add)) continue;
    validEntries.add(id);

    if (typeof item.title !== "string" || item.title.trim() === "") add("missing-registry-field", id, "el registry debe definir title");
    if (typeof item.description !== "string" || item.description.trim() === "") add("missing-registry-field", id, "el registry debe definir description");

    const slug = entry.slug ?? id.replace(/^mt-/, "");
    if (!kebab.test(slug)) add("invalid-slug", id, `el slug "${slug}" debe estar en kebab-case`);
    const slugKey = `${contentKind(item.type)}:${slug}`;
    if (slugs.has(slugKey)) add("duplicate-slug", id, `el slug "${slug}" ya lo usa ${slugs.get(slugKey)} dentro del tipo ${contentKind(item.type)}`);
    else slugs.set(slugKey, id);

    if (!categoryIds.has(entry.category)) add("unknown-category", id, `la categoría "${entry.category}" no existe`);
    const secondary = entry.categories ?? [];
    for (const category of secondary) {
      if (!categoryIds.has(category)) add("unknown-category", id, `la categoría secundaria "${category}" no existe`);
    }
    if (new Set(secondary).size !== secondary.length) add("repeated-category", id, "categories repite categorías");
    if (secondary.includes(entry.category)) add("repeated-category", id, `la categoría principal "${entry.category}" también figura entre las secundarias`);

    const tags = entry.tags ?? [];
    for (const tag of tags) {
      if (!kebab.test(tag)) add("invalid-tag", id, `la etiqueta "${tag}" debe estar en kebab-case`);
    }
    if (new Set(tags).size !== tags.length) add("duplicate-tag", id, "tags repite etiquetas");

    const exampleIds = entry.examples.map((example) => example.id);
    for (const exampleId of exampleIds) {
      if (!kebab.test(exampleId)) add("invalid-example-id", id, `el id de ejemplo "${exampleId}" debe estar en kebab-case`);
      if (!source.exampleFiles.includes(`${exampleId}.tsx`)) {
        add("missing-example-file", id, `el ejemplo "${exampleId}" no tiene el archivo examples/${exampleId}.tsx`);
      }
    }
    if (new Set(exampleIds).size !== exampleIds.length) add("duplicate-example", id, "examples repite identificadores");
    for (const file of source.exampleFiles) {
      if (file.endsWith(".tsx") && !exampleIds.includes(file.slice(0, -4))) {
        warn("undeclared-example-file", id, `examples/${file} no está declarado en item.json`);
      }
    }

    const isPublic = isPublicStatus(entry.status);
    if (isPublic) {
      if (!entry.defaultExample) add("missing-default-example", id, "los items públicos necesitan defaultExample");
      if (exampleIds.length === 0) add("missing-examples", id, "los items públicos necesitan al menos un ejemplo");
    }
    if (entry.defaultExample && !exampleIds.includes(entry.defaultExample)) {
      add("unknown-default-example", id, `defaultExample "${entry.defaultExample}" no está entre los ejemplos declarados`);
    }

    if (entry.publishedAt !== undefined) {
      const published = parseIsoDate(entry.publishedAt);
      if (published === null) add("invalid-published-date", id, `publishedAt "${entry.publishedAt}" debe ser una fecha YYYY-MM-DD válida`);
      else if (isPublic && published > today) add("future-published-date", id, `publishedAt ${entry.publishedAt} es posterior a hoy`);
    } else if (isPublic) {
      warn("missing-published-date", id, "sin publishedAt: el item aún no tiene lanzamiento público y no se considera nuevo");
    }
  }

  const stripExtension = (value) => value.replace(/\.(tsx?|jsx?)$/, "");
  const ownerOfRelative = (fromPath, specifier) => {
    const resolved = path.posix.normalize(path.posix.join(path.posix.dirname(fromPath), specifier));
    for (const candidate of names.values()) {
      for (const file of candidate.files ?? []) {
        const bare = stripExtension(file.path);
        if (bare === resolved || bare === `${resolved}/index`) return candidate;
      }
    }
    return undefined;
  };
  const ownerOfAlias = (specifier) => {
    const wanted = specifier.replace(/^@\//, "");
    for (const candidate of names.values()) {
      for (const file of candidate.files ?? []) {
        const installed = file.target ? stripExtension(file.target) : `components/ui/${stripExtension(path.posix.basename(file.path))}`;
        if (installed === wanted || installed === `${wanted}/index`) return candidate;
      }
    }
    return undefined;
  };

  const graph = new Map();
  for (const item of names.values()) {
    const local = [];
    const itemFiles = item.files ?? [];
    if (itemFiles.length > 1) {
      for (const file of itemFiles) {
        if (!file.target) add("missing-target", item.name, `${file.path} necesita target: sin él la CLI aplana los archivos de un item de varios archivos`);
      }
    }
    const isOwnPublic = isCatalogType(item.type) && isPublicStatus(statusOf(item.name));
    const isNonCatalog = !isCatalogType(item.type);
    for (const dependency of item.registryDependencies ?? []) {
      const kind = classifyRegistryDependency(dependency, new Set(names.keys()));
      if (kind === "local") {
        local.push(dependency);
        if (dependency === item.name) add("circular-dependency", item.name, "depende de sí mismo");
        else if ((isOwnPublic || isNonCatalog) && isDraft(dependency)) {
          add("public-depends-on-draft", item.name, `depende del borrador ${dependency}`);
        }
      } else if (kind === "unknown-local") {
        add("unknown-dependency", item.name, `registryDependencies referencia ${dependency}, que no existe en registry.json`);
      } else if (kind !== "shadcn") {
        add("unsupported-dependency", item.name, `registryDependencies usa ${dependency} (${kind}); las referencias entre items propios se declaran por nombre`);
      }
    }
    graph.set(item.name, local);

    const declaredExternal = new Set([...(item.dependencies ?? []), ...(item.devDependencies ?? [])]);
    const used = new Set();
    for (const file of item.files ?? []) {
      const content = sources.files[file.path];
      if (content === null || content === undefined) {
        add("missing-source-file", item.name, `no existe el archivo ${file.path}`);
        continue;
      }
      for (const specifier of importSpecifiers(content)) {
        if (specifier.startsWith(".")) {
          const owner = ownerOfRelative(file.path, specifier);
          if (owner && owner.name !== item.name && !local.includes(owner.name)) {
            add("undeclared-local-dependency", item.name, `${file.path} importa ${specifier} (${owner.name}) sin declararlo en registryDependencies`);
          }
          continue;
        }
        if (specifier === "@/lib/utils") {
          if (!(item.registryDependencies ?? []).includes("utils")) {
            add("undeclared-shadcn-dependency", item.name, `${file.path} importa @/lib/utils sin declarar utils en registryDependencies`);
          }
          continue;
        }
        if (specifier.startsWith("@/registry/")) {
          add("unsupported-import", item.name, `${file.path} importa ${specifier}; la CLI de shadcn lo reescribe a @/components/..., una ruta que la consumidora no tiene; usá una ruta relativa`);
          continue;
        }
        if (specifier.startsWith("@/components/ui/")) {
          const owner = ownerOfAlias(specifier);
          if (owner && owner.name !== item.name && !local.includes(owner.name)) {
            add("undeclared-local-dependency", item.name, `${file.path} importa ${specifier} (${owner.name}) sin declararlo en registryDependencies`);
          }
          continue;
        }
        if (specifier.startsWith("@/")) {
          warn("unchecked-alias-import", item.name, `${file.path} importa ${specifier}; el alias no se puede comprobar`);
          continue;
        }
        const pkg = packageNameOf(specifier);
        if (pkg.startsWith("node:") || implicitPackages.has(pkg)) continue;
        used.add(pkg);
        if (!declaredExternal.has(pkg)) add("undeclared-external-dependency", item.name, `${file.path} importa ${pkg} sin declararlo en dependencies`);
      }
    }
    for (const dependency of item.dependencies ?? []) {
      if (!used.has(dependency) && (item.files ?? []).length > 0) {
        warn("unused-external-dependency", item.name, `dependencies declara ${dependency}, pero ningún archivo del item lo importa`);
      }
    }
  }
  const cycle = findCycle(graph);
  if (cycle) add("circular-dependency", cycle[0], `ciclo entre items propios: ${cycle.join(" -> ")}`);

  for (const id of validEntries) {
    const entry = sources.entries[id].raw;
    const related = entry.related ?? [];
    if (new Set(related).size !== related.length) add("duplicate-related", id, "related repite referencias");
    for (const target of related) {
      if (target === id) add("self-related", id, "related no puede referenciarse a sí mismo");
      else if (!catalogIds.has(target)) add("unknown-related", id, `related referencia ${target}, que no es un item del catálogo`);
      else if (isPublicStatus(entry.status) && isDraft(target)) add("public-references-draft", id, `related referencia el borrador ${target}`);
    }
  }

  return { errors, warnings };
}

export function resolveCatalog(sources, { includeDrafts = false, now = new Date() } = {}) {
  const { errors, warnings } = validateSources(sources, { now });
  if (errors.length > 0) throw new CatalogValidationError(errors);

  const names = new Set(sources.registry.items.map((item) => item.name));
  const items = [];
  for (const registryItem of sources.registry.items) {
    if (!isCatalogType(registryItem.type)) continue;
    const entry = sources.entries[registryItem.name].raw;
    if (entry.status === "draft" && !includeDrafts) continue;
    const dependencies = { external: [...(registryItem.dependencies ?? [])], local: [], shadcn: [] };
    for (const dependency of registryItem.registryDependencies ?? []) {
      dependencies[classifyRegistryDependency(dependency, names) === "local" ? "local" : "shadcn"].push(dependency);
    }
    const css = registryItem.css ?? {};
    const item = {
      id: registryItem.name,
      kind: contentKind(registryItem.type),
      slug: entry.slug ?? registryItem.name.replace(/^mt-/, ""),
      status: entry.status,
      title: registryItem.title,
      description: registryItem.description,
      registryType: registryItem.type,
      category: entry.category,
      categories: [...(entry.categories ?? [])],
      tags: [...(entry.tags ?? [])],
      ...(entry.publishedAt !== undefined && { publishedAt: entry.publishedAt }),
      featured: entry.featured ?? false,
      ...(entry.defaultExample !== undefined && { defaultExample: entry.defaultExample }),
      examples: entry.examples.map((example) => ({
        id: example.id,
        title: example.title,
        ...(example.description !== undefined && { description: example.description }),
      })),
      related: [...(entry.related ?? [])],
      ...(entry.seo !== undefined && { seo: { ...entry.seo } }),
      files: (registryItem.files ?? []).map((file) => ({
        path: file.path,
        type: file.type,
        ...(file.target !== undefined && { target: file.target }),
      })),
      dependencies,
      traits: {
        animated: Object.keys(css).some((selector) => selector.startsWith("@keyframes")),
        customCss: Object.keys(css).length > 0 || Object.keys(registryItem.cssVars ?? {}).length > 0,
        multiFile: (registryItem.files ?? []).length > 1,
      },
    };
    items.push(item);
  }
  items.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const kept = new Set(items.map((item) => item.id));
  if (!includeDrafts) {
    for (const item of items) item.related = item.related.filter((id) => kept.has(id));
  }
  const categories = [...sources.categories]
    .map((category) => ({ id: category.id, title: category.title, description: category.description, order: category.order }))
    .sort((a, b) => a.order - b.order);
  return { manifest: { includesDrafts: includeDrafts, categories, items }, warnings };
}

export function renderManifest(manifest) {
  return `import type { CatalogManifest } from "../types";\n\nexport const catalog: CatalogManifest = ${JSON.stringify(manifest, null, 2)};\n`;
}

export function renderExamples(manifest) {
  const rows = manifest.items
    .filter((item) => item.examples.length > 0)
    .map((item) => {
      const loaders = item.examples
        .map((example) => `    ${JSON.stringify(example.id)}: () => import(${JSON.stringify(`@/catalog/items/${item.id}/examples/${example.id}`)}),`)
        .join("\n");
      return `  ${JSON.stringify(item.id)}: {\n${loaders}\n  },`;
    })
    .join("\n");
  return `import type { CatalogExampleLoaders } from "../types";\n\nexport const exampleLoaders: CatalogExampleLoaders = {\n${rows}\n};\n`;
}

export function renderGenerated(manifest) {
  return { [manifestPath]: renderManifest(manifest), [examplesPath]: renderExamples(manifest) };
}

export function isPubliclyVisible(registryItem, sources) {
  if (!isCatalogType(registryItem.type)) return true;
  const status = sources.entries[registryItem.name]?.raw?.status;
  return isPublicStatus(status);
}

export function publicRegistry(registry, sources) {
  return { ...registry, items: registry.items.filter((item) => isPubliclyVisible(item, sources)) };
}
