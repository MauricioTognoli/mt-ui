import { expect, test, type Page } from "@playwright/test";

type Snapshot = { opacity: string; scale: string; cx: number; cy: number };

type MotionEvent = Snapshot & {
  type: "start" | "end";
  name: string;
  slot: string | null;
  state: string | null;
  duration?: number;
  easing?: string;
  fill?: string;
  mid?: Snapshot;
};

type MotionLog = { freeze: boolean; events: MotionEvent[] };

declare global {
  interface Window {
    __mt: MotionLog;
  }
}

function recorder() {
  const log: MotionLog = { freeze: false, events: [] };
  window.__mt = log;
  const snap = (element: Element): Snapshot => {
    const style = getComputedStyle(element);
    const rect = element.getBoundingClientRect();
    return {
      opacity: style.opacity,
      scale: style.scale,
      cx: rect.left + rect.width / 2,
      cy: rect.top + rect.height / 2,
    };
  };
  for (const type of ["animationstart", "animationend"] as const) {
    document.addEventListener(
      type,
      (raw) => {
        const event = raw as AnimationEvent;
        const element = event.target as Element;
        if (!event.animationName.startsWith("mt-")) return;
        const entry: MotionEvent = {
          type: type === "animationstart" ? "start" : "end",
          name: event.animationName,
          slot: element.getAttribute("data-slot"),
          state: element.getAttribute("data-state"),
          ...snap(element),
        };
        if (type === "animationstart") {
          const animation = element
            .getAnimations()
            .find((item) => (item as CSSAnimation).animationName === event.animationName);
          const timing = animation?.effect?.getTiming();
          entry.duration = Number(timing?.duration);
          const style = getComputedStyle(element);
          entry.easing = style.animationTimingFunction;
          entry.fill = style.animationFillMode;
          if (log.freeze && animation) {
            animation.pause();
            animation.currentTime = Number(timing?.duration) / 2;
            entry.mid = snap(element);
          }
        }
        log.events.push(entry);
      },
      true,
    );
  }
}

const events = (page: Page) => page.evaluate(() => window.__mt.events);
const hasEvent = async (page: Page, type: string, name: string) =>
  (await events(page)).some((item) => item.type === type && item.name === name);

async function setReducedMotion(page: Page, reduce: boolean) {
  await page.emulateMedia({ reducedMotion: reduce ? "reduce" : "no-preference" });
}

const finishAnimations = (page: Page) =>
  page.evaluate(() => document.getAnimations().forEach((animation) => animation.finish()));

test.beforeEach(async ({ page }) => {
  await page.addInitScript(recorder);
  await page.goto("/");
  await expect(page.locator("main[data-hydrated=true]")).toBeVisible();
});

const trigger = (page: Page) => page.getByRole("button", { name: "Editar nombre" });
const dialogOf = (page: Page) => page.getByRole("dialog", { name: "Editar nombre" });

const portalCount = (page: Page) =>
  page.evaluate(
    () => document.querySelectorAll("[role=dialog], [data-slot=dialog-overlay], [data-radix-portal]").length,
  );

test("la entrada y la salida usan las animaciones de MT UI con la duración y la curva definidas", async ({
  page,
}) => {
  await setReducedMotion(page, false);
  await page.evaluate(() => {
    window.__mt.freeze = true;
  });

  await trigger(page).click();
  await expect.poll(async () => hasEvent(page, "start", "mt-dialog-in")).toBe(true);
  await expect.poll(async () => hasEvent(page, "start", "mt-overlay-in")).toBe(true);

  const opening = await events(page);
  const dialogIn = opening.find((item) => item.name === "mt-dialog-in");
  const overlayIn = opening.find((item) => item.name === "mt-overlay-in");
  expect(dialogIn?.slot).toBe("dialog-content");
  expect(overlayIn?.slot).toBe("dialog-overlay");
  expect(dialogIn?.duration).toBe(200);
  expect(overlayIn?.duration).toBe(200);
  expect(dialogIn?.easing).toBe("cubic-bezier(0, 0, 0.2, 1)");

  const viewport = page.viewportSize();
  if (!viewport || !dialogIn?.mid || !overlayIn?.mid) throw new Error("sin datos de animación");
  const midOpacity = Number(dialogIn.mid.opacity);
  const midScale = Number(dialogIn.mid.scale);
  expect(midOpacity).toBeGreaterThan(0);
  expect(midOpacity).toBeLessThan(1);
  expect(midScale).toBeGreaterThan(0.97);
  expect(midScale).toBeLessThan(1);
  expect(Number(overlayIn.mid.opacity)).toBeGreaterThan(0);
  expect(Number(overlayIn.mid.opacity)).toBeLessThan(1);
  expect(Math.abs(dialogIn.mid.cx - viewport.width / 2)).toBeLessThan(1);
  expect(Math.abs(dialogIn.mid.cy - viewport.height / 2)).toBeLessThan(1);

  await finishAnimations(page);
  await expect.poll(async () => hasEvent(page, "end", "mt-dialog-in")).toBe(true);
  const settled = (await events(page)).find((item) => item.type === "end" && item.name === "mt-dialog-in");
  expect(settled?.opacity).toBe("1");
  expect(["1", "none"]).toContain(settled?.scale);
  expect(Math.abs((settled?.cx ?? 0) - viewport.width / 2)).toBeLessThan(1);
  expect(Math.abs((settled?.cy ?? 0) - viewport.height / 2)).toBeLessThan(1);
  await expect(dialogOf(page)).toHaveAttribute("data-state", "open");

  await page.keyboard.press("Escape");
  await expect.poll(async () => hasEvent(page, "start", "mt-dialog-out")).toBe(true);
  await expect.poll(async () => hasEvent(page, "start", "mt-overlay-out")).toBe(true);
  const closing = await events(page);
  const dialogOut = closing.find((item) => item.name === "mt-dialog-out");
  const overlayOut = closing.find((item) => item.name === "mt-overlay-out");
  expect(dialogOut?.state).toBe("closed");
  expect(dialogOut?.duration).toBe(150);
  expect(overlayOut?.duration).toBe(150);
  expect(dialogOut?.easing).toBe("cubic-bezier(0.4, 0, 1, 1)");
  expect(dialogOut?.fill).toBe("forwards");
  expect(Number(dialogOut?.mid?.opacity)).toBeGreaterThan(0);
  expect(Number(dialogOut?.mid?.opacity)).toBeLessThan(1);
  expect(Number(dialogOut?.mid?.scale)).toBeGreaterThan(0.97);
  expect(Number(dialogOut?.mid?.scale)).toBeLessThan(1);
  expect(Math.abs((dialogOut?.mid?.cx ?? 0) - viewport.width / 2)).toBeLessThan(1);
  expect(Math.abs((dialogOut?.mid?.cy ?? 0) - viewport.height / 2)).toBeLessThan(1);
  expect(await portalCount(page)).toBeGreaterThan(0);

  await finishAnimations(page);
  await expect.poll(async () => hasEvent(page, "end", "mt-dialog-out")).toBe(true);
  const finalFrame = (await events(page)).find((item) => item.type === "end" && item.name === "mt-dialog-out");
  expect(finalFrame?.opacity).toBe("0");
  await expect(dialogOf(page)).toBeHidden();
  await expect.poll(async () => portalCount(page)).toBe(0);
  await expect(trigger(page)).toBeFocused();

  const names = new Set((await events(page)).map((item) => item.name));
  expect([...names].sort()).toEqual(["mt-dialog-in", "mt-dialog-out", "mt-overlay-in", "mt-overlay-out"]);
});

test("con prefers-reduced-motion no hay animaciones y el diálogo abre y cierra de inmediato", async ({
  page,
}) => {
  await setReducedMotion(page, true);

  await trigger(page).click();
  const dialog = dialogOf(page);
  await expect(dialog).toBeVisible();
  expect(await dialog.evaluate((element) => getComputedStyle(element).animationName)).toBe("none");
  expect(
    await page
      .locator("[data-slot=dialog-overlay]")
      .evaluate((element) => getComputedStyle(element).animationName),
  ).toBe("none");
  await expect(dialog.getByLabel("Nombre")).toBeFocused();

  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect.poll(async () => portalCount(page)).toBe(0);
  await expect(trigger(page)).toBeFocused();

  expect(await events(page)).toEqual([]);
  expect(
    await page.evaluate(
      () =>
        document.getAnimations().filter((animation) => (animation as CSSAnimation).animationName?.startsWith("mt-"))
          .length,
    ),
  ).toBe(0);
});

test("el diálogo y su portal usan la superficie popover del tema activo, claro y oscuro", async ({ page }) => {
  await setReducedMotion(page, true);
  for (const dark of [false, true]) {
    await page.evaluate((value) => document.documentElement.classList.toggle("dark", value), dark);
    await trigger(page).click();
    const dialog = dialogOf(page);
    await expect(dialog).toBeVisible();
    const probe = await page.evaluate(() => {
      const read = (variable: string) => {
        const element = document.createElement("span");
        element.style.color = `var(${variable})`;
        document.body.append(element);
        const value = getComputedStyle(element).color;
        element.remove();
        return value;
      };
      return { popover: read("--popover"), foreground: read("--popover-foreground"), muted: read("--muted-foreground") };
    });
    const actual = await dialog.evaluate((element) => ({
      background: getComputedStyle(element).backgroundColor,
      color: getComputedStyle(element).color,
      description: getComputedStyle(element.querySelector("[data-slot=dialog-description]") as Element).color,
    }));
    expect(actual.background).toBe(probe.popover);
    expect(actual.color).toBe(probe.foreground);
    expect(actual.description).toBe(probe.muted);
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
  }
});

test.describe("comportamiento del diálogo con animaciones activas", () => {
  test.beforeEach(async ({ page }) => {
    await setReducedMotion(page, false);
  });

  test("abre con Espacio y cierra con interacción exterior, devolviendo el foco", async ({ page }) => {
    await trigger(page).focus();
    await page.keyboard.press("Space");
    const dialog = dialogOf(page);
    await expect(dialog).toBeVisible();
    await page.mouse.click(4, 4);
    await expect(dialog).toBeHidden();
    await expect(trigger(page)).toBeFocused();
  });

  test("bloquea y restaura el scroll y la interacción con el fondo", async ({ page }) => {
    const initial = await page.evaluate(() => ({
      overflow: getComputedStyle(document.body).overflow,
      children: document.body.children.length,
    }));
    await trigger(page).click();
    await expect(dialogOf(page)).toBeVisible();
    expect(await page.evaluate(() => getComputedStyle(document.body).overflow)).toBe("hidden");
    // Radix hides the background subtree, which may include a React mount node.
    const hiddenBackground = () => page.locator("main").evaluate(
      (main) => main.closest('[aria-hidden="true"]') !== null,
    );
    await expect.poll(hiddenBackground).toBe(true);
    await expect(page.getByRole("main")).toHaveCount(0);
    await expect(page.getByRole("dialog")).toHaveCount(1);
    expect(await page.evaluate(() => getComputedStyle(document.body).pointerEvents)).toBe("none");

    await page.keyboard.press("Escape");
    await expect(dialogOf(page)).toBeHidden();
    await expect.poll(async () => page.evaluate(() => getComputedStyle(document.body).overflow)).toBe(initial.overflow);
    await expect.poll(hiddenBackground).toBe(false);
    await expect(page.getByRole("main")).toBeVisible();
    expect(await page.evaluate(() => getComputedStyle(document.body).pointerEvents)).not.toBe("none");
    expect(await page.evaluate(() => document.body.children.length)).toBe(initial.children);
    await page.getByRole("button", { name: "Enviar", exact: true }).click();
    await expect(page.getByTestId("submits")).toHaveText("1");
  });

  test("aperturas y cierres rápidos no dejan overlays ni portales huérfanos", async ({ page }) => {
    const initial = await page.evaluate(() => document.body.children.length);
    for (let index = 0; index < 5; index += 1) {
      await trigger(page).focus();
      await page.keyboard.press("Enter");
      await expect(dialogOf(page)).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(dialogOf(page)).toBeHidden();
    }
    await expect.poll(async () => portalCount(page)).toBe(0);
    expect(await page.evaluate(() => document.body.children.length)).toBe(initial);
    await expect(trigger(page)).toBeFocused();
  });

  test("reabrir durante el cierre deja un único diálogo abierto", async ({ page }) => {
    await page.evaluate(() => {
      window.__mt.freeze = true;
    });
    await trigger(page).click();
    await expect.poll(async () => hasEvent(page, "start", "mt-dialog-in")).toBe(true);
    await finishAnimations(page);
    await expect(dialogOf(page)).toHaveAttribute("data-state", "open");

    await page.keyboard.press("Escape");
    await expect.poll(async () => hasEvent(page, "start", "mt-dialog-out")).toBe(true);
    await expect(dialogOf(page)).toHaveAttribute("data-state", "closed");

    await page.evaluate(() => {
      window.__mt.freeze = false;
    });
    await page.locator("button[aria-haspopup=dialog]").evaluate((element) => (element as HTMLElement).click());
    await expect(dialogOf(page)).toHaveAttribute("data-state", "open");
    await finishAnimations(page);
    await expect(page.getByRole("dialog")).toHaveCount(1);
    await expect(page.locator("[data-slot=dialog-overlay]")).toHaveCount(1);
    await expect(dialogOf(page).getByLabel("Nombre")).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(dialogOf(page)).toBeHidden();
    await expect.poll(async () => portalCount(page)).toBe(0);
  });
});

test("los keyframes de MT UI existen una sola vez en el CSS compilado", async ({ page }) => {
  const counts = await page.evaluate(() => {
    const result: Record<string, number> = {};
    const visit = (rules: CSSRuleList) => {
      for (const rule of Array.from(rules)) {
        if (rule instanceof CSSKeyframesRule) result[rule.name] = (result[rule.name] ?? 0) + 1;
        else if ("cssRules" in rule) visit((rule as CSSGroupingRule).cssRules);
      }
    };
    for (const sheet of Array.from(document.styleSheets)) visit(sheet.cssRules);
    return result;
  });
  for (const name of ["mt-overlay-in", "mt-overlay-out", "mt-dialog-in", "mt-dialog-out"]) {
    expect(counts[name], name).toBe(1);
  }
  if (process.env.MT_UI_PHASE === "custom" || process.env.MT_UI_PHASE === "theme") {
    expect(counts["consumer-pulse"]).toBe(1);
  }
});
