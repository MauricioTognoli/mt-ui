import { expect, test } from "@playwright/test";
import { itemHref, listHref } from "../../src/catalog/lib/routes";
import { canIndex, getRegistryUrl, getSiteUrl } from "../../src/lib/site-url";
import { itemsOf, publicItems } from "./support";

const site = getSiteUrl();
const registry = getRegistryUrl();
const enabled = canIndex();

test("robots and sitemap only advertise indexable catalog pages", async ({ request }) => {
  const robots = await request.get("/robots.txt");
  expect(robots.status()).toBe(200);
  const rules = await robots.text();
  const sitemap = await request.get("/sitemap.xml");
  expect(sitemap.status()).toBe(200);
  const urls = Array.from((await sitemap.text()).matchAll(/<loc>([^<]+)<\/loc>/g), (match) => match[1]);
  if (!enabled) {
    expect(rules).toContain("Disallow: /");
    expect(rules).not.toContain("Sitemap:");
    expect(urls).toEqual([]);
    return;
  }
  expect(rules).toContain("Sitemap: " + site + "/sitemap.xml");
  expect(rules).not.toContain("Disallow: /");
  const expected = [site + "/"];
  for (const kind of ["component", "block"] as const) {
    const items = itemsOf(kind);
    if (items.length) expected.push(site + listHref(kind), ...items.map((item) => site + itemHref(item)));
  }
  expect(urls.sort()).toEqual(expected.sort());
});

test("canonical metadata, social previews and indexing directives", async ({ page }) => {
  for (const route of ["/", "/components?category=forms", "/blocks", ...publicItems.map(itemHref)]) {
    const response = await page.goto(route);
    expect(response?.status()).toBe(200);
    const path = route.split("?")[0];
    const empty = (path === "/blocks" && !itemsOf("block").length) ||
      (path === "/components" && !itemsOf("component").length);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", enabled && !empty ? /^index,/ : /noindex/);
    await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute("content", "summary");
    const canonical = page.locator('link[rel="canonical"]');
    if (site) {
      await expect(canonical).toHaveAttribute("href", site + path);
      await expect(page.locator('meta[property="og:url"]')).toHaveAttribute("content", site + path);
      if (path === "/") {
        const data = await page.locator('script[type="application/ld+json"]').textContent();
        expect(JSON.parse(data!)).toMatchObject({ "@type": "WebSite", url: site + "/" });
      }
    } else {
      await expect(canonical).toHaveCount(0);
    }
  }
  for (const path of ["/playground", "/playground/foundations"]) {
    await page.goto(path);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  }
});

test("registry and agent documentation are public, current and readable across origins", async ({ request, page, baseURL }) => {
  const published = process.env.MT_UI_CHECK_PUBLISHED === "1";
  const root = published ? registry : "/r";
  const headers = { Origin: "https://consumer.example.org" };
  const manifest = await request.get(root + "/registry.json", { headers });
  expect(manifest.status()).toBe(200);
  const data = await manifest.json();
  expect(data.homepage).toBe(site ?? "/");
  const names = data.items.map((item: { name: string }) => item.name);
  expect(names).toContain("mt-theme");
  for (const item of publicItems) expect(names).toContain(item.id);
  const catalogIds = data.items
    .filter((entry: { type: string }) => ["registry:ui", "registry:component", "registry:block"].includes(entry.type))
    .map((entry: { name: string }) => entry.name);
  expect(catalogIds.sort()).toEqual(publicItems.map((item) => item.id).sort());
  for (const name of [...names, "registry"]) {
    const response = await request.get(root + "/" + name + ".json", { headers });
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toContain("application/json");
    expect(response.headers()["access-control-allow-origin"]).toBe("*");
    expect(response.headers()["x-robots-tag"]).toContain("noindex");
    expect(response.headers()["cache-control"]).not.toContain("immutable");
    if (name === "registry") continue;
    const json = await response.json();
    expect(json.name).toBe(name);
    if (json.type === "registry:ui") {
      expect(json.files.length).toBeGreaterThan(0);
      for (const file of json.files) expect(file.content.length).toBeGreaterThan(0);
    }
  }
  expect((await request.get(root + "/mt-missing-item.json")).status()).toBe(404);
  for (const path of ["/llms.txt", "/llms-full.txt", ...publicItems.map(({ id }) => "/llms/" + id + ".md")]) {
    const response = await request.get(path, { headers });
    expect(response.status()).toBe(200);
    expect(response.headers()["access-control-allow-origin"]).toBe("*");
    if (path === "/llms-full.txt") expect(await response.text()).toContain((registry ?? "$MT_UI_ORIGIN/r") + "/mt-button.json");
  }
  for (const item of publicItems) {
    await page.goto(itemHref(item));
    await expect(page.locator('pre[aria-label="install command"]')).toContainText((registry ?? baseURL + "/r") + "/" + item.id + ".json");
  }
  await page.goto("/playground");
  await expect(page.locator("pre").first()).toContainText((registry ?? baseURL + "/r") + "/mt-button.json");
});

test("preview deployments and unsafe configuration stay out of public URLs", () => {
  const production = { MT_UI_SITE_URL: "https://ui.example.org", VERCEL_ENV: "production" };
  expect(canIndex(production)).toBe(true);
  expect(canIndex({ ...production, VERCEL_ENV: "preview" })).toBe(false);
  expect(canIndex({})).toBe(false);
  expect(getRegistryUrl(production)).toBe("https://ui.example.org/r");
  for (const value of ["https://user:pass@example.org", "https://example.org/r?key=x", "https://example.org/#test"]) {
    expect(() => getRegistryUrl({ MT_UI_REGISTRY_URL: value })).toThrow();
  }
});
