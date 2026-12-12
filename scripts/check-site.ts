// pnpm site:check: checks the built site in a real browser. Adapted from the
// Open Housing Operating Model's scripts/check_site.py. Run pnpm site:build first.
//
// - Runs axe-core's WCAG 2.2 AA checks on every page, in light and dark mode, at
//   1300px, 390px and 320px wide, and fails on any "serious" or "critical" problem
// - Scrolls each page at 320px and 390px wide and fails if anything makes it
//   wider than the screen
// - Fails on any script error
//
// Usage: pnpm site:check [--browser chromium|firefox|webkit]
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { chromium, firefox, webkit, type BrowserContextOptions, type Page } from "@playwright/test";
import { serveSite } from "./lib/serve.js";

const PAGES = [
  "index.html",
  "index.html?situation=damp-and-mould&reported=2027-01-11T10:15",
  "index.html?situation=damp-and-mould&reported=2027-01-11T10:15&view=resident",
  "index.html?situation=damp-and-mould&reported=2027-02-01T10:00&event=inspection_booked,2027-02-02T11:00,visit=2027-02-04T09:00&event=investigation_concluded,2027-02-05T15:00&open=awaab.significant.written_summary",
  "index.html?situation=stage-1-complaint&reported=2027-01-11T10:00&open=complaint.stage1.extension",
  "index.html?situation=significant-hazard&hazard=water_supply&reported=2026-12-01T10:00",
  "index.html?situation=stairs-information-request&landlord=private_registered_providers&reported=2027-04-01T10:00",
  "api.html",
  "accessibility.html",
];
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const WIDTHS = [1300, 390, 320];

const arg = (name: string) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : undefined; };
const which = (arg("--browser") ?? "chromium") as "chromium" | "firefox" | "webkit";
const engine = { chromium, firefox, webkit }[which];
const axe = readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");

type AxeResult = { violations: { id: string; impact: string | null; help: string; nodes: { target: string[] }[] }[] };

const { server, url: base } = await serveSite();
const problems: string[] = [];
const browser = await engine.launch();

async function axeCheck(page: Page, label: string) {
  await page.addScriptTag({ content: axe });
  const res = (await page.evaluate((tags) => (window as unknown as { axe: { run: (d: Document, o: object) => Promise<unknown> } }).axe.run(document, { runOnly: { type: "tag", values: tags } }), TAGS)) as AxeResult;
  for (const v of res.violations) {
    if (v.impact === "serious" || v.impact === "critical") {
      const where = v.nodes.slice(0, 3).map((n) => n.target[0] ?? "?").join(", ");
      problems.push(`${label}: ${v.help} [${v.id}], ${v.nodes.length} element(s), e.g. ${where}`);
    }
  }
}

for (const scheme of ["light", "dark"] as const) {
  for (const width of WIDTHS) {
    const phone: BrowserContextOptions = width < 800 ? { hasTouch: true, ...(which === "firefox" ? {} : { isMobile: true }) } : {};
    // bypassCSP lets the check add axe-core to the page; the pages themselves allow only their own scripts.
    const ctx = await browser.newContext({ viewport: { width, height: 900 }, colorScheme: scheme, bypassCSP: true, ...phone });
    const page = await ctx.newPage();
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    for (const p of PAGES) {
      errors.length = 0;
      await page.goto(base + p);
      await page.waitForTimeout(300);
      const label = `${p} (${scheme}, ${width}px)`;
      await axeCheck(page, label);
      problems.push(...errors.map((e) => `${label}: script error: ${e}`));
      if (width < 800) {
        const height = await page.evaluate(() => document.documentElement.scrollHeight);
        let widest = 0;
        for (let y = 0; y < height; y += 700) {
          await page.evaluate((top) => window.scrollTo(0, top), y);
          await page.waitForTimeout(30);
          widest = Math.max(widest, await page.evaluate(() => document.documentElement.scrollWidth));
        }
        if (widest > width + 2) problems.push(`${label}: the page is ${widest}px wide, so it scrolls sideways on a phone`);
      }
    }
    await ctx.close();
  }
}

await browser.close();
server.close();
if (problems.length) {
  console.error(`${problems.length} problem(s) found:`);
  for (const m of problems) console.error(`  - ${m}`);
  process.exit(1);
}
console.log(`Site checks passed in ${which}: ${PAGES.length} pages, light and dark, at ${WIDTHS.join("px, ")}px wide.`);
