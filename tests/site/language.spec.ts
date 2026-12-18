import { test, expect } from "@playwright/test";

for (const locale of ["es-AR", "en-GB", "pt-BR"]) {
  test("device locale and manual preference " + locale, async ({ browser }) => {
    const page = await browser.newPage({ locale, baseURL: process.env.MT_UI_TEST_BASE_URL, viewport: { width: 375, height: 812 } });
    await page.goto("/");
    const spanish = locale === "es-AR";
    const selector = page.locator(".language select");
    await expect(selector).toHaveValue(spanish ? "es" : "en");
    await expect(page.locator("h1")).toContainText(spanish ? "Creá interfaces" : "Build interfaces");
    await expect(page.locator('link[rel="icon"][type="image/svg+xml"]')).toHaveAttribute("href", /icon.svg/);
    await selector.selectOption(spanish ? "en" : "es");
    await expect(page.locator("html")).toHaveAttribute("lang", spanish ? "en" : "es");
    await page.reload();
    await expect(page.locator("h1")).toContainText(spanish ? "Build interfaces" : "Creá interfaces");
    await page.locator(".hero a").first().click();
    await expect(page.locator("h1")).toContainText(spanish ? "Browse" : "Explorá");
    await page.keyboard.press("Control+k");
    await expect(page.getByRole("dialog")).toHaveAccessibleName(spanish ? "Search" : "Buscar");
    await page.close();
  });
}
