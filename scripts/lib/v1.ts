// The files published under /v1/: building them, and checking them as a
// stranger would, from the published files.
import { readFileSync, readdirSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";
import { join } from "node:path";
import { Ajv2020, type ErrorObject } from "ajv/dist/2020.js";
import { plan, render } from "../../packages/updates/src/index.js";
import { expandIncludes, placeholdersIn, stripMarkers } from "../../packages/updates/src/text.js";
import type { DeliveryRules, Form, PlanData, Template, TemplateData } from "../../packages/updates/src/types.js";
import { ROOT, type GoldenFile } from "./data.js";

export const SCHEMA_DIR = join(ROOT, "schema");
export type Site = { name: string; url: string; repository: string; clocks: string };
export const site = (): Site => JSON.parse(readFileSync(join(ROOT, "site/site.json"), "utf8")) as Site;

/** The published files, in the order index.json lists them. */
export const V1_FILES = [
  { name: "plans.json", media_type: "application/json", schema: "plans-all.schema.json", description: "Every plan and every version of every update: what starts it, when it must go, what it must say, which channels it can use, and its basis and sources." },
  { name: "templates.json", media_type: "application/json", schema: "templates-all.schema.json", description: "Every template, with shared content written in, plus the list of placeholders." },
  { name: "templates.csv", media_type: "text/csv", schema: "templates-csv.schema.json", description: "One row per template, language and form, for spreadsheets and low-code tools. The schema describes one row." },
  { name: "delivery-rules.json", media_type: "application/json", schema: "delivery-rules.schema.json", description: "The working day, quiet hours, written channels, which form each channel uses, preferred channels and accessible formats." },
  { name: "golden-tests.json", media_type: "application/json", schema: "golden-tests-all.schema.json", description: "Every golden test case, worked out by hand, with its expected updates, send-by times and why." },
  { name: "index.json", media_type: "application/json", schema: "index.schema.json", description: "What's here: the project version, when it was built, the Housing clocks version used, and each file's address and schema." },
] as const;

export const FORMS: (Form | "resident_explainer")[] = ["short", "full", "resident_explainer"];

// ------------------------------------------------------------------ templates

/** Templates with shared content written in and markers taken out. Placeholders stay. */
export function resolvedTemplates(data: TemplateData): Template[] {
  return data.templates.map((t) => ({
    ...t,
    languages: Object.fromEntries(Object.entries(t.languages).map(([lang, w]) => {
      const content = (id: string) => data.content.find((c) => c.id === id)?.text[lang] ?? null;
      const resolve = (text: string) => stripMarkers(expandIncludes(text, content));
      return [lang, { short: resolve(w.short), full: { subject: resolve(w.full.subject), body: resolve(w.full.body) }, resident_explainer: resolve(w.resident_explainer) }];
    })),
  }));
}

// ------------------------------------------------------------------ CSV

/** The CSV columns, in order: the schema's required list. */
export function csvColumns(): string[] {
  const schema = JSON.parse(readFileSync(join(SCHEMA_DIR, "templates-csv.schema.json"), "utf8")) as { required: string[] };
  return schema.required;
}

const LIST = " | ";
const cell = (v: string) => (/[",\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);

export function templatesCsv(plans: PlanData, templates: Template[], delivery: DeliveryRules): string {
  const rows: Record<string, string>[] = [];
  for (const t of templates) {
    // The latest version of the update: templates follow it.
    const u = plans.updates.filter((x) => x.id === t.update).at(-1)!;
    for (const [language, w] of Object.entries(t.languages)) {
      for (const form of FORMS) {
        const subject = form === "full" ? w.full.subject : "";
        const text = form === "short" ? w.short : form === "full" ? w.full.body : w.resident_explainer;
        rows.push({
          template_id: t.id,
          update_id: t.update,
          family: u.id.split(".")[0]!,
          language,
          form,
          channels: form === "resident_explainer" ? "" : u.channels.allowed.filter((c) => delivery.forms[c] === form).join(LIST),
          subject,
          text,
          placeholders: placeholdersIn(`${subject}\n${text}`).join(LIST),
          must_be_in_writing: String(u.channels.must_be_in_writing),
          basis: u.basis,
          note: t.note ?? "",
          credit: t.credit ?? "",
          needs_review: (t.needs_review ?? []).join(LIST),
        });
      }
    }
  }
  const columns = csvColumns();
  const lines = [columns.join(","), ...rows.map((r) => columns.map((c) => cell(r[c] ?? "")).join(","))];
  return `${lines.join("\r\n")}\r\n`;
}

/** Reads CSV text into rows (RFC 4180: quoted fields, doubled quotes, CRLF). */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]!;
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") { row.push(field); field = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(field); rows.push(row); row = []; field = "";
    } else field += ch;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  return rows;
}

// ------------------------------------------------------------------ checking

const describe = (file: string, errors: ErrorObject[] | null | undefined) =>
  (errors ?? []).map((e) => `${file}: ${e.instancePath || "(top)"} ${e.message}${e.params ? ` ${JSON.stringify(e.params)}` : ""}`);

/**
 * Checks a folder of published /v1/ files: each against its schema, the CSV
 * against templates.json, the templates against render(), the plans against
 * the planner's own data, and every golden test through the planner.
 */
export function checkV1(dir: string, compiledPlans: PlanData): { problems: string[]; cases: number } {
  const problems: string[] = [];
  const ajv = new Ajv2020({ allErrors: true, strict: true, strictRequired: false });
  for (const f of readdirSync(SCHEMA_DIR).filter((f) => f.endsWith(".json"))) ajv.addSchema(JSON.parse(readFileSync(join(SCHEMA_DIR, f), "utf8")) as object);
  const validate = (name: string) => ajv.getSchema(`https://updates.openhousing.org.uk/schema/${name}`)!;
  const read = (name: string) => readFileSync(join(dir, name), "utf8");

  const json: Record<string, unknown> = {};
  for (const f of V1_FILES.filter((f) => f.media_type === "application/json")) {
    try {
      json[f.name] = JSON.parse(read(f.name));
    } catch (e) {
      problems.push(`${f.name}: can't be read (${(e as Error).message})`);
      continue;
    }
    const v = validate(f.schema);
    if (!v(json[f.name])) problems.push(...describe(f.name, v.errors));
  }
  if (problems.length) return { problems, cases: 0 };

  const plans = json["plans.json"] as PlanData;
  const templates = json["templates.json"] as TemplateData;
  const delivery = json["delivery-rules.json"] as DeliveryRules;
  const golden = json["golden-tests.json"] as { families: GoldenFile[] };
  const index = json["index.json"] as { files: { name: string; path: string }[]; counts: Record<string, number> };

  // index.json lists every file.
  for (const f of V1_FILES) if (!index.files.some((x) => x.name === f.name && x.path === `v1/${f.name}`)) problems.push(`index.json doesn't list ${f.name}`);

  // The plans are exactly what the planner uses.
  if (!isDeepStrictEqual(plans.updates, compiledPlans.updates) || !isDeepStrictEqual(plans.plans, compiledPlans.plans)) problems.push("plans.json differs from the planner's own data");

  // Every template's wording is what render() gives with no values.
  for (const t of templates.templates) {
    for (const [lang, w] of Object.entries(t.languages)) {
      const full = render(t.id, {}, "full", lang);
      if (w.short !== render(t.id, {}, "short", lang).text || w.full.body !== full.text || w.full.subject !== full.subject || w.resident_explainer !== render(t.id, {}, "resident_explainer", lang).text) {
        problems.push(`templates.json: ${t.id} (${lang}) differs from render()`);
      }
      if (/\{\{>|\{#/.test(JSON.stringify(w))) problems.push(`templates.json: ${t.id} (${lang}) still has an include or a marker`);
    }
  }

  // The CSV: right columns, valid rows, matching templates.json.
  const [header, ...body] = parseCsv(read("templates.csv"));
  const columns = csvColumns();
  if (header?.join(",") !== columns.join(",")) problems.push(`templates.csv: the columns should be ${columns.join(",")}`);
  const csv = validate("templates-csv.schema.json");
  const expected = parseCsv(templatesCsv(plans, templates.templates, delivery)).slice(1);
  body.forEach((cells, i) => {
    const row = Object.fromEntries(columns.map((c, j) => [c, cells[j] ?? ""]));
    if (cells.length !== columns.length) problems.push(`templates.csv: row ${i + 2} has ${cells.length} cells, not ${columns.length}`);
    if (!csv(row)) problems.push(...describe(`templates.csv row ${i + 2}`, csv.errors));
    if (!isDeepStrictEqual(cells, expected[i])) problems.push(`templates.csv: row ${i + 2} doesn't match templates.json`);
  });
  if (body.length !== expected.length) problems.push(`templates.csv has ${body.length} rows, but templates.json gives ${expected.length}`);

  // Every golden test, through the planner.
  let cases = 0;
  for (const file of golden.families) {
    for (const c of file.cases) {
      cases++;
      const at = `golden-tests.json: ${file.family}: ${c.name}`;
      const r = plan(c.situation, new Date(c.started), {
        hazard: c.hazard,
        landlord: c.landlord,
        events: c.events.map((e) => ({ event: e.event as never, at: new Date(e.at), clock: e.clock, until: e.until, appointmentAt: e.appointment_at ? new Date(e.appointment_at) : undefined, allWorkDone: e.all_work_done })),
      });
      if (c.expect_not_covered) {
        if (r.covered || r.reason !== c.expect_not_covered) problems.push(`${at}: expected not covered (${c.expect_not_covered})`);
        continue;
      }
      const got = r.covered ? r.updates.map((u) => `${u.update.id} ${u.sendBy?.toISOString()}`) : [];
      const want = c.expect!.map((x) => `${x.update} ${new Date(x.send_by).toISOString()}`);
      if (!isDeepStrictEqual(got, want)) problems.push(`${at}: the planner disagrees`);
    }
  }
  if (index.counts.golden_tests !== cases) problems.push(`index.json counts ${String(index.counts.golden_tests)} golden tests, but there are ${cases}`);
  return { problems, cases };
}
