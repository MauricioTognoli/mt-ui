import { expect, test } from "@playwright/test";
import { visit } from "./support";

for (const route of ["/", "/playground", "/playground/foundations", "/components", "/blocks", "/components/button"]) {
  test("keyboard search and focus on " + route, async ({ page }) => {
    await visit(page, route);
    const trigger = page.getByRole("button", { name: /^Search components and docs/ });
    await trigger.focus();
    await page.keyboard.press("Control+k");
    const input = page.getByRole("combobox", { name: /Buscar|Search/ });
    await expect(input).toBeFocused();
    await input.fill("nothing-matches-xyz");
    await expect(page.getByRole("dialog").getByRole("status")).toBeVisible();
    await input.press("Enter");
    await expect(input).toBeFocused();
    await input.press("Escape");
    await expect(trigger).toBeFocused();
    await page.keyboard.press("Meta+k");
    await expect(input).toHaveValue("");
    await input.fill("  MODAL   radix ");
    await expect(page.getByRole("option", { name: /Dialog/ })).toHaveAttribute("aria-selected", "true");
    await input.press("Enter");
    await expect(page).toHaveURL(/\/components\/dialog$/);
    await expect(page.getByRole("dialog")).toBeHidden();
  });
}

test("search by tags, description, id and category with arrows", async ({ page }) => {
  await visit(page, "/blocks");
  await page.getByRole("button", { name: "Search" }).click();
  const input = page.getByRole("combobox");
  const selected = page.getByRole("option", { selected: true });
  for (const term of ["action", "focus indicator", "mt-button"]) {
    await input.fill(term);
    await expect(selected).toContainText("Button");
  }
  await input.fill("accessibility");
  await expect(selected).toContainText("Button");
  await input.press("ArrowDown");
  await expect(selected).toContainText("Dialog");
  await input.press("ArrowUp");
  await expect(selected).toContainText("Button");
  await input.fill("Forms");
  await expect(selected).toContainText("Forms");
  await selected.click();
  await expect(page).toHaveURL(/\/components\?category=forms$/);
});

test("directory follows filters, detail pages and browser history", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await visit(page, "/blocks");
  const nav = page.getByRole("navigation", { name: "Library index" });
  const current = nav.locator('[aria-current="page"]');
  await expect(current).toHaveText("All blocks");
  await nav.getByText("Forms").click();
  await expect(current).toHaveText("Forms");
  await nav.getByText("Button").click();
  await expect(current).toHaveText("Button");
  await page.goBack();
  await expect(current).toHaveText("Forms");
});

test("mobile navigation and preview modal keep independent focus", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await visit(page, "/components");
  const toggle = page.getByRole("button", { name: "Browse library" });
  await toggle.click();
  const nav = page.getByRole("navigation", { name: "Library index" });
  await nav.getByText("Dialog").press("Escape");
  await expect(toggle).toBeFocused();
  await toggle.click();
  await nav.getByText("Dialog").click();
  await expect(nav).toBeHidden();
  await page.getByRole("button", { name: "Edit name" }).click();
  await page.keyboard.press("Control+k");
  await expect(page.getByRole("dialog", { name: "Edit name" })).toBeVisible();
  await expect(page.getByRole("combobox", { name: "Search" })).toHaveCount(0);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Search" }).click();
  const dialog = page.getByRole("dialog", { name: "Search" });
  await expect(dialog).toBeVisible();
  expect(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  await dialog.getByRole("option", { name: /Foundations/ }).click();
  await expect(page).toHaveURL(/\/playground\/foundations$/);
});
