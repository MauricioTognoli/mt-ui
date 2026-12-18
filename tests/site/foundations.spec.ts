import { expect, test, type Page } from "@playwright/test";

import { contrastPairs, measurePair } from "../../scripts/lib/contrast-pairs.mjs";
import { expectSameColor, presetTheme, themes, tokens, visit, type Theme } from "./support";

const pairs = contrastPairs();
const statusText = { pass: "Cumple", fail: "No cumple", info: "Informativo" } as const;

async function tokenNames(page: Page) {
  const labels = await page.locator('button[aria-label^="Copiar valor OKLCH de "]').evaluateAll((buttons) =>
    buttons.map((button) => button.getAttribute("aria-label") ?? ""),
  );
  return labels.map((label) => label.replace("Copiar valor OKLCH de ", ""));
}

function copyButton(page: Page, label: string) {
  return page.getByRole("button", { name: label, exact: true });
}

function statusOf(page: Page, label: string) {
  return copyButton(page, label).locator("xpath=following-sibling::*[@role='status']");
}

test.describe("navegación", () => {
  test("la ruta responde y presenta su estructura", async ({ page }) => {
    const response = await page.goto("/playground/foundations");
    expect(response?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1, name: "Bases del diseño." })).toBeVisible();
    await expect(page.getByRole("link", { name: /← Playground/ })).toBeVisible();
  });

  test("cada enlace de la navegación lleva a una sección existente", async ({ page }) => {
    await visit(page, "/playground/foundations");
    const nav = page.getByRole("navigation", { name: "Secciones" });
    const links = nav.getByRole("link");
    const count = await links.count();
    expect(count).toBeGreaterThan(0);

    const sections = await page.locator("main section[id]").count();
    expect(count, "un enlace por sección").toBe(sections);

    for (let index = 0; index < count; index += 1) {
      const link = links.nth(index);
      const name = (await link.textContent())?.trim() ?? "";
      const href = await link.getAttribute("href");
      expect(href).toMatch(/^#[\w-]+$/);
      await link.click();
      await expect(page).toHaveURL(new RegExp(`${href}$`));
      const heading = page.getByRole("heading", { level: 2, name, exact: true });
      await expect(heading, `sección ${name}`).toBeInViewport();
    }
  });

  test("la página enlaza de vuelta al playground", async ({ page }) => {
    await visit(page, "/playground/foundations");
    await page.getByRole("link", { name: /← Playground/ }).click();
    await expect(page).toHaveURL(/\/playground$/);
  });
});

for (const theme of themes) {
  test.describe(`tokens en tema ${theme}`, () => {
    test.use({ colorScheme: theme });

    test("los valores mostrados y las variables CSS coinciden con registry.json", async ({ page }) => {
      await visit(page, "/playground/foundations");
      const names = await tokenNames(page);
      expect(names.length, "tokens mostrados").toBeGreaterThan(0);

      for (const name of names) {
        const expected = tokens[theme][name];
        expect(expected, `${name} no existe en registry.json`).toBeDefined();
        await expect(copyButton(page, `Copiar valor OKLCH de ${name}`).locator("span:visible"), name).toHaveText(expected);
        await expectSameColor(page, `var(--${name})`, expected, `--${name}`);
      }
    });

    test("alternar el tema cambia los valores mostrados", async ({ page }) => {
      await visit(page, "/playground/foundations");
      const other: Theme = theme === "light" ? "dark" : "light";
      const names = (await tokenNames(page)).filter((name) => tokens.light[name] !== tokens.dark[name]);
      expect(names.length).toBeGreaterThan(0);

      await page.locator("label", { hasText: other === "dark" ? "Oscuro" : "Claro" }).click();
      await expect(page.locator("html")).toHaveClass(other === "dark" ? /\bdark\b/ : /^(?!.*\bdark\b)/);

      for (const name of names) {
        const shown = page
          .getByRole("button", { name: `Copiar valor OKLCH de ${name}`, exact: true })
          .locator("span:visible");
        await expect(shown, name).toHaveText(tokens[other][name]);
      }
    });
  });
}

test.describe("copiar al portapapeles", () => {
  test.use({ permissions: ["clipboard-read", "clipboard-write"], colorScheme: "light" });

  async function clipboard(page: Page) {
    return page.evaluate(() => navigator.clipboard.readText());
  }

  test("copia la variable CSS, el valor y la clase de Tailwind con feedback", async ({ page }) => {
    await visit(page, "/playground/foundations");

    const cases = [
      { label: "Copiar variable CSS de primary", expected: "--primary" },
      { label: "Copiar valor OKLCH de primary", expected: tokens.light.primary },
      { label: "Copiar clase de Tailwind bg-primary", expected: "bg-primary" },
      { label: "Copiar clase de Tailwind text-primary-foreground", expected: "text-primary-foreground" },
      { label: "Copiar clase de Tailwind outline-ring", expected: "outline-ring" },
    ];
    for (const item of cases) {
      await copyButton(page, item.label).click();
      await expect(statusOf(page, item.label)).toHaveText("Copiado");
      expect(await clipboard(page), item.label).toBe(item.expected);
    }
  });

  test("el feedback de copiado desaparece solo", async ({ page }) => {
    await visit(page, "/playground/foundations");
    const label = "Copiar variable CSS de background";
    await copyButton(page, label).click();
    await expect(statusOf(page, label)).toHaveText("Copiado");
    await expect(statusOf(page, label)).toHaveText("", { timeout: 6_000 });
  });

  test("con el tema oscuro copia el valor oscuro", async ({ page }) => {
    await presetTheme(page, "dark");
    await visit(page, "/playground/foundations");
    await copyButton(page, "Copiar valor OKLCH de primary").click();
    expect(await clipboard(page)).toBe(tokens.dark.primary);
  });
});

test.describe("fallo del portapapeles", () => {
  test("muestra el error cuando no hay forma de copiar", async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "clipboard", {
        value: { writeText: () => Promise.reject(new DOMException("denegado", "NotAllowedError")) },
        configurable: true,
      });
      document.execCommand = () => false;
    });
    await visit(page, "/playground/foundations");
    const label = "Copiar variable CSS de primary";
    await copyButton(page, label).click();
    await expect(statusOf(page, label)).toHaveText("No se pudo copiar");
  });

  test("usa el método alternativo cuando la API del portapapeles falla", async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "clipboard", {
        value: { writeText: () => Promise.reject(new DOMException("denegado", "NotAllowedError")) },
        configurable: true,
      });
      const copied: string[] = [];
      (window as unknown as { __copied: string[] }).__copied = copied;
      document.execCommand = (command: string) => {
        const area = document.activeElement;
        if (command === "copy" && area instanceof HTMLTextAreaElement) copied.push(area.value);
        return command === "copy";
      };
    });
    await visit(page, "/playground/foundations");
    const label = "Copiar clase de Tailwind bg-primary";
    await copyButton(page, label).click();
    await expect(statusOf(page, label)).toHaveText("Copiado");
    expect(await page.evaluate(() => (window as unknown as { __copied: string[] }).__copied)).toEqual(["bg-primary"]);
  });
});

for (const theme of themes) {
  test(`contraste en tema ${theme}: la tabla coincide con la lógica compartida`, async ({ page }) => {
    await presetTheme(page, theme);
    await visit(page, "/playground/foundations");
    const table = page.getByRole("table", { name: `Pares de contraste en el tema ${theme === "light" ? "claro" : "oscuro"}` });
    const rows = table.locator("tbody tr");
    await expect(rows).toHaveCount(pairs.length);

    const cells = await rows.evaluateAll((trs) =>
      trs.map((tr) => Array.from(tr.querySelectorAll("td")).map((td) => td.textContent?.replace(/\s+/g, " ").trim() ?? "")),
    );
    pairs.forEach((pair, index) => {
      const { ratio, min, status } = measurePair(pair, tokens[theme]);
      const [, foreground, , shownRatio, threshold, result] = cells[index];
      expect(foreground, pair.id).toBe(pair.fg);
      expect(shownRatio, pair.id).toBe(`${ratio.toFixed(2)}:1`);
      expect(threshold, pair.id).toBe(min === null ? "sin umbral" : `${min}:1`);
      expect(result, pair.id).toContain(statusText[status]);
    });
    expect(cells.some((row) => row[5].includes("No cumple")), "ningún par exigible falla").toBe(false);
  });
}

test.describe("movimiento", () => {
  const trackDurations = async (page: Page) =>
    page.getByTestId("motion-marker").evaluateAll((markers) =>
      markers.map((marker) => {
        const label = marker.closest("li")?.querySelector("span")?.textContent ?? "";
        const style = getComputedStyle(marker);
        return {
          label,
          property: style.transitionProperty,
          duration: Number.parseFloat(style.transitionDuration) * 1000,
        };
      }),
    );

  async function recordTransitions(page: Page) {
    await page.evaluate(() => {
      const events: string[] = [];
      (window as unknown as { __runs: string[] }).__runs = events;
      document.addEventListener("transitionrun", (event) => {
        if (event.target instanceof Element && event.target.matches("[data-testid=motion-marker]")) events.push(event.propertyName);
      });
    });
  }

  const runs = (page: Page) => page.evaluate(() => (window as unknown as { __runs: string[] }).__runs);

  test("con movimiento normal las pistas animan con las duraciones documentadas", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await visit(page, "/playground/foundations");
    await expect(page.getByTestId("reduced-motion")).toContainText("no-preference");

    const tracks = await trackDurations(page);
    expect(tracks.length).toBeGreaterThan(0);
    for (const track of tracks) {
      const declared = /^(\d+) ms/.exec(track.label)?.[1] ?? /duration-(\d+)/.exec(track.label)?.[1];
      expect(declared, track.label).toBeDefined();
      expect(track.duration, track.label).toBe(Number(declared));
    }

    await recordTransitions(page);
    const play = page.getByRole("button", { name: "Reproducir" });
    await expect(play).toHaveAttribute("aria-pressed", "false");
    await play.click();
    await expect(play).toHaveAttribute("aria-pressed", "true");
    await expect.poll(async () => (await runs(page)).length).toBe(tracks.length);

    const settled = await page.getByTestId("motion-marker").evaluateAll((markers) =>
      Promise.all(
        markers.map(async (marker) => {
          await Promise.all(marker.getAnimations().map((animation) => animation.finished));
          return getComputedStyle(marker).translate;
        }),
      ),
    );
    for (const translate of settled) expect(translate).toMatch(/^176px/);

    await play.click();
    await expect(play).toHaveAttribute("aria-pressed", "false");
  });

  test("con prefers-reduced-motion las pistas cambian de posición sin animar", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await visit(page, "/playground/foundations");
    await expect(page.getByTestId("reduced-motion")).toContainText("reduce");

    for (const track of await trackDurations(page)) {
      expect(track.property, track.label).toBe("none");
    }

    await recordTransitions(page);
    await page.getByRole("button", { name: "Reproducir" }).click();
    await expect(page.getByRole("button", { name: "Reproducir" })).toHaveAttribute("aria-pressed", "true");
    const final = await page.getByTestId("motion-marker").evaluateAll((markers) =>
      markers.map((marker) => ({ translate: getComputedStyle(marker).translate, animations: marker.getAnimations().length })),
    );
    for (const item of final) {
      expect(item.translate).toMatch(/^176px/);
      expect(item.animations).toBe(0);
    }
    expect(await runs(page)).toEqual([]);
  });

  test("el estado de reduced motion reacciona al cambio de preferencia", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await visit(page, "/playground/foundations");
    await expect(page.getByTestId("reduced-motion")).toContainText("no-preference");
    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect(page.getByTestId("reduced-motion")).toContainText("reduce (activo");
  });
});

test.use({ locale: "es-AR" });
