import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import { expect, test, type Page } from "@playwright/test";

import { isNewItem } from "../../src/catalog/lib/is-new";
import { itemHref, kindRoutes, listHref } from "../../src/catalog/lib/routes";
import { adjacentItems, categoriesWithItems, displayTitle, filterByCategory, itemCategoryIds, resolveRelated } from "../../src/catalog/lib/select";
import type { ContentKind } from "../../src/catalog/types";
import { categories, itemsOf, presetTheme, publicItems, ready, visit, watchErrors } from "./support";

const root = path.resolve(__dirname, "..", "..");
const kinds: ContentKind[] = ["component", "block"];
const components = itemsOf("component");
const blocks = itemsOf("block");

function draftItems() {
  const registry = JSON.parse(readFileSync(path.join(root, "registry.json"), "utf8")) as { items: { name: string; type: string }[] };
  const itemsDir = path.join(root, "src", "catalog", "items");
  const drafts: { id: string; kind: ContentKind; slug: string }[] = [];
  for (const id of readdirSync(itemsDir)) {
    const data = JSON.parse(readFileSync(path.join(itemsDir, id, "item.json"), "utf8")) as { status: string; slug?: string };
    if (data.status !== "draft") continue;
    const type = registry.items.find((item) => item.name === id)?.type;
    drafts.push({ id, kind: type === "registry:block" ? "block" : "component", slug: data.slug ?? id.replace(/^mt-/, "") });
  }
  return drafts;
}

function cards(page: Page) {
  return page.getByRole("main").locator("li", { has: page.locator("h2 a") });
}

async function listedHrefs(page: Page) {
  return page.getByRole("main").locator("h2 a").evaluateAll((links) => links.map((link) => link.getAttribute("href")));
}

function status(page: Page) {
  return page.getByRole("main").getByRole("status");
}

function filterNav(page: Page) {
  return page.getByRole("navigation", { name: "Filter by category" });
}

const siteUrl = process.env.MT_UI_SITE_URL?.replace(/\/+$/, "");

test.describe("rutas del catálogo", () => {
  test("los listados responden con el título, el idioma y la estructura esperados", async ({ page }) => {
    for (const kind of kinds) {
      const { label, path: href } = kindRoutes[kind];
      const response = await page.goto(href);
      expect(response?.status(), href).toBe(200);
      await ready(page);
      await expect(page).toHaveTitle(`${label} | MT UI`);
      await expect(page.getByRole("heading", { level: 1, name: label })).toBeVisible();
      await expect(page.locator("html")).toHaveAttribute("lang", "en");
      await expect(page.locator("[lang=en]").first()).toBeVisible();
      await expect(page.getByRole("group", { name: "Theme" }).getByRole("radio")).toHaveCount(3);
    }
  });

  test("el listado de componentes coincide con el manifiesto, en orden determinista", async ({ page }) => {
    await visit(page, "/components");
    expect(await listedHrefs(page)).toEqual(components.map(itemHref));
    await expect(status(page)).toHaveText(`${components.length} component${components.length === 1 ? "" : "s"}`);
  });

  test("cada tarjeta muestra título, descripción, categoría, etiquetas, estado y enlace", async ({ page }) => {
    const now = new Date();
    for (const item of publicItems) {
      await visit(page, kindRoutes[item.kind].path);
      const card = cards(page).filter({ has: page.locator(`h2 a[href="${itemHref(item)}"]`) });
      await expect(card).toHaveCount(1);
      await expect(card.getByRole("heading", { level: 2, name: displayTitle(item) })).toBeVisible();
      await expect(card.getByText(item.description, { exact: true })).toBeVisible();
      await expect(card.getByText(categories.find((category) => category.id === item.category)?.title ?? "", { exact: true })).toBeVisible();
      await expect(card.getByRole("list", { name: "Tags" }).getByRole("listitem")).toHaveText(item.tags);
      await expect(card.getByText("Experimental", { exact: true })).toHaveCount(item.status === "experimental" ? 1 : 0);
      await expect(card.getByText("New", { exact: true })).toHaveCount(isNewItem(item.publishedAt, now) ? 1 : 0);
      if (!item.publishedAt) expect(await card.textContent(), "sin publishedAt no hay fecha ni insignia").not.toMatch(/\b20\d{2}-\d{2}-\d{2}\b|\bNew\b/);
    }
  });

  test("el HTML inicial del listado ya incluye todos los items (sin JavaScript)", async ({ request }) => {
    const html = await (await request.get("/components")).text();
    for (const item of components) expect(html).toContain(`href="${itemHref(item)}"`);
  });

  test("cada página individual se resuelve con los datos del manifiesto", async ({ page }) => {
    for (const item of publicItems) {
      const response = await page.goto(itemHref(item));
      expect(response?.status(), itemHref(item)).toBe(200);
      await ready(page);
      const main = page.getByRole("main");
      await expect(page).toHaveTitle(`${item.seo?.title ?? displayTitle(item)} | MT UI`);
      await expect(main.getByRole("heading", { level: 1, name: displayTitle(item) })).toBeVisible();
      await expect(main.getByText(item.description, { exact: true })).toBeVisible();
      await expect(main.getByText(item.id, { exact: true }).first()).toBeVisible();
      await expect(main.getByText("Experimental", { exact: true })).toHaveCount(item.status === "experimental" ? 1 : 0);
      await expect(main.getByText("New", { exact: true })).toHaveCount(isNewItem(item.publishedAt, new Date()) ? 1 : 0);

      const category = categories.find((candidate) => candidate.id === item.category);
      await expect(main.getByRole("link", { name: category?.title ?? "", exact: true })).toHaveAttribute("href", listHref(item.kind, item.category));

      for (const tag of item.tags) await expect(main.getByText(tag, { exact: true }).first()).toBeVisible();

      const dependencies = main.locator("section", { has: page.getByRole("heading", { level: 2, name: "Dependencies" }) });
      for (const name of item.dependencies.external) await expect(dependencies.getByText(name, { exact: true })).toBeVisible();
      for (const name of [...item.dependencies.local, ...item.dependencies.shadcn]) await expect(dependencies.getByText(name, { exact: true })).toBeVisible();
      if (item.dependencies.external.length === 0) await expect(dependencies.getByText("None")).not.toHaveCount(0);

      const examples = main.locator("section", { has: page.getByRole("heading", { level: 2, name: "Examples" }) });
      await expect(examples.getByRole("listitem")).toHaveCount(item.examples.length);
      for (const example of item.examples) {
        await expect(examples.getByText(example.title, { exact: true })).toBeVisible();
        if (example.description) await expect(examples.getByText(example.description, { exact: true })).toBeVisible();
      }

      const related = resolveRelated(item, publicItems);
      const relatedSection = main.locator("section", { has: page.getByRole("heading", { level: 2, name: "Related" }) });
      if (related.length === 0) await expect(relatedSection).toHaveCount(0);
      else for (const target of related) await expect(relatedSection.getByRole("link", { name: displayTitle(target), exact: true })).toHaveAttribute("href", itemHref(target));

      await expect(examples.getByRole("group", { name: "Live preview" })).toBeVisible();
      await expect(examples.getByRole("button", { name: "Code", exact: true })).toBeVisible();
      await expect(main.getByRole("button", { name: "Copy install command" })).toBeVisible();
      await expect(main).not.toContainText(/Coming soon/i);
    }
  });

  test("los breadcrumbs son semánticos y llevan a rutas válidas", async ({ page }) => {
    for (const item of publicItems) {
      await visit(page, itemHref(item));
      const crumbs = page.getByRole("navigation", { name: "Breadcrumb" });
      await expect(crumbs.getByRole("listitem")).toHaveText(["Home", kindRoutes[item.kind].label, displayTitle(item)].map((text) => new RegExp(`^/?\\s*${text}$`)));
      await expect(crumbs.getByRole("link", { name: "Home" })).toHaveAttribute("href", "/");
      await expect(crumbs.getByRole("link", { name: kindRoutes[item.kind].label })).toHaveAttribute("href", kindRoutes[item.kind].path);
      await expect(crumbs.locator("[aria-current=page]")).toHaveText(displayTitle(item));
      await expect(crumbs.locator("a[aria-current]")).toHaveCount(0);
    }
    for (const kind of kinds) {
      await visit(page, kindRoutes[kind].path);
      const crumbs = page.getByRole("navigation", { name: "Breadcrumb" });
      await expect(crumbs.locator("[aria-current=page]")).toHaveText(kindRoutes[kind].label);
      await crumbs.getByRole("link", { name: "Home" }).click();
      await expect(page).toHaveURL(/\/$/);
    }
  });

  test("anterior y siguiente siguen el orden del catálogo y se pueden recorrer", async ({ page }) => {
    for (const kind of kinds) {
      const items = itemsOf(kind);
      for (const item of items) {
        await visit(page, itemHref(item));
        const pager = page.getByRole("navigation", { name: "Previous and next" });
        const { previous, next } = adjacentItems(item, items);
        if (!previous && !next) {
          await expect(pager).toHaveCount(0);
          continue;
        }
        const prevLink = pager.getByRole("link", { name: /^Previous/ });
        const nextLink = pager.getByRole("link", { name: /^Next/ });
        if (previous) await expect(prevLink).toHaveAttribute("href", itemHref(previous));
        else await expect(prevLink).toHaveCount(0);
        if (next) await expect(nextLink).toHaveAttribute("href", itemHref(next));
        else await expect(nextLink).toHaveCount(0);
      }
      if (items.length > 1) {
        await visit(page, itemHref(items[0]));
        for (const item of items.slice(1)) {
          await page.getByRole("navigation", { name: "Previous and next" }).getByRole("link", { name: /^Next/ }).click();
          await expect(page).toHaveURL(new RegExp(`${itemHref(item)}$`));
          await expect(page.getByRole("heading", { level: 1 })).toHaveText(displayTitle(item));
        }
      }
    }
  });

  test("cambiar la categoría de un item no cambia su URL", () => {
    for (const item of publicItems) {
      expect(itemHref(item)).toBe(`${kindRoutes[item.kind].path}/${item.slug}`);
      expect(itemHref(item)).not.toContain(item.category);
    }
  });
});

for (const kind of kinds) {
  const list = itemsOf(kind);
  const base = kindRoutes[kind].path;
  const noun = kindRoutes[kind].noun;
  const available = categoriesWithItems(list, categories);
  if (list.length === 0) continue;

  test.describe(`filtros por categoría (${kind})`, () => {
    test("solo se ofrecen categorías con contenido, una vez cada una", async ({ page }) => {
      await visit(page, base);
      const labels = await filterNav(page).getByRole("link").allTextContents();
      expect(labels).toEqual(["All", ...available.map((category) => category.title)]);
      await expect(filterNav(page).getByRole("link", { name: "All" })).toHaveAttribute("aria-current", "true");
    });

    for (const category of available) {
      test(`${base}?category=${category.id} muestra solo ese contenido, sin duplicados`, async ({ page }) => {
        await visit(page, listHref(kind, category.id));
        const expected = filterByCategory(list, category.id).map(itemHref);
        await expect.poll(() => listedHrefs(page)).toEqual(expected);
        expect(new Set(expected).size).toBe(expected.length);
        await expect(filterNav(page).getByRole("link", { name: category.title, exact: true })).toHaveAttribute("aria-current", "true");
        await expect(filterNav(page).getByRole("link", { name: "All" })).not.toHaveAttribute("aria-current", "true");
        await expect(status(page)).toContainText(`in ${category.title}`);

        await page.reload();
        await ready(page);
        await expect.poll(() => listedHrefs(page)).toEqual(expected);
      });
    }

    test("limpiar el filtro vuelve al listado completo", async ({ page }) => {
      await visit(page, listHref(kind, available[0].id));
      await status(page).getByRole("link", { name: "Clear filter" }).click();
      await expect(page).toHaveURL(new RegExp(`${base}$`));
      await expect.poll(() => listedHrefs(page)).toEqual(list.map(itemHref));
      await expect(status(page).getByRole("link")).toHaveCount(0);
    });

    test("una categoría inexistente, o sin contenido, se resuelve igual: sin resultados y con salida", async ({ page }) => {
      const empty = categories.find((category) => !available.some((candidate) => candidate.id === category.id));
      for (const id of ["does-not-exist", ...(empty ? [empty.id] : [])]) {
        const response = await page.goto(`${base}?category=${id}`);
        expect(response?.status()).toBe(200);
        await ready(page);
        await expect(status(page)).toContainText(`There is no category "${id}" with ${noun}s`);
        await expect(cards(page)).toHaveCount(0);
        await expect(filterNav(page).locator("[aria-current]")).toHaveCount(0);
        await status(page).getByRole("link", { name: "Clear filter" }).click();
        await expect(page).toHaveURL(new RegExp(`${base}$`));
        await expect(cards(page)).toHaveCount(list.length);
      }
    });

    test("un parámetro vacío o repetido no rompe el listado", async ({ page }) => {
      await visit(page, `${base}?category=`);
      await expect(cards(page)).toHaveCount(list.length);
      await visit(page, `${base}?category=${available[0].id}&category=${available.at(-1)?.id}`);
      await expect.poll(() => listedHrefs(page)).toEqual(filterByCategory(list, available[0].id).map(itemHref));
    });

    test("atrás y adelante recorren los filtros y la URL manda", async ({ page }) => {
      test.skip(available.length < 2, "requiere al menos dos categorías con contenido");
      const [first, second] = available;
      await visit(page, base);
      await filterNav(page).getByRole("link", { name: first.title, exact: true }).click();
      await expect(page).toHaveURL(new RegExp(`category=${first.id}$`));
      await filterNav(page).getByRole("link", { name: second.title, exact: true }).click();
      await expect(page).toHaveURL(new RegExp(`category=${second.id}$`));
      await expect.poll(() => listedHrefs(page)).toEqual(filterByCategory(list, second.id).map(itemHref));

      await page.goBack();
      await expect(page).toHaveURL(new RegExp(`category=${first.id}$`));
      await expect.poll(() => listedHrefs(page)).toEqual(filterByCategory(list, first.id).map(itemHref));
      await page.goBack();
      await expect(page).toHaveURL(new RegExp(`${base}$`));
      await expect(cards(page)).toHaveCount(list.length);
      await page.goForward();
      await expect(page).toHaveURL(new RegExp(`category=${first.id}$`));
      await page.goForward();
      await expect.poll(() => listedHrefs(page)).toEqual(filterByCategory(list, second.id).map(itemHref));
    });

    test("el filtro se maneja con el teclado", async ({ page }) => {
      await visit(page, base);
      const target = filterNav(page).getByRole("link", { name: available[0].title, exact: true });
      await target.focus();
      await expect(target).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(page).toHaveURL(new RegExp(`category=${available[0].id}$`));
      await expect(target).toHaveAttribute("aria-current", "true");
    });

    test("el enlace de categoría de una página individual lleva al listado filtrado", async ({ page }) => {
      const item = list[0];
      await visit(page, itemHref(item));
      const category = categories.find((candidate) => candidate.id === item.category);
      await page.getByRole("main").getByRole("link", { name: category?.title ?? "", exact: true }).click();
      await expect(page).toHaveURL(new RegExp(`category=${item.category}$`));
      await expect(cards(page).first()).toBeVisible();
      for (const href of await listedHrefs(page)) {
        const listed = list.find((candidate) => itemHref(candidate) === href);
        expect(listed && itemCategoryIds(listed)).toContain(item.category);
      }
    });
  });
}

test.describe("bloques", () => {
  test("el listado muestra el estado vacío cuando no hay bloques publicados", async ({ page }) => {
    test.skip(blocks.length > 0, "ya existen bloques publicados");
    await visit(page, "/blocks");
    await expect(page.getByRole("heading", { level: 1, name: "Blocks" })).toBeVisible();
    await expect(page.getByText("No blocks have been published yet.")).toBeVisible();
    await expect(page.getByRole("main").getByRole("link", { name: "Browse components" })).toHaveAttribute("href", "/components");
    await expect(filterNav(page)).toHaveCount(0);
    await expect(cards(page)).toHaveCount(0);
    const crumbs = page.getByRole("navigation", { name: "Breadcrumb" });
    await expect(crumbs.getByRole("listitem")).toHaveText([/Home/, /^\/?\s*Blocks$/]);
  });

  test("con bloques publicados el listado los muestra", async ({ page }) => {
    test.skip(blocks.length === 0, "todavía no hay bloques publicados");
    await visit(page, "/blocks");
    expect(await listedHrefs(page)).toEqual(blocks.map(itemHref));
  });
});

test.describe("HTTP 404 y borradores", () => {
  const unknown = "this-item-does-not-exist";

  test("slugs inexistentes devuelven 404 en ambos tipos", async ({ request }) => {
    for (const kind of kinds) {
      expect((await request.get(`${kindRoutes[kind].path}/${unknown}`)).status()).toBe(404);
    }
  });

  test("un slug de otro tipo y las variantes de mayúsculas devuelven 404", async ({ request }) => {
    for (const item of publicItems) {
      const other = item.kind === "component" ? "block" : "component";
      expect((await request.get(`${kindRoutes[other].path}/${item.slug}`)).status(), `${item.id} bajo ${other}`).toBe(404);
      expect((await request.get(`${itemHref(item)}x`)).status()).toBe(404);
      if (item.slug !== item.slug.toUpperCase()) expect((await request.get(`${kindRoutes[item.kind].path}/${item.slug.toUpperCase()}`)).status()).toBe(404);
    }
  });

  test("los borradores del código fuente no son accesibles ni aparecen en los listados", async ({ page, request }) => {
    for (const draft of draftItems()) {
      expect((await request.get(`${kindRoutes[draft.kind].path}/${draft.slug}`)).status(), draft.id).toBe(404);
      await visit(page, kindRoutes[draft.kind].path);
      expect(await listedHrefs(page)).not.toContain(`${kindRoutes[draft.kind].path}/${draft.slug}`);
    }
    for (const item of publicItems) expect(item.status).not.toBe("draft");
  });

  test("las páginas 404 no exponen localhost ni datos internos", async ({ request }) => {
    const html = await (await request.get(`/components/${unknown}`)).text();
    expect(html).not.toMatch(/localhost|127\.0\.0\.1|registry\.json/);
  });
});

test.describe("enlaces internos", () => {
  test("todos los enlaces internos del catálogo apuntan a rutas que responden 200", async ({ page, request }) => {
    const pages = ["/", "/components", "/blocks", ...publicItems.map(itemHref)];
    const targets = new Set<string>();
    for (const route of pages) {
      await visit(page, route);
      const hrefs = await page.locator("a[href]").evaluateAll((links) => links.map((link) => link.getAttribute("href") ?? ""));
      for (const href of hrefs) if (href.startsWith("/") && !href.startsWith("//")) targets.add(href.split("#")[0]);
      for (const href of hrefs) expect(href, `enlace absoluto o local en ${route}`).not.toMatch(/localhost|127\.0\.0\.1/);
    }
    expect(targets.size).toBeGreaterThan(0);
    for (const href of targets) expect((await request.get(href)).status(), href).toBe(200);
  });

  test("la página principal enlaza a Components y Blocks y conserva el playground", async ({ page }) => {
    await visit(page, "/");
    const nav = page.getByRole("navigation", { name: "Primary" });
    await expect(nav.getByRole("link", { name: "Components" })).toHaveAttribute("href", "/components");
    await expect(page.locator("main").getByRole("link", { name: "Blocks" })).toHaveAttribute("href", "/blocks");
    await expect(nav.getByRole("link", { name: "Playground" })).toHaveAttribute("href", "/playground");
    await nav.getByRole("link", { name: "Components" }).click();
    await expect(page).toHaveURL(/\/components$/);
    await page.getByRole("navigation", { name: "Catalog" }).getByRole("link", { name: "Blocks" }).click();
    await expect(page).toHaveURL(/\/blocks$/);
    await expect(page.getByRole("navigation", { name: "Catalog" }).getByRole("link", { name: "Blocks" })).toHaveAttribute("aria-current", "page");
  });

  test("navegar desde el listado a un item y volver con el historial", async ({ page }) => {
    await visit(page, "/components");
    const item = components[0];
    await cards(page).first().getByRole("link", { name: displayTitle(item) }).click();
    await expect(page).toHaveURL(new RegExp(`${itemHref(item)}$`));
    await expect(page.getByRole("navigation", { name: "Catalog" }).getByRole("link", { name: "Components" })).toHaveAttribute("aria-current", "true");
    await page.goBack();
    await expect(page).toHaveURL(/\/components$/);
    await expect(cards(page)).toHaveCount(components.length);
  });
});

test.describe("metadatos", () => {
  async function head(page: Page) {
    return page.evaluate(() => ({
      title: document.title,
      description: document.querySelector('meta[name="description"]')?.getAttribute("content") ?? null,
      canonical: Array.from(document.querySelectorAll('link[rel="canonical"]')).map((link) => link.getAttribute("href")),
      og: Object.fromEntries(Array.from(document.querySelectorAll('meta[property^="og:"]')).map((meta) => [meta.getAttribute("property"), meta.getAttribute("content")])),
    }));
  }

  function expectCanonical(meta: Awaited<ReturnType<typeof head>>, pathname: string) {
    if (siteUrl) {
      expect(meta.canonical).toEqual([`${siteUrl}${pathname}`]);
      expect(meta.og["og:url"]).toBe(`${siteUrl}${pathname}`);
      return;
    }
    for (const value of [...meta.canonical, meta.og["og:url"]].filter(Boolean)) {
      expect(value).toMatch(new RegExp(`^https?://(?!localhost|127\\.0\\.0\\.1).+${pathname}$`));
    }
  }

  test("los listados tienen título, descripción y Open Graph", async ({ page }) => {
    for (const kind of kinds) {
      const { label, path: href } = kindRoutes[kind];
      await visit(page, href);
      const meta = await head(page);
      expect(meta.title).toBe(`${label} | MT UI`);
      expect(meta.description?.length).toBeGreaterThan(0);
      expect(meta.og["og:title"]).toBe(`${label} | MT UI`);
      expect(meta.og["og:description"]).toBe(meta.description);
      expect(meta.og["og:site_name"]).toBe("MT UI");
      expectCanonical(meta, href);
    }
  });

  test("cada item deriva sus metadatos del catálogo y de sus overrides editoriales", async ({ page }) => {
    for (const item of publicItems) {
      await visit(page, itemHref(item));
      const meta = await head(page);
      const title = item.seo?.title ?? displayTitle(item);
      const description = item.seo?.description ?? item.description;
      expect(meta.title).toBe(`${title} | MT UI`);
      expect(meta.description).toBe(description);
      expect(meta.og["og:title"]).toBe(`${title} | MT UI`);
      expect(meta.og["og:description"]).toBe(description);
      expect(meta.og["og:type"]).toBe("website");
      expectCanonical(meta, itemHref(item));
    }
  });

  test("sin dominio configurado no se inventan URLs absolutas", async ({ request }) => {
    test.skip(Boolean(siteUrl), "MT_UI_SITE_URL está definida: se valida el canónico exacto");
    for (const route of ["/components", ...publicItems.map(itemHref)]) {
      const html = await (await request.get(route)).text();
      expect(html).not.toMatch(/rel="canonical"|og:url|localhost|127\.0\.0\.1/);
    }
  });
});

test.describe("temas en el catálogo", () => {
  test("la preferencia se aplica y viaja entre listado y página individual", async ({ page }) => {
    await visit(page, "/components");
    await page.locator("label", { hasText: "Dark" }).click();
    await expect(page.locator("html")).toHaveClass(/(^|\s)dark(\s|$)/);
    await expect(page.getByTestId("theme-effective")).toHaveText("Effective theme: dark");
    await page.getByRole("main").getByRole("link", { name: displayTitle(components[0]) }).click();
    await ready(page);
    await expect(page.locator("html")).toHaveClass(/(^|\s)dark(\s|$)/);
    await expect(page.getByRole("radio", { name: "Dark" })).toBeChecked();
  });

  for (const theme of ["light", "dark"] as const) {
    test(`el catálogo carga sin errores en el tema ${theme}`, async ({ page }) => {
      const errors = watchErrors(page);
      await presetTheme(page, theme);
      for (const route of ["/components", "/blocks", itemHref(components[0])]) {
        await visit(page, route);
        await page.waitForLoadState("networkidle");
      }
      expect(errors).toEqual([]);
    });
  }
});

test.describe("sin errores de hidratación al filtrar", () => {
  test("filtrar y navegar no registra errores", async ({ page }) => {
    const errors = watchErrors(page);
    await visit(page, "/components?category=does-not-exist");
    await page.waitForLoadState("networkidle");
    await visit(page, "/components");
    for (const category of categoriesWithItems(components, categories)) {
      await filterNav(page).getByRole("link", { name: category.title, exact: true }).click();
      await expect(filterNav(page).getByRole("link", { name: category.title, exact: true })).toHaveAttribute("aria-current", "true");
    }
    expect(errors).toEqual([]);
  });
});
