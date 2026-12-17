import { expect, test, type Page } from "@playwright/test";
import ts from "typescript";
import { visit } from "./support";

async function configure(page: Page, slug: string) {
  await visit(page, "/components/" + slug);
  await page.getByRole("button", { name: "Playground", exact: true }).click();
  return {
    preview: page.getByRole("group", { name: "Live preview" }),
    code: page.locator('pre[aria-label="JSX"] code'),
  };
}

function checkSyntax(source: string) {
  const { diagnostics } = ts.transpileModule(source, {
    fileName: "example.tsx",
    compilerOptions: { jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ESNext },
    reportDiagnostics: true,
  });
  expect(diagnostics).toEqual([]);
}

test("Button controls update preview, TSX and clipboard together", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const { preview, code } = await configure(page, "button");
  const label = 'Save "A" {1} </Button> & more';
  await page.getByLabel("Label", { exact: true }).fill(label);
  await page.getByRole("combobox", { name: "Variant", exact: true }).selectOption("outline");
  await page.getByRole("combobox", { name: "Size", exact: true }).selectOption("sm");
  await page.getByRole("combobox", { name: "Type", exact: true }).selectOption("submit");
  await page.getByLabel("Disabled", { exact: true }).check();
  const button = preview.getByRole("button", { name: label });
  await expect(button).toBeDisabled();
  await expect(button).toHaveAttribute("type", "submit");
  await expect(button).toHaveClass(/h-8/);
  await expect(button).toHaveClass(/border-input/);
  await expect(code).toContainText('variant="outline" size="sm" type="submit" disabled');
  const source = await code.innerText();
  checkSyntax(source);
  expect(source).not.toContain("</Button> & more");
  await page.getByRole("button", { name: "Copy JSX" }).click();
  await expect(page.getByText("Copied", { exact: true })).toBeVisible();
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied.replaceAll("\r\n", "\n")).toBe(source);
  await page.getByRole("button", { name: "Reset settings" }).click();
  await expect(preview.getByRole("button", { name: "Continue" })).toBeEnabled();
  await expect(code).not.toContainText("disabled");
});

test("Dialog combinations produce matching imports, instructions and focus behavior", async ({ page }) => {
  const { preview, code } = await configure(page, "dialog");
  const install = page.getByRole("region", { name: "Installation" });
  const command = install.locator('pre[aria-label="install command"]');
  await page.getByLabel("Trigger label").fill("Review");
  await page.getByLabel("Dialog title").fill("Review {changes}");
  await page.getByLabel("Close label").fill("Done");
  await page.getByLabel("Description (optional)").fill("");
  for (const controlled of [false, true]) {
    await page.getByLabel("Controlled state").setChecked(controlled);
    for (const withButton of [true, false]) {
      await page.getByLabel("Use MT Button").setChecked(withButton);
      const source = await code.innerText();
      checkSyntax(source);
      expect(source.includes("useState")).toBe(controlled);
      expect(source.includes("@/components/ui/mt-button")).toBe(withButton);
      expect(source.includes("asChild")).toBe(withButton);
      expect(source).toContain("aria-describedby={undefined}");
      expect(source).not.toContain("DialogDescription");
      expect((await command.innerText()).includes("/mt-button.json")).toBe(withButton);
      await expect(install.locator('pre[aria-label="mt-button.tsx"]')).toHaveCount(withButton ? 1 : 0);
      const trigger = preview.getByRole("button", { name: "Review" });
      await trigger.press("Enter");
      const dialog = page.getByRole("dialog", { name: "Review {changes}" });
      await expect(dialog.getByRole("button", { name: "Done" })).toBeFocused();
      await page.keyboard.press(controlled ? "Escape" : "Enter");
      await expect(trigger).toBeFocused();
    }
  }
  await page.getByRole("button", { name: "Reset settings" }).click();
  await expect(code).toContainText("DialogDescription");
  await expect(command).toContainText("/mt-button.json");
});

test("small screens keep the configurator usable and preserve edits across examples", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 650 });
  const { preview, code } = await configure(page, "button");
  const label = page.getByLabel("Label", { exact: true });
  await label.fill("   ");
  await expect(preview.getByRole("button", { name: "Continue" })).toBeVisible();
  await label.fill("x".repeat(150));
  await page.getByRole("button", { name: "Sizes" }).click();
  await expect(preview.getByText("Small")).toBeVisible();
  await page.getByRole("button", { name: "Playground", exact: true }).click();
  await expect(code).toContainText("x".repeat(150));
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
