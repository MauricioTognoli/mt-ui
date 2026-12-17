import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("main[data-hydrated=true]")).toBeVisible();
});

test("mt-button sin type no envía el formulario y type=submit lo envía una vez", async ({
  page,
}) => {
  await page.getByRole("button", { name: "Sin type" }).click();
  await page.getByRole("button", { name: "Enviar", exact: true }).click();

  await expect(page.getByTestId("submits")).toHaveText("1");
  await expect(page.getByTestId("submitters")).toHaveText("Enviar");
});

test.describe("mt-dialog compuesto con mt-button", () => {
  async function openWithEnter(page: import("@playwright/test").Page) {
    const trigger = page.getByRole("button", { name: "Editar nombre" });
    await trigger.focus();
    await page.keyboard.press("Enter");
    const dialog = page.getByRole("dialog", { name: "Editar nombre" });
    await expect(dialog).toBeVisible();
    return { trigger, dialog };
  }

  test("abre con Enter, mantiene el foco dentro y Escape lo devuelve al disparador", async ({
    page,
  }) => {
    const { trigger, dialog } = await openWithEnter(page);
    const input = dialog.getByLabel("Nombre");
    const close = dialog.getByRole("button", { name: "Cerrar" });

    await expect(dialog).toHaveAccessibleDescription("Cambiá el nombre que se muestra.");
    await expect(input).toBeFocused();

    await page.keyboard.press("Tab");
    await expect(close).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(input).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(close).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(input).toBeFocused();

    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test("Cerrar devuelve el foco al disparador", async ({ page }) => {
    const { trigger, dialog } = await openWithEnter(page);

    await dialog.getByRole("button", { name: "Cerrar" }).click();
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
  });
});

test("verifica el HTML inicial y el montaje de React sin errores", async ({ page, request }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  const response = await request.get("/");
  expect(response.ok()).toBe(true);
  const html = await response.text();
  if (process.env.MT_UI_FRAMEWORK === "vite") {
    expect(html).toContain('<div id="root"></div>');
    expect(html).not.toContain("<main");
  } else {
    expect(html).toContain("<main");
    expect(html).toContain("Editar nombre");
  }
  await page.reload();
  await expect(page.locator("main[data-hydrated=true]")).toBeVisible();
  await page.getByRole("button", { name: "Editar nombre" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeHidden();
  expect(errors).toEqual([]);
});
