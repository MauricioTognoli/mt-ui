import { T } from "@/components/language";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { getPublicItemById } from "@/catalog/lib/queries";
import { Snippet } from "./example-panel";

export async function ManualInstall({ ids }: { ids: string[] }) {
  const items = ids.map(getPublicItemById);
  if (items.some((item) => !item || item.registryType !== "registry:ui")) return null;
  const styles: Record<string, string> = JSON.parse(
    await readFile(path.join(process.cwd(), "src/catalog/generated/component-styles.json"), "utf8"),
  );
  const css = ids.map((id) => styles[id]).filter(Boolean).join("\n\n");
  const packages = new Set(items.flatMap((item) => item?.dependencies.external ?? []));
  const files = await Promise.all(items.flatMap((item) => item?.files ?? []).map(async (file) => ({
    name: path.basename(file.path),
    source: await readFile(path.join(process.cwd(), "src/registry", path.relative("src/registry", file.path)), "utf8"),
  })));

  return (
    <details>
      <summary><T>Manual installation for this example</T></summary>
      <div className="grid min-w-0 gap-3 py-3">
        <p><T>Use a shadcn project with the cn helper in @/lib/utils. Install the packages below, then create each file in @/components/ui.</T></p>
        {packages.size > 0 && <Snippet label="dependencies" text={"npm install " + [...packages].join(" ")} />}
        {files.map(({ name, source }) => (
          <div key={name} className="grid min-w-0 gap-2">
            <h3>{name}</h3>
            <Snippet label={name} text={source} />
          </div>
        ))}
        {css && <>
          <p><T>Add these animation variables and keyframes to your global Tailwind stylesheet.</T></p>
          <Snippet label="CSS" text={css} />
        </>}
      </div>
    </details>
  );
}
