import { expect, test, type Page } from "@playwright/test";

import { presetTheme, routes, themes, visit } from "./support";

const viewports = [
  { width: 375, height: 812 },
  { width: 768, height: 1024 },
  { width: 1024, height: 768 },
  { width: 1440, height: 900 },
];

async function horizontalMetrics(page: Page) {
  return page.evaluate(() => {
    const root = document.documentElement;
    const main = document.querySelector("main");
    const box = main?.getBoundingClientRect();
    return {
      viewport: window.innerWidth,
      documentWidth: root.scrollWidth,
      bodyWidth: document.body.scrollWidth,
      mainLeft: box?.left ?? null,
      mainRight: box?.right ?? null,
    };
  });
}

async function undersizedTargetsWithoutSpacing(page: Page, selector: string) {
  return page.evaluate((query) => {
    const targets = Array.from(document.querySelectorAll(query)).map((element) => ({ element, box: element.getBoundingClientRect() }));
    const problems: string[] = [];
    for (const { element, box } of targets) {
      if (box.width >= 24 && box.height >= 24) continue;
      const cx = box.left + box.width / 2;
      const cy = box.top + box.height / 2;
      for (const other of targets) {
        if (other.element === element) continue;
        const nx = Math.max(other.box.left, Math.min(cx, other.box.right));
        const ny = Math.max(other.box.top, Math.min(cy, other.box.bottom));
        if (Math.hypot(nx - cx, ny - cy) < 12) problems.push(`${element.textContent?.trim()} / ${other.element.textContent?.trim()}`);
      }
    }
    return problems;
  }, selector);
}

async function escapingElements(page: Page) {
  return page.evaluate(() => {
    const viewport = window.innerWidth;
    const clipsInline = (value: string) => value === "auto" || value === "scroll";
    const result: string[] = [];
    for (const element of Array.from(document.querySelectorAll("body *"))) {
      const style = getComputedStyle(element);
      if (style.display === "none" || style.visibility === "hidden" || element.closest("[aria-hidden=true]")) continue;
      const rect = element.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue;
      if (rect.left >= -0.5 && rect.right <= viewport + 0.5) continue;
      let scroller: Element | null = element.parentElement;
      let contained = false;
      while (scroller && scroller !== document.body) {
        if (clipsInline(getComputedStyle(scroller).overflowX)) {
          const box = scroller.getBoundingClientRect();
          contained = box.left >= -0.5 && box.right <= viewport + 0.5;
          break;
        }
        scroller = scroller.parentElement;
      }
      if (!contained) {
        const label = `${element.tagName.toLowerCase()}${element.id ? `#${element.id}` : ""}.${String(element.className).slice(0, 60)}`;
        result.push(`${label} [${Math.round(rect.left)}..${Math.round(rect.right)}]`);
      }
    }
    return result;
  });
}

for (const theme of themes) {
  for (const viewport of viewports) {
    test.describe(`${theme} ${viewport.width}px`, () => {
      test.use({ viewport, colorScheme: theme });

      for (const route of routes) {
        test(`${route} no desborda horizontalmente`, async ({ page }) => {
          await presetTheme(page, theme);
          await visit(page, route);
          const metrics = await horizontalMetrics(page);
          expect(metrics.documentWidth, "scrollWidth del documento").toBeLessThanOrEqual(metrics.viewport);
          expect(metrics.bodyWidth, "scrollWidth del body").toBeLessThanOrEqual(metrics.viewport);
          expect(metrics.mainLeft, "main a la izquierda").toBeGreaterThanOrEqual(0);
          expect(metrics.mainRight, "main a la derecha").toBeLessThanOrEqual(metrics.viewport);
          expect(await escapingElements(page), "elementos fuera del viewport sin contenedor desplazable").toEqual([]);
        });
      }

      test("el diálogo del playground queda dentro del viewport", async ({ page }) => {
        await presetTheme(page, theme);
        await visit(page, "/playground");
        await page.getByRole("button", { name: "Editar nombre" }).click();
        const dialog = page.getByRole("dialog", { name: "Editar nombre" });
        await expect(dialog).toBeVisible();
        await expect(dialog).toHaveCSS("opacity", "1");
        const box = await dialog.boundingBox();
        if (!box) throw new Error("el diálogo no tiene caja");
        expect(box.x).toBeGreaterThanOrEqual(0);
        expect(box.y).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width).toBeLessThanOrEqual(viewport.width);
        expect(box.y + box.height).toBeLessThanOrEqual(viewport.height);
        const metrics = await horizontalMetrics(page);
        expect(metrics.documentWidth).toBeLessThanOrEqual(metrics.viewport);
        await page.keyboard.press("Escape");
        await expect(dialog).toBeHidden();
      });
    });
  }
}

test.describe("regresión de 722 px en móvil", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test("Foundations no vuelve a ensanchar la página a 722 px", async ({ page }) => {
    await visit(page, "/playground/foundations");
    const metrics = await horizontalMetrics(page);
    expect(metrics.documentWidth, "la página midió más que el viewport (regresión histórica: 722 px)").toBe(375);
    expect(metrics.mainRight).toBeLessThanOrEqual(375);

    const widest = await page.evaluate(() =>
      Math.max(...Array.from(document.querySelectorAll("main section")).map((section) => section.getBoundingClientRect().width)),
    );
    expect(widest, "ancho de las secciones").toBeLessThanOrEqual(375);
  });
});

test.describe("desplazamiento interno en móvil", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test("la tabla de contraste y el bloque de código se desplazan por dentro", async ({ page }) => {
    await visit(page, "/playground/foundations");
    const wrapper = page.getByRole("table", { name: /Pares de contraste/ }).locator("xpath=..");
    const table = await wrapper.evaluate((element) => ({
      overflowX: getComputedStyle(element).overflowX,
      clientWidth: element.clientWidth,
      scrollWidth: element.scrollWidth,
    }));
    expect(table.overflowX).toMatch(/auto|scroll/);
    expect(table.scrollWidth, "la tabla es más ancha que su contenedor").toBeGreaterThan(table.clientWidth);
    expect(table.clientWidth).toBeLessThanOrEqual(375);

    await page.goto("/playground");
    const pre = page.locator("pre").first();
    const code = await pre.evaluate((element) => ({
      overflowX: getComputedStyle(element).overflowX,
      clientWidth: element.clientWidth,
      scrollWidth: element.scrollWidth,
    }));
    expect(code.overflowX).toMatch(/auto|scroll/);
    expect(code.scrollWidth).toBeGreaterThan(code.clientWidth);
    expect(code.clientWidth).toBeLessThanOrEqual(375);
    const documentWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(documentWidth).toBe(375);
  });

  test("el contenedor de la tabla se puede desplazar", async ({ page }) => {
    await visit(page, "/playground/foundations");
    const wrapper = page.getByRole("table", { name: /Pares de contraste/ }).locator("xpath=..");
    const moved = await wrapper.evaluate((element) => {
      element.scrollLeft = element.scrollWidth;
      return element.scrollLeft;
    });
    expect(moved).toBeGreaterThan(0);
  });
});

test.describe("navegación en móvil", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test("los enlaces de secciones son visibles, caben en pantalla y funcionan", async ({ page }) => {
    await visit(page, "/playground/foundations");
    const links = page.getByRole("navigation", { name: "Secciones" }).getByRole("link");
    const count = await links.count();
    expect(count).toBeGreaterThan(0);
    for (let index = 0; index < count; index += 1) {
      const link = links.nth(index);
      await expect(link).toBeVisible();
      const box = await link.boundingBox();
      if (!box) throw new Error("enlace sin caja");
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(375);
    }
    expect(await undersizedTargetsWithoutSpacing(page, "nav[aria-label=Secciones] a"), "WCAG 2.5.8: objetivos menores de 24 px sin espacio suficiente").toEqual([]);
    await links.last().click();
    const href = await links.last().getAttribute("href");
    await expect(page).toHaveURL(new RegExp(`${href}$`));
    const metrics = await horizontalMetrics(page);
    expect(metrics.documentWidth).toBeLessThanOrEqual(375);
  });

  test("el selector de tema es utilizable en móvil", async ({ page }) => {
    await visit(page, "/playground");
    const group = page.getByRole("group", { name: "Tema" });
    for (const label of ["Claro", "Oscuro", "Sistema"]) {
      const box = await page.locator("label", { hasText: label }).boundingBox();
      if (!box) throw new Error(`sin caja: ${label}`);
      expect(box.x + box.width).toBeLessThanOrEqual(375);
      expect(box.height).toBeGreaterThanOrEqual(24);
    }
    await expect(group.getByRole("radio")).toHaveCount(3);
  });
});

test.use({ locale: "es-AR" });
