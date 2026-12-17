import { getRegistryUrl } from "@/lib/site-url";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { consumerExample } from "@/catalog/lib/consumer-example";
import { exampleLoaders } from "@/catalog/generated/examples";
import type { CatalogItem } from "@/catalog/types";
import { ManualInstall } from "./manual-install";
import { ExamplePanel } from "./example-panel";

export async function ItemExamples({ item }: { item: CatalogItem }) {
  const examples = await Promise.all(item.examples.map(async (example) => {
    const file = path.join(process.cwd(), "src/catalog/items", item.id, "examples", example.id + ".tsx");
    const [source, { default: Preview }] = await Promise.all([
      readFile(file, "utf8"),
      exampleLoaders[item.id][example.id](),
    ]);
    const { ids, code } = consumerExample(item.id, source);
    const manual = item.status === "draft" ? null : <ManualInstall ids={ids} />;
    return { ...example, code, ids, preview: <Preview />, manual };
  }));

  if (!examples.length) return null;
  return <ExamplePanel registryBase={getRegistryUrl()} examples={examples} initial={item.defaultExample} draft={item.status === "draft"} />;
}
