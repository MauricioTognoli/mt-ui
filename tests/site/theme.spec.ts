import { expect, test, type Page } from "@playwright/test";

import { effective, presetTheme, ready, routes, storageKey, themes, visit, watchErrors } from "./support";

const labels = { light: "Claro", dark: "Oscuro", system: "Sistema" } as const;

function colorScheme(page: Page) {
  return page.evaluate(() => document.documentElement.style.colorScheme);
}

function stored(page: Page) {
  return page.evaluate((key) => window.localStorage.getItem(key), storageKey);
}

function choose(page: Page, option: keyof typeof labels) {
  return page.locator("label", { hasText: labels[option] }).click();
}

async function expectApplied(page: Page, theme: "light" | "dark") {
  await expect(page.locator("html")).toHaveClass(theme === "dark" ? /(^|\s)dark(\s|$)/ : /^(?!.*\bdark\b).*$/);
  await expect.poll(() => colorScheme(page)).toBe(theme);
  await expect(page.getByTestId("theme-effective")).toHaveText(`Tema efectivo: ${theme === "dark" ? "oscuro" : "claro"}`);
}

for (const system of themes) {
  test.describe(`primera visita con sistema ${system}`, () => {
    test.use({ colorScheme: system });

    test("aplica el tema del sistema, sin preferencia guardada y con Sistema seleccionado", async ({ page }) => {
      await visit(page, "/playground");
      await expectApplied(page, system);
      await expect(page.getByRole("radio", { name: labels.system })).toBeChecked();
      expect(await stored(page)).toBeNull();
    });

    test("el tema correcto está aplicado antes de hidratar (solo con el script inline)", async ({ page }) => {
      await page.route("**/_next/static/chunks/**", (route) => route.abort());
      await page.goto("/playground");
      expect(await effective(page)).toBe(system);
      expect(await colorScheme(page)).toBe(system);
    });
  });
}

test.describe("preferencia manual", () => {
  test.use({ colorScheme: "light" });

  for (const theme of themes) {
    test(`elegir ${theme} se aplica, se guarda y persiste al recargar`, async ({ page }) => {
      await visit(page, "/playground");
      await choose(page, theme);
      await expectApplied(page, theme);
      await expect(page.getByRole("radio", { name: labels[theme] })).toBeChecked();
      expect(await stored(page)).toBe(theme);

      await page.reload();
      await ready(page);
      await expectApplied(page, theme);
      await expect(page.getByRole("radio", { name: labels[theme] })).toBeChecked();
    });

    test(`la preferencia ${theme} se conserva al cambiar el tema del sistema`, async ({ page }) => {
      await visit(page, "/playground");
      await choose(page, theme);
      await expectApplied(page, theme);

      await page.emulateMedia({ colorScheme: "dark" });
      await expectApplied(page, theme);
      await page.emulateMedia({ colorScheme: "light" });
      await expectApplied(page, theme);
    });

    test(`la preferencia ${theme} se conserva entre rutas`, async ({ page }) => {
      await visit(page, "/playground");
      await choose(page, theme);
      await expectApplied(page, theme);
      await page.getByRole("link", { name: /Fundamentos →/ }).click();
      await expect(page).toHaveURL(/\/playground\/foundations$/);
      await ready(page);
      await expectApplied(page, theme);
    });
  }

  test("volver a Sistema sigue al sistema operativo y reacciona a sus cambios", async ({ page }) => {
    await visit(page, "/playground");
    await choose(page, "dark");
    await expectApplied(page, "dark");

    await choose(page, "system");
    await expectApplied(page, "light");
    expect(await stored(page)).toBe("system");

    await page.emulateMedia({ colorScheme: "dark" });
    await expectApplied(page, "dark");
    await page.emulateMedia({ colorScheme: "light" });
    await expectApplied(page, "light");

    await page.reload();
    await ready(page);
    await expect(page.getByRole("radio", { name: labels.system })).toBeChecked();
    await expectApplied(page, "light");
  });

  test("una preferencia guardada manda sobre el sistema desde la primera carga", async ({ page }) => {
    await presetTheme(page, "dark");
    await page.route("**/_next/static/chunks/**", (route) => route.abort());
    await page.goto("/playground");
    expect(await effective(page)).toBe("dark");
    expect(await colorScheme(page)).toBe("dark");
  });
});

test.describe("selector por teclado", () => {
  test.use({ colorScheme: "light" });

  test("las flechas cambian el tema y el foco queda visible", async ({ page }) => {
    await visit(page, "/playground");
    const light = page.getByRole("radio", { name: labels.light });
    await light.focus();
    await expect(light).toBeFocused();

    await page.keyboard.press("ArrowRight");
    const dark = page.getByRole("radio", { name: labels.dark });
    await expect(dark).toBeFocused();
    await expect(dark).toBeChecked();
    await expectApplied(page, "dark");

    const outline = await dark.evaluate((input) => {
      const style = getComputedStyle(input.closest("label") as HTMLElement);
      return { style: style.outlineStyle, width: Number.parseFloat(style.outlineWidth) };
    });
    expect(outline.style).not.toBe("none");
    expect(outline.width).toBeGreaterThanOrEqual(2);

    await page.keyboard.press("ArrowRight");
    await expect(page.getByRole("radio", { name: labels.system })).toBeChecked();
    await expectApplied(page, "light");

    await page.keyboard.press("ArrowLeft");
    await expect(dark).toBeChecked();
    await expectApplied(page, "dark");
  });

  test("el selector es un grupo con nombre y tres opciones", async ({ page }) => {
    await visit(page, "/playground");
    const group = page.getByRole("group", { name: "Tema" });
    await expect(group.getByRole("radio")).toHaveCount(3);
  });
});

test.describe("hidratación", () => {
  for (const system of themes) {
    for (const route of routes) {
      test.describe(`${route} con sistema ${system}`, () => {
        test.use({ colorScheme: system });

        test("carga sin errores de consola ni de hidratación", async ({ page }) => {
          const errors = watchErrors(page);
          await visit(page, route);
          await page.waitForLoadState("networkidle");
          expect(errors).toEqual([]);
        });
      });
    }
  }
});

test.use({ locale: "es-AR" });
