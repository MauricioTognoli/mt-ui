import { expect, test } from "@playwright/test";

import { routes, visit } from "./support";

const weights = [400, 500, 600];

test("Geist y Geist Mono se cargan, se aplican y cubren los pesos usados", async ({ page }) => {
  await visit(page, "/playground/foundations");

  const families = await page.evaluate(() => {
    const first = (element: Element) => getComputedStyle(element).fontFamily.split(",")[0].trim();
    const sans = first(document.body);
    const mono = first(document.querySelector("main code") ?? document.body);
    return { sans, mono };
  });
  expect(families.sans, "familia sans").not.toBe(families.mono);
  for (const family of Object.values(families)) {
    expect(family, "debe ser la fuente propia, no una genérica").not.toMatch(/^(ui-|system-ui|sans-serif|monospace|serif)/i);
  }

  for (const [role, family] of Object.entries(families)) {
    for (const weight of weights) {
      const probe = await page.evaluate(
        async ({ family, weight }) => {
          const spec = `${weight} 16px ${family}`;
          const faces = await document.fonts.load(spec);
          return {
            loaded: document.fonts.check(spec),
            faces: faces.length,
            status: faces.map((face) => face.status),
          };
        },
        { family, weight },
      );
      expect(probe.faces, `${role} ${weight}: no hay FontFace`).toBeGreaterThan(0);
      expect(probe.loaded, `${role} ${weight}: document.fonts.check`).toBe(true);
      expect(probe.status, `${role} ${weight}`).toEqual(probe.status.map(() => "loaded"));
    }
  }
});

test("los elementos sans y mono usan cada familia y las clases font-* se resuelven", async ({ page }) => {
  await visit(page, "/playground/foundations");
  const used = await page.evaluate(() => {
    const family = (selector: string) => {
      const element = document.querySelector(selector);
      return element ? getComputedStyle(element).fontFamily.split(",")[0].trim() : null;
    };
    return {
      sans: family("p.font-sans"),
      mono: family("p.font-mono"),
      body: family("body"),
      code: family("main code"),
    };
  });
  expect(used.sans).toBeTruthy();
  expect(used.mono).toBeTruthy();
  expect(used.sans).toBe(used.body);
  expect(used.mono).toBe(used.code);
  expect(used.sans).not.toBe(used.mono);
});

test("las fuentes se sirven desde el mismo origen y no hay peticiones externas", async ({ page, baseURL }) => {
  const origin = new URL(baseURL ?? "").origin;
  const external: string[] = [];
  const fonts: string[] = [];
  page.on("request", (request) => {
    const url = request.url();
    if (url.startsWith("data:") || url.startsWith("blob:")) return;
    if (new URL(url).origin !== origin) external.push(url);
    if (request.resourceType() === "font") fonts.push(url);
  });

  for (const route of routes) await visit(page, route);
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => document.fonts.ready);

  expect(external, "peticiones fuera del origen del sitio").toEqual([]);
  expect(fonts.length, "se descargaron fuentes").toBeGreaterThan(0);
  for (const url of fonts) expect(new URL(url).origin).toBe(origin);
});

test("las hojas de estilo no declaran @font-face ni @import hacia otros orígenes", async ({ page, baseURL }) => {
  const origin = new URL(baseURL ?? "").origin;
  await visit(page, "/playground/foundations");
  const remote = await page.evaluate(() => {
    const urls: string[] = [];
    for (const sheet of Array.from(document.styleSheets)) {
      for (const rule of Array.from(sheet.cssRules)) {
        if (rule instanceof CSSFontFaceRule) {
          const src = rule.style.getPropertyValue("src");
          for (const match of src.matchAll(/url\(["']?([^"')]+)["']?\)/g)) urls.push(new URL(match[1], location.href).href);
        }
      }
    }
    return urls;
  });
  expect(remote.length).toBeGreaterThan(0);
  for (const url of remote) expect(new URL(url).origin).toBe(origin);
});
