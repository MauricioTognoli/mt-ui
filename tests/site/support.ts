import { readFileSync } from "node:fs";
import path from "node:path";

import { expect, type Page } from "@playwright/test";

import { catalog } from "../../src/catalog/generated/catalog";
import { itemHref, listHref } from "../../src/catalog/lib/routes";
import { sortItems } from "../../src/catalog/lib/select";
import type { CatalogItem, ContentKind } from "../../src/catalog/types";

export const siteRoutes = ["/", "/playground", "/playground/foundations"];
export const categories = catalog.categories;
export const publicItems = sortItems(
  catalog.items.filter((item) => item.status !== "draft"),
  categories,
);

export function itemsOf(kind: ContentKind): CatalogItem[] {
  return publicItems.filter((item) => item.kind === kind);
}

function sample<T>(items: T[]): T[] {
  return items.length <= 2 ? items : [items[0], items[items.length - 1]];
}

const firstComponent = itemsOf("component")[0];
export const catalogRoutes = [
  listHref("component"),
  listHref("block"),
  ...(firstComponent ? [listHref("component", firstComponent.category)] : []),
  ...sample(itemsOf("component")).map(itemHref),
  ...sample(itemsOf("block")).map(itemHref),
];

export const routes = [...siteRoutes, ...catalogRoutes];

export const themes = ["light", "dark"] as const;
export type Theme = (typeof themes)[number];
export const storageKey = "mt-ui-theme";

type ThemeItem = { name: string; cssVars: { light: Record<string, string>; dark: Record<string, string> } };

const registry = JSON.parse(readFileSync(path.resolve(__dirname, "..", "..", "registry.json"), "utf8")) as {
  items: ThemeItem[];
};
const themeItem = registry.items.find((item) => item.name === "mt-theme");
if (!themeItem) throw new Error("registry.json no define mt-theme");

export const tokens: Record<Theme, Record<string, string>> = {
  light: themeItem.cssVars.light,
  dark: themeItem.cssVars.dark,
};

export function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(`pageerror: ${error.message}`));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(`console.error: ${message.text()}`);
  });
  return errors;
}

export async function ready(page: Page) {
  await expect(page.getByTestId("theme-effective")).toContainText(/Tema efectivo|Effective theme/);
}

export async function visit(page: Page, route: string) {
  await page.goto(route);
  if (route !== "/") await ready(page);
  await expect(page.locator("main")).toBeVisible();
}

export function presetTheme(page: Page, theme: Theme | "system") {
  return page.addInitScript(
    ({ key, value }) => {
      if (value !== "system") window.localStorage.setItem(key, value);
    },
    { key: storageKey, value: theme },
  );
}

export async function pixel(page: Page, value: string) {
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

export async function expectSameColor(page: Page, actual: string, expected: string, label: string) {
  const [a, b] = [await pixel(page, actual), await pixel(page, expected)];
  const distance = Math.max(...a.map((channel, index) => Math.abs(channel - b[index])));
  expect(distance, `${label}: ${actual} vs ${expected}`).toBeLessThanOrEqual(2);
}

export async function effective(page: Page): Promise<Theme> {
  return (await page.evaluate(() => document.documentElement.classList.contains("dark"))) ? "dark" : "light";
}
