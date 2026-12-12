// The /v1/ files: published, and fetchable by a page on another website.
import { expect, test } from "@playwright/test";
import type { Server } from "node:http";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { serveSite } from "../../scripts/lib/serve.js";

let other: { server: Server; url: string };

test.beforeAll(async () => {
  // A different website: another address, serving a blank page.
  const dir = mkdtempSync(join(tmpdir(), "other-site-"));
  writeFileSync(join(dir, "index.html"), "<!doctype html><title>Another website</title>");
  other = await serveSite(0, dir);
});
test.afterAll(() => other.server.close());

const FILES = ["plans.json", "templates.json", "templates.csv", "delivery-rules.json", "golden-tests.json", "index.json"];

for (const file of FILES) {
  test(`a page on another website can fetch /v1/${file}`, async ({ page, baseURL }) => {
    await page.goto(other.url);
    const target = new URL(`v1/${file}`, baseURL).toString();
    expect(new URL(target).origin).not.toBe(new URL(other.url).origin);
    const result = await page.evaluate(async (url) => {
      const r = await fetch(url);
      return { status: r.status, text: (await r.text()).slice(0, 200) };
    }, target);
    expect(result.status).toBe(200);
    if (file.endsWith(".json")) expect(result.text.trim().startsWith("{")).toBe(true);
    else expect(result.text.startsWith("template_id,update_id,family")).toBe(true);
  });
}

test("index.json lists every file with its schema", async ({ request }) => {
  const index = (await (await request.get("v1/index.json")).json()) as { files: { name: string; schema: string }[] };
  expect(index.files.map((f) => f.name)).toEqual(FILES);
  for (const f of index.files) {
    const schema = await request.get(`schema/${f.schema.split("/").pop()}`);
    expect(schema.ok(), f.schema).toBe(true);
  }
});
