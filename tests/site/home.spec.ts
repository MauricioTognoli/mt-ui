import { expect, test } from "@playwright/test";
import { visit } from "./support";

test("home configures the preview, JSX and installation", async ({ page }) => {
  await visit(page, "/");
  const studio = page.locator(".studio");
  await studio.getByLabel("Label", { exact: true }).fill("Save changes");
  await expect(studio.getByRole("button", { name: "Save changes" })).toBeVisible();
  await studio.locator("summary").click();
  await expect(studio.locator("code")).toContainText("Save changes");
  await studio.getByRole("button", { name: "Dialog", exact: true }).click();
  await expect(studio.locator("code")).toContainText("DialogTrigger");
  await page.locator("#installation").getByRole("button", { name: "npm", exact: true }).click();
  await expect(page.locator("#installation code")).toHaveText(/^npx shadcn@latest add .*\/mt-dialog.json$/);
});

test("mobile menu links to the searchable catalog", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await visit(page, "/");
  await page.getByRole("button", { name: "Menu" }).click();
  await page.getByRole("navigation", { name: "Primary" }).getByText("Components").click();
  await page.getByRole("searchbox").fill("Dialog");
  await expect(page.getByRole("status").filter({ hasText: "1 component" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Dialog", exact: true })).toBeVisible();
});
