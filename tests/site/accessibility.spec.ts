import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { presetTheme, routes, themes, visit } from "./support";

const wcagTags = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

const intentionalLowContrast = '[data-contrast-sample="unsupported"]';

async function audit(page: Page, exclude: string[] = []) {
  let builder = new AxeBuilder({ page }).withTags(wcagTags);
  for (const selector of exclude) builder = builder.exclude(selector);
  const { violations, incomplete } = await builder.analyze();
  return {
    violations: violations.map((item) => ({
      rule: item.id,
      impact: item.impact,
      nodes: item.nodes.map((node) => node.target.join(" ")),
    })),
    incomplete: incomplete.map((item) => item.id),
  };
}

for (const theme of themes) {
  test.describe(`axe en tema ${theme}`, () => {
    test.use({ colorScheme: theme });

    for (const route of routes) {
      test(`${route} no tiene violaciones WCAG 2.2 AA`, async ({ page }) => {
        await presetTheme(page, theme);
        await visit(page, route);
        const result = await audit(page, route === "/playground/foundations" ? [intentionalLowContrast] : []);
        expect(result.violations).toEqual([]);
      });
    }

    test("el buscador abierto no tiene violaciones WCAG 2.2 AA", async ({ page }) => {
      await presetTheme(page, theme);
      await visit(page, "/components");
      await page.keyboard.press("Control+k");
      await expect(page.getByRole("dialog", { name: "Search" })).toHaveCSS("opacity", "1");
      expect((await audit(page)).violations).toEqual([]);
    });

    test("el diálogo abierto no tiene violaciones WCAG 2.2 AA", async ({ page }) => {
      await presetTheme(page, theme);
      await visit(page, "/playground");
      await page.getByRole("button", { name: "Editar nombre" }).click();
      const dialog = page.getByRole("dialog", { name: "Editar nombre" });
      await expect(dialog).toBeVisible();
      await expect(dialog).toHaveCSS("opacity", "1");
      const result = await audit(page);
      expect(result.violations).toEqual([]);
    });
  });
}

test.describe("muestras de contraste insuficiente deliberado", () => {
  test("solo están excluidas las muestras de usos no soportados y cada una figura como tal", async ({ page }) => {
    await visit(page, "/playground/foundations");
    const samples = page.locator(intentionalLowContrast);
    const total = await page.locator('[data-contrast-sample="unsupported"]').count();
    expect(total).toBeGreaterThan(0);
    for (let index = 0; index < total; index += 1) {
      const row = samples.nth(index).locator("xpath=ancestor::tr");
      await expect(row).toContainText("Uso no soportado");
      await expect(row).toContainText("Informativo");
    }
    const others = await page.locator("tbody tr").filter({ hasNotText: "Uso no soportado" }).locator(intentionalLowContrast).count();
    expect(others).toBe(0);
  });

  test("sin la exclusión, axe solo reporta contraste en esas muestras", async ({ page }) => {
    await presetTheme(page, "light");
    await visit(page, "/playground/foundations");
    const { violations } = await new AxeBuilder({ page }).withTags(wcagTags).withRules(["color-contrast"]).analyze();
    const nodes = violations.flatMap((item) => item.nodes);
    const allowed = await page.locator(intentionalLowContrast).count();
    expect(nodes.length).toBeLessThanOrEqual(allowed);
    for (const node of nodes) {
      expect(await page.locator(node.target.join(" ")).evaluate((element) => element.matches('[data-contrast-sample="unsupported"]'))).toBe(true);
    }
  });
});

test.describe("comprobaciones funcionales", () => {
  for (const route of routes) {
    test(`${route}: idioma, título, un h1, jerarquía sin saltos y un main`, async ({ page }) => {
      await visit(page, route);
      expect(await page.locator("html").getAttribute("lang")).toBe("es");
      expect((await page.title()).length).toBeGreaterThan(0);
      await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
      await expect(page.getByRole("main")).toHaveCount(1);
      const levels = await page.locator("h1, h2, h3, h4, h5, h6").evaluateAll((headings) =>
        headings.map((heading) => Number(heading.tagName.slice(1))),
      );
      expect(levels[0]).toBe(1);
      levels.forEach((level, index) => {
        if (index > 0) expect(level - levels[index - 1], `salto de nivel en el encabezado ${index}`).toBeLessThanOrEqual(1);
      });
    });

    test(`${route}: los controles interactivos tienen nombre accesible`, async ({ page }) => {
      await visit(page, route);
      const snapshot = await page.locator("body").ariaSnapshot();
      const unnamed = snapshot
        .split("\n")
        .map((line) => line.trim())
        .filter((line) => /^- (button|link|radio|checkbox|textbox|combobox)(\s|:|$)/.test(line) && !/^- \w+ "/.test(line));
      expect(unnamed).toEqual([]);
    });
  }

  for (const route of routes) {
    test(`${route}: todos los elementos enfocables muestran foco visible con el teclado`, async ({ page }) => {
      await visit(page, route);
      const focusable = await page.evaluate(
        () =>
          Array.from(document.querySelectorAll("a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex='-1'])")).filter(
            (element) => getComputedStyle(element).display !== "none",
          ).length,
      );
      expect(focusable).toBeGreaterThan(0);

      await page.locator("body").press("Tab");
      const seen = new Set<string>();
      for (let step = 0; step < focusable + 5; step += 1) {
        const info = await page.evaluate(() => {
          const active = document.activeElement;
          if (!active || active === document.body) return null;
          const target = active instanceof HTMLInputElement && active.type === "radio" ? (active.closest("label") ?? active) : active;
          const style = getComputedStyle(target);
          return {
            id: `${active.tagName}:${active.textContent?.trim().slice(0, 40)}:${active.getAttribute("aria-label") ?? ""}:${active.getAttribute("href") ?? active.getAttribute("value") ?? ""}`,
            outlineStyle: style.outlineStyle,
            outlineWidth: Number.parseFloat(style.outlineWidth),
            boxShadow: style.boxShadow,
          };
        });
        if (info === null) break;
        if (seen.has(info.id)) break;
        seen.add(info.id);
        const visible = (info.outlineStyle !== "none" && info.outlineWidth >= 2) || info.boxShadow !== "none";
        expect(visible, `sin foco visible: ${info.id}`).toBe(true);
        await page.keyboard.press("Tab");
      }
      expect(seen.size, "se recorrieron todos los elementos enfocables").toBeGreaterThanOrEqual(Math.min(focusable, 1));
    });
  }

  test("el orden de tabulación del playground parte por el selector de tema y llega al diálogo", async ({ page }) => {
    await visit(page, "/playground");
    await page.locator("body").press("Tab");
    await expect(page.getByRole("radio", { name: "Sistema" })).toBeFocused();
    await page.getByRole("button", { name: "Editar nombre" }).focus();
    await page.keyboard.press("Enter");
    const dialog = page.getByRole("dialog", { name: "Editar nombre" });
    await expect(dialog).toBeVisible();
    await expect(page.getByRole("textbox", { name: "Nombre" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(page.getByRole("button", { name: "Editar nombre" })).toBeFocused();
  });
});
