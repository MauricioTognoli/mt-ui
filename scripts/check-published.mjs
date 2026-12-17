import path from "node:path";
import { canIndex, getRegistryUrl, getSiteUrl } from "../src/lib/site-url.ts";
import { root, run } from "./lib/proc.mjs";

const site = getSiteUrl();
if (!canIndex() || !getRegistryUrl()?.startsWith("https://")) {
  throw new Error("Configurá MT_UI_SITE_URL y, si corresponde, MT_UI_REGISTRY_URL con URLs HTTPS públicas de producción.");
}
const cli = path.join(root, "node_modules", "@playwright", "test", "cli.js");
await run(process.execPath, [
  cli, "test", "-c", "tests/site/playwright.config.ts", "publication.spec.ts", "--workers=1",
], { env: { MT_UI_TEST_BASE_URL: site, MT_UI_CHECK_PUBLISHED: "1" } });
