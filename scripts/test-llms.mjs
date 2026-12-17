import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { loadSources, resolveCatalog } from "./lib/catalog.mjs";
import { publicDir, renderDocs, writeDocs } from "./lib/llms.mjs";

const sources = await loadSources();
const { manifest } = resolveCatalog(sources);
const docs = await renderDocs(sources);
for (const [name, expected] of Object.entries(docs)) {
  assert.equal(await readFile(path.join(publicDir, name), "utf8"), expected, name + " is stale");
}

const local = await renderDocs(sources, { MT_UI_DRAFTS: "1" });
const full = local["llms-full.txt"];
assert.match(local["llms.txt"], /^# MT UI\n\n> /);
assert.doesNotMatch(Object.values(local).join("\n"), /localhost|127\.0\.0\.1|@\/registry\/mt-ui\//);
for (const item of manifest.items) {
  const name = "llms/" + item.id + ".md";
  assert.ok(local["llms.txt"].includes("](/" + name + ")"));
  assert.ok(local[name].includes("](/r/" + item.id + ".json)"));
  const json = JSON.parse(await readFile(path.join(publicDir, "r", item.id + ".json"), "utf8"));
  assert.equal(json.name, item.id);
  assert.equal(local[name].split("~~~tsx\n").length - 1, item.examples.length);
  for (const example of item.examples) {
    assert.ok(local[name].includes("### " + example.title));
    assert.ok(full.includes("### " + example.title));
  }
}
assert.match(local["llms/mt-dialog.md"], /mt-dialog\.json" "\$MT_UI_ORIGIN\/r\/mt-button\.json"/);
assert.match(full, /onOpenChange/);
assert.match(full, /@keyframes mt-dialog-in/);
assert.match(full, /@\/components\/ui\/mt-button/);
assert.match(full, /## Accessibility/);

const hosted = await renderDocs(sources, {
  MT_UI_SITE_URL: "https://docs.example.org/",
  MT_UI_REGISTRY_URL: "https://cdn.example.org/registry/",
});
assert.ok(hosted["llms.txt"].includes("https://docs.example.org/llms/mt-dialog.md"));
assert.ok(hosted["llms-full.txt"].includes("https://cdn.example.org/registry/mt-button.json"));
assert.ok(!hosted["llms-full.txt"].includes("$MT_UI_ORIGIN"));
const hidden = structuredClone(sources);
hidden.entries["mt-dialog"].raw.status = "draft";
hidden.entries["mt-button"].raw.related = [];
const reduced = await renderDocs(hidden, { MT_UI_DRAFTS: "1" });
assert.ok(!Object.values(reduced).join("").includes("mt-dialog"));
assert.ok(!reduced["llms/mt-dialog.md"]);

const dir = await mkdtemp(path.join(tmpdir(), "mt-ui-llms-"));
try {
  await writeDocs(local, dir);
  const custom = path.join(dir, "llms", "notes.md");
  await writeFile(custom, "manual");
  await writeDocs(reduced, dir);
  await assert.rejects(readFile(path.join(dir, "llms", "mt-dialog.md")), { code: "ENOENT" });
  assert.equal(await readFile(custom, "utf8"), "manual");
} finally {
  await rm(dir, { recursive: true, force: true });
}
console.log("[test:llms] OK: public docs, examples, registry, URLs, drafts and stale files");
