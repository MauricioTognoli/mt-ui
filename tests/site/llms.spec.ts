import { expect, test } from "@playwright/test";
import { publicItems } from "./support";

test("agents can fetch plain documentation without JavaScript", async ({ request }) => {
  const index = await request.get("/llms.txt");
  expect(index.status()).toBe(200);
  expect(index.headers()["content-type"]).toContain("text/plain");
  const links = await index.text();
  expect(links).toContain("/llms-full.txt");
  const full = await request.get("/llms-full.txt");
  expect(full.status()).toBe(200);
  expect(await full.text()).toContain("## Installation");
  for (const item of publicItems) {
    const file = "/llms/" + item.id + ".md";
    expect(links).toContain(file);
    const response = await request.get(file);
    expect(response.status()).toBe(200);
    const text = await response.text();
    expect(text).toContain("# " + item.title);
    expect(text).toContain(item.id + ".json");
    expect(text).toContain("~~~tsx");
    expect(text).not.toContain("@/registry/");
  }
});
