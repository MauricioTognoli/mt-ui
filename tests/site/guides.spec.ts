import { expect, test } from "@playwright/test";
import { visit } from "./support";

for (const slug of ["button", "dialog"]) {
  test(slug + " links every guide section and offers optional setup", async ({ page }) => {
    await visit(page, "/components/" + slug);
    const nav = page.getByRole("navigation", { name: "On this page" });
    for (const section of ["Examples", "Installation", "Configuration", "Properties", "Variants", "Usage", "Accessibility"]) {
      const link = nav.getByRole("link", { name: section, exact: true });
      const hash = await link.getAttribute("href");
      expect(hash).toMatch(/^#[a-z]+$/);
      await expect(page.locator(hash!)).toHaveText(section);
    }
    await nav.getByText("Properties").click();
    await expect(page).toHaveURL(/#properties$/);
    const props = page.getByRole("region", { name: "Properties" });
    for (const prop of slug === "button" ? ["variant", "size", "type", "disabled"] : ["defaultOpen", "onOpenChange", "asChild", "onEscapeKeyDown"]) {
      await expect(props.locator("dt").filter({ hasText: prop }).first()).toBeVisible();
    }
    const install = page.getByRole("region", { name: "Installation" });
    await install.getByText("First time using shadcn?").click();
    await install.getByRole("combobox").selectOption("npm");
    await expect(install.locator('pre[aria-label="setup command"]')).toHaveText("npx shadcn@latest init");
  });
}

test("Button form uses native submit and a separate clear action", async ({ page }) => {
  await visit(page, "/components/button");
  await page.getByRole("button", { name: "Form actions" }).click();
  const preview = page.getByRole("group", { name: "Live preview" });
  const input = preview.getByLabel("Display name");
  const submit = preview.getByRole("button", { name: "Apply name" });
  await expect(submit).toBeDisabled();
  await input.fill("  ");
  await expect(submit).toBeDisabled();
  await input.fill("Grace");
  await input.press("Enter");
  await expect(preview.getByRole("status")).toHaveText("Current name: Grace");
  await input.fill("Other");
  const clear = preview.getByRole("button", { name: "Clear input" });
  await expect(clear).toHaveAttribute("type", "button");
  await clear.press("Space");
  await expect(input).toHaveValue("");
  await expect(preview.getByRole("status")).toHaveText("Current name: Grace");
});

test("controlled Dialog installs alone, validates, applies and discards edits", async ({ page }) => {
  await visit(page, "/components/dialog");
  await page.getByRole("button", { name: "Controlled" }).click();
  const command = page.locator('pre[aria-label="install command"]');
  await expect(command).toContainText("/r/mt-dialog.json");
  await expect(command).not.toContainText("mt-button");
  const trigger = page.getByRole("button", { name: "Rename" });
  const dialog = page.getByRole("dialog", { name: "Rename profile" });
  const input = dialog.getByLabel("Display name");
  await trigger.press("Enter");
  await expect(input).toBeFocused();
  await input.press("Shift+Tab");
  await expect(dialog.getByRole("button", { name: "Cancel" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(input).toBeFocused();
  await input.fill("   ");
  await input.press("Enter");
  await expect(dialog).toBeVisible();
  await input.fill("Grace");
  await input.press("Enter");
  await expect(trigger).toBeFocused();
  await expect(page.getByText("Current name: Grace")).toBeVisible();
  for (const cancel of ["Cancel", "Escape"]) {
    await trigger.click();
    await expect(input).toHaveValue("Grace");
    await input.fill("Other");
    if (cancel === "Cancel") await dialog.getByRole("button", { name: cancel }).click();
    else await input.press("Escape");
    await expect(trigger).toBeFocused();
    await expect(page.getByText("Current name: Grace")).toBeVisible();
  }
  await page.getByRole("button", { name: "Code", exact: true }).click();
  const code = page.locator('pre[aria-label="code"]');
  await expect(code).toContainText('"use client"');
  await expect(code).toContainText("@/components/ui/mt-dialog");
  await expect(code).not.toContainText("mt-button");
});
