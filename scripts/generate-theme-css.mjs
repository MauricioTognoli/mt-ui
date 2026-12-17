import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

import { generatedDir } from "./lib/catalog.mjs";
import { block, componentStyles, generatedCssPath, loadTheme, renderThemeCss } from "./lib/theme.mjs";

try {
  const data = await loadTheme();
  const css = renderThemeCss(data);
  const snippets = {};
  for (const item of data.visibleRegistry.items) {
    const { theme, rules } = componentStyles({ items: [item] });
    if (Object.keys(theme).length) rules.unshift(block("@theme inline", theme));
    if (rules.length) snippets[item.name] = rules.join("\n\n");
  }
  await mkdir(generatedDir, { recursive: true });
  await writeFile(path.join(generatedDir, "component-styles.json"), JSON.stringify(snippets), "utf8");
  await mkdir(path.dirname(generatedCssPath), { recursive: true });
  await writeFile(generatedCssPath, css, "utf8");
  console.log(`[theme:generate] ${path.relative(process.cwd(), generatedCssPath)}`);
} catch (error) {
  console.error(`[theme:generate] FALLÓ: ${error instanceof Error ? error.message : error}`);
  process.exit(1);
}
