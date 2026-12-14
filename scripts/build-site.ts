// pnpm site:build: builds the page and the /v1/ files into _site/, then checks
// every published file. GitHub Pages publishes _site/ from main.
//
// _site/
//   index.html, api.html, accessibility.html   the pages
//   app.js                                     the page's script, with the planner, Housing clocks and the data bundled in
//   openhousing.css, updates.css, fonts/, brand/
//   v1/                                        plans.json, templates.json, templates.csv, delivery-rules.json, golden-tests.json, index.json
//   schema/                                    the JSON Schema for each file
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { build } from "esbuild";
import { SITUATIONS } from "@openhousing/clocks";
import { ROOT, compiledFiles, json, loadAll, loadGoldenTests } from "./lib/data.js";
import { SCHEMA_DIR, V1_FILES, checkV1, resolvedTemplates, site, templatesCsv } from "./lib/v1.js";

const OUT = join(ROOT, "_site");
const SITE = join(ROOT, "site");
const { name, url, repository, clocks } = site();
const version = (JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8")) as { version: string }).version;
const clocksVersion = (createRequire(import.meta.url)("@openhousing/clocks/package.json") as { version: string }).version;

// The data must be valid and compiled.
const loaded = loadAll();
const golden = loadGoldenTests(loaded.plans);
const all = [...loaded.problems, ...golden.problems];
for (const { path, text } of compiledFiles(loaded)) {
  if (!existsSync(path) || readFileSync(path, "utf8") !== text) all.push(`${path.slice(path.indexOf("packages/"))} is out of date: run pnpm data:build`);
}
if (all.length) {
  console.error(`Can't build the site:\n${all.map((p) => `  - ${p}`).join("\n")}`);
  process.exit(1);
}
const { plans, templates, delivery } = loaded;

rmSync(OUT, { recursive: true, force: true });
mkdirSync(join(OUT, "v1"), { recursive: true });

// ------------------------------------------------------------------ the page's script
await build({
  entryPoints: [join(SITE, "app.ts")],
  outfile: join(OUT, "app.js"),
  bundle: true,
  format: "esm",
  target: "es2022",
  minify: true,
  legalComments: "none",
  define: { __CLOCKS_URL__: JSON.stringify(clocks) },
  banner: { js: `/* ${name}: ${repository}. Code under the Apache License 2.0; plans and templates under CC BY 4.0. */` },
});
for (const f of ["openhousing.css", "updates.css"]) cpSync(join(SITE, f), join(OUT, f));
for (const d of ["fonts", "brand"]) cpSync(join(SITE, d), join(OUT, d), { recursive: true, filter: (p) => !p.endsWith("README.md") });

// ------------------------------------------------------------------ the pages
const partial = (f: string) => readFileSync(join(SITE, "partials", f), "utf8").trim();
const escape = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function situationsTable(): string {
  const rows = plans.plans.map((p) => {
    const s = SITUATIONS.find((x) => x.id === p.situation)!;
    const family = plans.families.find((f) => f.family === p.family)!.title;
    return `<tr><td><code>${escape(p.situation)}</code></td><td>${escape(s.label)}</td><td>${escape(family)}</td><td>${p.updates.length}</td></tr>`;
  });
  return `<div class="table-wrap" tabindex="0" role="region" aria-labelledby="situations-caption">
<table>
<caption class="vh" id="situations-caption">Situations, their ids and how many updates each plan has</caption>
<thead><tr><th scope="col">Id</th><th scope="col">Situation</th><th scope="col">Family</th><th scope="col">Updates</th></tr></thead>
<tbody>
${rows.join("\n")}
</tbody>
</table>
</div>`;
}

function eventsTable(): string {
  const used = new Map<string, Set<string>>();
  const add = (e: string, u: string) => used.set(e, (used.get(e) ?? new Set()).add(u));
  for (const u of plans.updates) {
    if (u.trigger.event) add(u.trigger.event, u.id);
    for (const e of u.trigger.events ?? []) add(e, u.id);
    if (u.trigger.code === "clock_at_risk") add("clock_at_risk", u.id);
  }
  const rows = [...used].sort(([a], [b]) => a.localeCompare(b)).map(([e, ids]) =>
    `<tr><td><code>${escape(e)}</code></td><td>${[...ids].map((id) => `<code>${escape(id)}</code>`).join(", ")}</td></tr>`);
  return `<div class="table-wrap" tabindex="0" role="region" aria-labelledby="events-caption">
<table>
<caption class="vh" id="events-caption">Events and the updates they start</caption>
<thead><tr><th scope="col">Event</th><th scope="col">Starts these updates</th></tr></thead>
<tbody>
${rows.join("\n")}
</tbody>
</table>
</div>`;
}

const pages = readdirSync(SITE).filter((f) => f.endsWith(".html"));
for (const page of pages) {
  let html = readFileSync(join(SITE, page), "utf8");
  html = html.replace("<!--head-->", partial("head.html"));
  html = html.replace(/<!--header:([a-z]+)-->/, (_, current: string) =>
    partial("header.html").replace(/\{\{current:([a-z]+)\}\}/g, (_m, p: string) => (p === current ? ' aria-current="page"' : "")));
  html = html.replace("<!--footer-->", partial("footer.html"));
  html = html.replace("<!--situations-->", situationsTable());
  html = html.replace("<!--events-->", eventsTable());
  html = html.replace("<!--quiet-hours-->", `${escape(delivery.quiet_hours.from)} and ${escape(delivery.quiet_hours.to)}`);
  html = html.replace(/\{\{(name|url|repository|clocks)\}\}/g, (_, k: "name" | "url" | "repository" | "clocks") => ({ name, url, repository, clocks })[k]);
  const left = html.match(/\{\{[^}]*\}\}|<!--(head|header|footer|situations|events|quiet-hours)[^>]*-->/);
  if (left) {
    console.error(`${page}: ${left[0]} wasn't filled in`);
    process.exit(1);
  }
  writeFileSync(join(OUT, page), html);
}

// ------------------------------------------------------------------ /v1/ and the schemas
mkdirSync(join(OUT, "schema"));
for (const f of readdirSync(SCHEMA_DIR).filter((f) => f.endsWith(".json"))) cpSync(join(SCHEMA_DIR, f), join(OUT, "schema", f));

const v1 = (f: string, text: string) => writeFileSync(join(OUT, "v1", f), text);
const credit = `Licence: CC BY 4.0; credit "Housing updates, Open Housing".`;
const resolved = resolvedTemplates(templates);

v1("plans.json", json({ ...plans, about: `Every plan and every version of every update from ${name}, compiled from plans/*.yaml. Format: ${url}/schema/plans-all.schema.json. ${credit}` }));
v1("templates.json", json({
  about: `Every template from ${name}, with shared content written in and the must-include markers taken out. Placeholders stay as {{name}}. Format: ${url}/schema/templates-all.schema.json. ${credit} Some wording is adapted from GOV.UK under the Open Government Licence v3.0: see each template's credit.`,
  placeholders: templates.placeholders,
  content: templates.content,
  templates: resolved,
}));
v1("templates.csv", templatesCsv(plans, resolved, delivery));
v1("delivery-rules.json", json(delivery));
v1("golden-tests.json", json({
  about: `Every golden test case from ${name}, worked out by hand. Each family has the same format as tests/golden/*.yaml. Format: ${url}/schema/golden-tests-all.schema.json. ${credit}`,
  families: golden.files.map((f) => f.doc),
}));
v1("index.json", json({
  name,
  format: 1,
  version,
  built: new Date().toISOString(),
  home: url,
  licence: {
    data: "Creative Commons Attribution 4.0 (CC BY 4.0), https://creativecommons.org/licenses/by/4.0/",
    code: "Apache License 2.0, https://www.apache.org/licenses/LICENSE-2.0",
    credit: "Housing updates, Open Housing",
  },
  housing_clocks: { version: clocksVersion, home: clocks },
  files: V1_FILES.map((f) => ({ name: f.name, path: `v1/${f.name}`, url: `${url}/v1/${f.name}`, media_type: f.media_type, schema: `${url}/schema/${f.schema}`, description: f.description })),
  counts: {
    update_versions: plans.updates.length,
    updates: new Set(plans.updates.map((u) => u.id)).size,
    plans: plans.plans.length,
    templates: templates.templates.length,
    golden_tests: golden.files.reduce((n, f) => n + f.doc.cases.length, 0),
  },
}));

// GitHub Pages: serve files as they are, without Jekyll.
writeFileSync(join(OUT, ".nojekyll"), "");

// ------------------------------------------------------------------ check what's published
const check = checkV1(join(OUT, "v1"), plans);
if (check.problems.length) {
  console.error(`The /v1/ files have ${check.problems.length} problem(s):\n${check.problems.map((p) => `  - ${p}`).join("\n")}`);
  process.exit(1);
}
if (!existsSync(join(OUT, "index.html"))) throw new Error("No index.html");
console.log(`Built _site/: ${pages.length} pages, and /v1/ with ${plans.updates.length} update versions, ${templates.templates.length} templates and ${check.cases} golden tests, all valid. Every golden test passes through the planner.`);
