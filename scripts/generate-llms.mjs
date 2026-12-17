import { loadSources } from "./lib/catalog.mjs";
import { renderDocs, writeDocs } from "./lib/llms.mjs";

const docs = await renderDocs(await loadSources());
await writeDocs(docs);
console.log("[llms:generate] " + Object.keys(docs).join(", "));
