import { readFileSync } from "node:fs";

import { expect, test, type Page } from "@playwright/test";

const phase = process.env.MT_UI_PHASE;
const custom = JSON.parse(process.env.MT_UI_CUSTOM_THEME ?? "{}") as Record<string, string>;
const registry = JSON.parse(readFileSync(process.env.MT_UI_REGISTRY_JSON ?? "", "utf8")) as {
  items: { name: string; cssVars?: Record<string, Record<string, string>> }[];
};
const themeVars = registry.items.find((item) => item.name === "mt-theme")?.cssVars ?? {};
const light = themeVars.light ?? {};
const dark = themeVars.dark ?? {};

const transparent = "rgba(0, 0, 0, 0)";

async function pixel(page: Page, value: string) {
  return page.evaluate((color) => {
    const probe = document.createElement("span");
    probe.style.color = color;
    document.body.append(probe);
    const resolved = getComputedStyle(probe).color;
    probe.remove();
    const context = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    if (!context) throw new Error("canvas no disponible");
    context.fillStyle = resolved;
    context.fillRect(0, 0, 1, 1);
    return Array.from(context.getImageData(0, 0, 1, 1).data);
  }, value);
}

async function colorDistance(page: Page, actual: string, expected: string) {
  const [a, b] = [await pixel(page, actual), await pixel(page, expected)];
  return Math.max(...a.map((channel, index) => Math.abs(channel - b[index])));
}

async function expectSameColor(page: Page, actual: string, expected: string, label: string) {
  expect(await colorDistance(page, actual, expected), `${label}: ${actual} vs ${expected}`).toBeLessThanOrEqual(2);
}

async function expectColorVar(page: Page, name: string, expected: string) {
  await expectSameColor(page, `var(${name})`, expected, name);
}

async function rootVar(page: Page, name: string) {
  return page.evaluate(
    (variable) => getComputedStyle(document.documentElement).getPropertyValue(variable).trim(),
    name,
  );
}

function styleOf(page: Page, testId: string, property: string) {
  return page.getByTestId(testId).evaluate(
    (element, name) => getComputedStyle(element).getPropertyValue(name),
    property,
  );
}

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("main[data-hydrated=true]")).toBeVisible();
});

test("el foco de mt-button es un outline sólido sin ring duplicado", async ({ page }) => {
  const button = page.getByRole("button", { name: "Sin type" });
  await page.keyboard.press("Tab");
  await expect(button).toBeFocused();

  const readFocus = () =>
    button.evaluate((element) => {
      const style = getComputedStyle(element);
      return {
        style: style.outlineStyle,
        width: style.outlineWidth,
        offset: style.outlineOffset,
        color: style.outlineColor,
        shadow: style.boxShadow,
      };
    });
  await expect
    .poll(async () => colorDistance(page, (await readFocus()).color, "var(--ring)"))
    .toBeLessThanOrEqual(2);
  const focus = await readFocus();
  expect(focus.style).toBe("solid");
  expect(focus.width).toBe("2px");
  expect(focus.offset).toBe("2px");
  expect(focus.shadow).toBe("none");

  await page.emulateMedia({ forcedColors: "active" });
  const forced = await button.evaluate((element) => {
    const style = getComputedStyle(element);
    return { style: style.outlineStyle, width: style.outlineWidth };
  });
  expect(forced).toEqual({ style: "solid", width: "2px" });
});

test.describe("tema personalizado del consumidor sin mt-theme", () => {
  test.skip(phase !== "custom", "solo en la fase custom");

  test("las variables propias se conservan y los componentes las usan", async ({ page }) => {
    await expectColorVar(page, "--primary", custom.primary);
    await expectColorVar(page, "--mt-success", custom.success);
    await expectColorVar(page, "--brand", custom.brand);
    expect(await rootVar(page, "--radius")).toBe(custom.radius);

    const button = page.getByRole("button", { name: "Enviar", exact: true });
    await expectSameColor(
      page,
      await button.evaluate((element) => getComputedStyle(element).backgroundColor),
      custom.primary,
      "fondo de mt-button",
    );
    const radius = await button.evaluate((element) => getComputedStyle(element).borderTopLeftRadius);
    expect(parseFloat(radius)).toBeCloseTo(parseFloat(custom.radius) * 16 * 0.8, 1);
  });

  test("sin mt-theme no existen las utilidades de los tokens de estado", async ({ page }) => {
    for (const id of ["probe-success", "probe-warning", "probe-info"]) {
      expect(await styleOf(page, id, "background-color")).toBe(transparent);
    }
  });
});

test.describe("mt-theme instalado explícitamente", () => {
  test.skip(phase !== "theme", "solo en la fase theme");

  test("los tokens claros coinciden con registry.json y los oscuros con .dark", async ({ page }) => {
    for (const [name, value] of Object.entries(light)) {
      if (name === "radius") expect(parseFloat(await rootVar(page, "--radius"))).toBe(parseFloat(value));
      else await expectColorVar(page, `--${name}`, value);
    }
    await page.evaluate(() => document.documentElement.classList.add("dark"));
    for (const [name, value] of Object.entries(dark)) {
      await expectColorVar(page, `--${name}`, value);
    }
    const button = page.getByRole("button", { name: "Enviar", exact: true });
    await expect
      .poll(async () =>
        colorDistance(
          page,
          await button.evaluate((element) => getComputedStyle(element).backgroundColor),
          dark.primary,
        ),
      )
      .toBeLessThanOrEqual(2);
  });

  test("las variables ajenas al tema se conservan y las del tema se sobrescriben", async ({
    page,
  }) => {
    await expectColorVar(page, "--brand", custom.brand);
    await expectColorVar(page, "--primary", light.primary);
    await expectColorVar(page, "--mt-success", light["mt-success"]);
  });

  test("Tailwind expone los tokens de estado y la escala de radios", async ({ page }) => {
    const states = {
      "probe-success": ["mt-success", "mt-success-foreground"],
      "probe-warning": ["mt-warning", "mt-warning-foreground"],
      "probe-info": ["mt-info", "mt-info-foreground"],
      "probe-secondary": ["secondary", "secondary-foreground"],
    };
    for (const [id, [background, foreground]] of Object.entries(states)) {
      await expectSameColor(page, await styleOf(page, id, "background-color"), light[background], id);
      await expectSameColor(page, await styleOf(page, id, "color"), light[foreground], id);
    }

    const base = parseFloat(light.radius) * 16;
    const scale = { xs: 0.4, sm: 0.6, md: 0.8, lg: 1, xl: 1.4, "2xl": 1.8 };
    for (const [name, factor] of Object.entries(scale)) {
      const radius = await styleOf(page, `radius-${name}`, "border-top-left-radius");
      expect(parseFloat(radius), `radius-${name}`).toBeCloseTo(base * factor, 1);
    }
  });
});
