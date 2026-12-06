import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

import { generatedCssPath, loadTheme, renderThemeCss } from "./lib/theme.mjs";

try {
  const css = renderThemeCss(await loadTheme());
  await mkdir(path.dirname(generatedCssPath), { recursive: true });
  await writeFile(generatedCssPath, css, "utf8");
  console.log(`[theme:generate] ${path.relative(process.cwd(), generatedCssPath)}`);
} catch (error) {
  console.error(`[theme:generate] FALLÓ: ${error instanceof Error ? error.message : error}`);
  process.exit(1);
}
