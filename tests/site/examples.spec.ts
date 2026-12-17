import { getRegistryUrl } from "../../src/lib/site-url";
import { expect, test } from "@playwright/test";

test.use({ permissions: ["clipboard-read", "clipboard-write"] });

test("Button switches examples and copies consumer code", async ({ page }) => {
  await page.goto("/components/button");
  const preview = page.getByRole("group", { name: "Live preview" });
  await expect(preview.getByRole("button", { name: "Button" })).toBeVisible();
  await page.getByRole("button", { name: "Variants", exact: true }).click();
  await expect(preview.getByText("Outline")).toBeVisible();
  await page.getByRole("button", { name: "Code", exact: true }).click();
  const code = page.locator("pre code").first();
  await expect(code).toContainText('variant="outline"');
  await page.getByRole("button", { name: "Sizes" }).click();
  await expect(code).toContainText('size="sm"');
  await expect(code).toContainText("@/components/ui/mt-button");
  await page.getByRole("button", { name: "Copy code" }).click();
  await expect(page.getByText("Copied", { exact: true })).toBeVisible();
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied.replaceAll("\r\n", "\n")).toBe((await code.innerText()).replaceAll("\r\n", "\n"));
  await page.getByRole("button", { name: "Preview", exact: true }).click();
  await expect(preview.getByText("Small")).toBeVisible();
});

test("Dialog opens, edits, closes and restores focus", async ({ page }) => {
  await page.goto("/components/dialog");
  const trigger = page.getByRole("button", { name: "Edit name" });
  await trigger.click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("textbox").fill("Grace");
  await dialog.getByRole("button", { name: "Close", exact: true }).first().click();
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
  await page.getByRole("button", { name: "Code", exact: true }).click();
  for (const id of ["mt-button", "mt-dialog"]) {
    await expect(page.locator("pre").first()).toContainText("@/components/ui/" + id);
  }
});

for (const slug of ["button", "dialog"]) {
  test(slug + " copies installable registry URLs", async ({ page, request, baseURL }) => {
    await page.goto("/components/" + slug);
    const ids = slug === "dialog" ? ["mt-dialog", "mt-button"] : ["mt-button"];
    const registry = getRegistryUrl() ?? baseURL + "/r";
    const urls = ids.map((id) => registry + "/" + id + ".json");
    for (const [i, id] of ids.entries()) {
      const response = await request.get("/r/" + id + ".json");
      expect(response.ok()).toBe(true);
      expect((await response.json()).name).toBe(ids[i]);
    }
    const install = page.getByRole("region", { name: "Installation" });
    for (const [manager, runner] of Object.entries({ pnpm: "pnpm dlx", npm: "npx", yarn: "yarn dlx", bun: "bunx" })) {
      await install.getByRole("combobox").selectOption(manager);
      await install.getByRole("button", { name: "Copy install command" }).click();
      await expect(install.getByText("Copied", { exact: true })).toBeVisible();
      expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(runner + " shadcn@latest add " + urls.join(" "));
    }
    if (slug === "dialog") {
      await install.getByText("Manual installation for this example").click();
      await expect(install.getByRole("button", { name: "Copy mt-dialog.tsx" })).toBeVisible();
      await expect(install.getByRole("button", { name: "Copy mt-button.tsx" })).toBeVisible();
      await expect(install.locator("pre[aria-label=CSS]")).toContainText("@keyframes mt-dialog-in");
      await install.getByText("Install mt-dialog only").click();
      await expect(install.locator("pre[aria-label='component command'] code")).toHaveText("bunx shadcn@latest add " + urls[0]);
    }
  });
}
