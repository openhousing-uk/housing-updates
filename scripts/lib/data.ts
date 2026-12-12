// Loads and checks the plans, templates, shared content, placeholders, delivery
// rules and golden tests. Used by `pnpm data:build`, `pnpm validate`,
// `pnpm templates:check` and the golden test runner.
import { readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { Ajv2020, type ErrorObject } from "ajv/dist/2020.js";
import { parse } from "yaml";
import { HAZARD_CATEGORY_IDS, RULE_IDS, SITUATIONS, ruleById, versionsOf } from "@openhousing/clocks";
import { includesIn } from "../../packages/updates/src/text.js";
import type {
  Content, DeliveryRules, FamilyInfo, Placeholder, Plan, PlanData, Template, TemplateData, Update,
} from "../../packages/updates/src/types.js";

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../..");
export const PLANS_DIR = join(ROOT, "plans");
export const TEMPLATES_DIR = join(ROOT, "templates");
export const CONTENT_DIR = join(ROOT, "content");
export const GOLDEN_DIR = join(ROOT, "tests/golden");
export const DELIVERY_FILE = join(ROOT, "delivery-rules.yaml");
export const DATA_DIR = join(ROOT, "packages/updates/data");
const PLACEHOLDERS_FILE = "placeholders.yaml";

/** Every problem found, as plain sentences. Empty means all is well. */
export type Problems = string[];

const readYaml = (path: string): unknown => parse(readFileSync(path, "utf8"), { merge: true });
const readJson = (path: string): unknown => JSON.parse(readFileSync(path, "utf8"));
const yamlFiles = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return yamlFiles(path);
    return name.endsWith(".yaml") ? [path] : [];
  }).sort();
const rel = (path: string) => relative(ROOT, path);

const ajv = new Ajv2020({ allErrors: true, strict: true, strictRequired: false });
const schema = (name: string) => readJson(join(ROOT, "schema", name)) as object;
ajv.addSchema(schema("common.schema.json"));
const validators = {
  plans: ajv.compile(schema("plans.schema.json")),
  template: ajv.compile(schema("template.schema.json")),
  content: ajv.compile(schema("content.schema.json")),
  placeholders: ajv.compile(schema("placeholders.schema.json")),
  delivery: ajv.compile(schema("delivery-rules.schema.json")),
  golden: ajv.compile(schema("golden-tests.schema.json")),
};

const describeErrors = (file: string, errors: ErrorObject[] | null | undefined) =>
  (errors ?? []).map((e) => `${file}: ${e.instancePath || "(top)"} ${e.message}${e.params ? ` ${JSON.stringify(e.params)}` : ""}`);

type PlanFile = FamilyInfo & { updates: Update[]; plans: Omit<Plan, "family">[] };

/** Drops the x- keys (shared YAML anchors) from a plan file. */
const withoutAnchors = (doc: Record<string, unknown>) => Object.fromEntries(Object.entries(doc).filter(([k]) => !k.startsWith("x-")));

export type Loaded = {
  plans: PlanData;
  templates: TemplateData;
  delivery: DeliveryRules;
  problems: Problems;
};

/** Reads and checks every data file. */
export function loadAll(): Loaded {
  const problems: Problems = [];

  // Plans
  const planFiles: { file: string; doc: PlanFile }[] = [];
  for (const path of yamlFiles(PLANS_DIR)) {
    const doc = readYaml(path) as Record<string, unknown>;
    if (!validators.plans(doc)) problems.push(...describeErrors(rel(path), validators.plans.errors));
    else planFiles.push({ file: rel(path), doc: withoutAnchors(doc) as PlanFile });
  }
  const plans: PlanData = {
    about: "Compiled from plans/*.yaml by `pnpm data:build`. Don't edit by hand. Format: schema/plans.schema.json.",
    families: planFiles.map(({ doc }) => ({ family: doc.family, title: doc.title, jurisdiction: doc.jurisdiction })),
    updates: planFiles.flatMap(({ doc }) => doc.updates),
    plans: planFiles.flatMap(({ doc }) => doc.plans.map((p) => ({ situation: p.situation, family: doc.family, updates: p.updates }))),
  };

  // Placeholders, content and templates
  const placeholdersDoc = readYaml(join(CONTENT_DIR, PLACEHOLDERS_FILE));
  if (!validators.placeholders(placeholdersDoc)) problems.push(...describeErrors(`content/${PLACEHOLDERS_FILE}`, validators.placeholders.errors));
  const placeholders = (placeholdersDoc as { placeholders?: Placeholder[] }).placeholders ?? [];

  const content: Content[] = [];
  for (const path of yamlFiles(CONTENT_DIR).filter((p) => !p.endsWith(PLACEHOLDERS_FILE))) {
    const doc = readYaml(path);
    if (!validators.content(doc)) problems.push(...describeErrors(rel(path), validators.content.errors));
    else {
      const c = doc as Content;
      if (`${c.id}.yaml` !== path.split("/").pop()) problems.push(`${rel(path)}: the file should be called ${c.id}.yaml`);
      content.push(c);
    }
  }

  const templates: Template[] = [];
  for (const path of yamlFiles(TEMPLATES_DIR)) {
    const doc = readYaml(path);
    if (!validators.template(doc)) problems.push(...describeErrors(rel(path), validators.template.errors));
    else {
      const t = doc as Template;
      if (`${t.id}.yaml` !== path.split("/").pop()) problems.push(`${rel(path)}: the file should be called ${t.id}.yaml`);
      const folder = { awaab: "awaab", complaint: "complaint-handling-code", stairs: "stairs" }[t.update.split(".")[0] as "awaab"];
      if (rel(dirname(path)) !== `templates/${folder}`) problems.push(`${rel(path)}: should be in templates/${folder}/`);
      templates.push(t);
    }
  }
  const templateData: TemplateData = {
    about: "Compiled from templates/, content/ and content/placeholders.yaml by `pnpm data:build`. Don't edit by hand. Format: schema/template.schema.json and schema/content.schema.json.",
    placeholders,
    content,
    templates,
  };

  // Delivery rules
  const delivery = readYaml(DELIVERY_FILE) as DeliveryRules;
  if (!validators.delivery(delivery)) problems.push(...describeErrors("delivery-rules.yaml", validators.delivery.errors));

  if (!problems.length) {
    problems.push(...checkPlans(planFiles, templateData), ...checkTemplates(plans, templateData));
  }
  return { plans, templates: templateData, delivery, problems };
}

/** What the schema can't check: ids, versions, links to Housing clocks. */
function checkPlans(files: { file: string; doc: PlanFile }[], templates: TemplateData): Problems {
  const problems: Problems = [];
  const clockIds = new Set(RULE_IDS);
  const templateIds = new Set(templates.templates.map((t) => t.id));
  const all = files.flatMap(({ doc }) => doc.updates);
  const updateIds = new Set(all.map((u) => u.id));
  const situationIds = new Set(SITUATIONS.map((s) => s.id));
  const planned = new Map<string, string>();

  for (const { file, doc } of files) {
    for (const u of doc.updates) {
      const at = `${file}: ${u.id} version ${u.version}`;
      if (!u.id.startsWith(`${doc.family}.`)) problems.push(`${at}: id should start with "${doc.family}."`);
      if (u.effective_to !== null && u.effective_to <= u.effective_from) problems.push(`${at}: effective_to must be after effective_from`);
      if (u.basis === "good_practice" && !u.sources.length && !u.open_housing_suggestion) {
        problems.push(`${at}: good practice with no published source must say open_housing_suggestion: true`);
      }
      if (u.open_housing_suggestion && u.sources.length) problems.push(`${at}: has sources, so it isn't only Open Housing's suggestion`);
      // Every Housing clocks rule id must exist in the version of clocks we depend on.
      const clocks = [u.trigger.clock, ...(u.trigger.clocks ?? []), u.send_by.type === "clock" ? u.send_by.clock : undefined].filter((c): c is string => !!c);
      for (const c of clocks) if (!clockIds.has(c)) problems.push(`${at}: Housing clocks has no rule ${c}`);
      for (const c of clocks) if (clockIds.has(c) && !c.startsWith(`${doc.family}.`)) problems.push(`${at}: ${c} is a ${ruleById(c).family} rule`);
      if (u.send_by.type === "trigger_clock" && u.trigger.code !== "clock_at_risk") problems.push(`${at}: send_by trigger_clock needs a clock_at_risk trigger`);
      if (u.trigger.code === "clock_at_risk" && u.send_by.type === "trigger_clock" && !u.trigger.clocks) problems.push(`${at}: say which clocks the trigger watches`);
      // A law or guidance update must say something with that basis.
      if (u.basis !== "good_practice" && !u.must_include.some((m) => m.basis !== "good_practice")) problems.push(`${at}: basis is ${u.basis} but nothing in must_include is`);
      const mustIds = u.must_include.map((m) => m.id);
      for (const id of mustIds.filter((m, i) => mustIds.indexOf(m) !== i)) problems.push(`${at}: must_include ${id} appears twice`);
      for (const m of u.must_include) for (const t of m.templates ?? []) if (!u.templates.includes(t)) problems.push(`${at}: must_include ${m.id} names template ${t}, which isn't one of the update's`);
      for (const t of u.templates) if (!templateIds.has(t)) problems.push(`${at}: no template ${t} in templates/`);
      if (u.channels.must_be_in_writing && !u.channels.allowed.some((c) => ["letter", "email", "portal"].includes(c))) problems.push(`${at}: must be in writing, but allows no letter, email or portal`);
      const review = [u.review.legal, u.review.residents];
      for (const r of review) if ((r.by === null) !== (r.on === null)) problems.push(`${at}: a review needs both who and when, or neither`);
    }

    for (const p of doc.plans) {
      const at = `${file}: plan for ${p.situation}`;
      if (!situationIds.has(p.situation)) { problems.push(`${at}: Housing clocks has no situation ${p.situation}`); continue; }
      if (planned.has(p.situation)) problems.push(`${at}: there's already a plan for it in ${planned.get(p.situation)}`);
      planned.set(p.situation, file);
      const situation = SITUATIONS.find((s) => s.id === p.situation)!;
      if (ruleById(situation.rule).family !== doc.family) problems.push(`${at}: the situation is a ${ruleById(situation.rule).family} situation`);
      const startCode = ruleById(situation.rule).starts.code;
      for (const id of p.updates) {
        if (!updateIds.has(id)) { problems.push(`${at}: no update ${id}`); continue; }
        const u = all.find((x) => x.id === id)!;
        // A clock the plan relies on must start with the situation or on a named event.
        const clock = u.trigger.code === "clock_started" ? u.trigger.clock : u.send_by.type === "clock" ? u.send_by.clock : undefined;
        if (clock && clockIds.has(clock)) {
          const code = ruleById(clock).starts.code;
          const startsHere = clock === situation.rule || situation.also?.includes(clock) || code === startCode;
          const onEvent = (EVENTS as readonly string[]).includes(code);
          if (!startsHere && !onEvent) problems.push(`${at}: ${id} relies on ${clock}, which starts on "${code}": neither the situation nor a named event`);
        }
      }
    }
  }

  for (const id of updateIds) {
    if (![...files].some(({ doc }) => doc.plans.some((p) => p.updates.includes(id)))) problems.push(`${id}: not used in any plan`);
    const versions = all.filter((u) => u.id === id);
    versions.forEach((v, i) => {
      const at = `${id} version ${v.version}`;
      if (v.version !== i + 1) problems.push(`${id}: versions must count up from 1 in file order`);
      if (i === 0 && v.supersedes !== null) problems.push(`${at}: the first version supersedes nothing`);
      if (i > 0) {
        const prev = versions[i - 1]!;
        if (v.supersedes !== prev.version) problems.push(`${at}: should supersede version ${prev.version}`);
        if (prev.effective_to !== v.effective_from) problems.push(`${at}: starts ${v.effective_from} but version ${prev.version} ends ${prev.effective_to}`);
        if (!v.change_note) problems.push(`${at}: needs a change_note saying what changed`);
      }
    });
    if (versions[versions.length - 1]!.effective_to !== null) problems.push(`${id}: the latest version should have effective_to: null`);
  }

  // Every situation in Housing clocks has a plan.
  for (const s of SITUATIONS) if (!planned.has(s.id)) problems.push(`Housing clocks situation ${s.id} has no plan`);
  return problems;
}

/** Templates match updates, and includes resolve. Wording checks are in check-templates.ts. */
function checkTemplates(plans: PlanData, data: TemplateData): Problems {
  const problems: Problems = [];
  const contentIds = new Set(data.content.map((c) => c.id));
  const ids = data.templates.map((t) => t.id);
  for (const id of ids.filter((x, i) => ids.indexOf(x) !== i)) problems.push(`templates: two templates are called ${id}`);
  const phIds = data.placeholders.map((p) => p.id);
  for (const id of phIds.filter((x, i) => phIds.indexOf(x) !== i)) problems.push(`content/placeholders.yaml: ${id} appears twice`);
  for (const t of data.templates) {
    const u = plans.updates.find((x) => x.id === t.update);
    if (!u) problems.push(`template ${t.id}: no update ${t.update}`);
    else if (!u.templates.includes(t.id)) problems.push(`template ${t.id}: update ${t.update} doesn't list it`);
    for (const [lang, w] of Object.entries(t.languages)) {
      for (const text of [w.short, w.full.subject, w.full.body, w.resident_explainer]) {
        for (const inc of includesIn(text)) if (!contentIds.has(inc)) problems.push(`template ${t.id} (${lang}): includes unknown content ${inc}`);
      }
    }
  }
  for (const c of data.content) {
    for (const [lang, text] of Object.entries(c.text)) for (const inc of includesIn(text)) if (!contentIds.has(inc)) problems.push(`content ${c.id} (${lang}): includes unknown content ${inc}`);
  }
  return problems;
}

export const EVENTS = [
  "inspection_booked", "investigation_concluded", "works_booked", "works_completed",
  "supplementary_work_booked", "supplementary_work_completed", "extension_agreed", "response_sent",
  "access_failed", "complaint_acknowledged", "escalation_acknowledged", "work_no_longer_needed",
] as const;

// ------------------------------------------------------------------ Golden tests

export type GoldenEvent = { event: string; at: string; clock?: string; until?: string; appointment_at?: string; all_work_done?: boolean };
export type GoldenCase = {
  name: string;
  situation: string;
  started: string;
  hazard?: string;
  landlord?: "private_registered_providers" | "local_authorities";
  events: GoldenEvent[];
  preferences?: { channels?: string[]; formats?: string[]; quiet_hours?: { from: string; to: string } };
  expect?: { update: string; send_by: string; deliver?: { at: string; channel: string; also_in_writing?: string; formats?: string[]; notes?: string[] } }[];
  expect_not_needed?: string[];
  expect_not_covered?: "not_in_force" | "hazard_not_covered" | "landlord_not_covered";
  why: string;
};
export type GoldenFile = { family: "awaab" | "complaint" | "stairs"; cases: GoldenCase[] };

/** Reads and checks every golden test file against the schema, the plans and Housing clocks. */
export function loadGoldenTests(plans: PlanData): { files: { file: string; doc: GoldenFile }[]; problems: Problems } {
  const problems: Problems = [];
  const files: { file: string; doc: GoldenFile }[] = [];
  const hazards = new Set(HAZARD_CATEGORY_IDS);
  for (const path of yamlFiles(GOLDEN_DIR)) {
    const doc = readYaml(path);
    const file = rel(path);
    if (!validators.golden(doc)) { problems.push(...describeErrors(file, validators.golden.errors)); continue; }
    const golden = doc as GoldenFile;
    golden.cases.forEach((c, i) => {
      const at = `${file}: case ${i + 1} (${c.name})`;
      const p = plans.plans.find((x) => x.situation === c.situation);
      if (!p) problems.push(`${at}: no plan for situation ${c.situation}`);
      else if (p.family !== golden.family) problems.push(`${at}: ${c.situation} isn't in the ${golden.family} family`);
      if (c.hazard !== undefined && !hazards.has(c.hazard)) problems.push(`${at}: unknown hazard category ${c.hazard}`);
      for (const e of c.events) {
        if (e.clock && !versionsOf(e.clock).length) problems.push(`${at}: Housing clocks has no rule ${e.clock}`);
        if (e.event === "clock_at_risk" && !e.clock) problems.push(`${at}: say which clock is at risk`);
        if (e.until && e.event !== "extension_agreed") problems.push(`${at}: only extension_agreed has until`);
        if (e.appointment_at && !["inspection_booked", "works_booked", "supplementary_work_booked"].includes(e.event)) problems.push(`${at}: only a booking has appointment_at`);
        if (e.all_work_done !== undefined && !["works_completed", "supplementary_work_completed"].includes(e.event)) problems.push(`${at}: only finished work has all_work_done`);
      }
      for (const x of c.expect ?? []) if (p && !p.updates.includes(x.update)) problems.push(`${at}: ${x.update} isn't in the plan for ${c.situation}`);
      for (const x of c.expect_not_needed ?? []) if (p && !p.updates.includes(x)) problems.push(`${at}: ${x} isn't in the plan for ${c.situation}`);
      for (const x of c.expect ?? []) for (const n of x.deliver?.notes ?? []) if (!(n in (readYaml(DELIVERY_FILE) as DeliveryRules).notes)) problems.push(`${at}: no delivery note ${n}`);
    });
    const names = golden.cases.map((c) => c.name);
    for (const n of names.filter((x, i) => names.indexOf(x) !== i)) problems.push(`${file}: two cases are called "${n}"`);
    files.push({ file, doc: golden });
  }
  // Every update needs at least one case where it's due.
  for (const u of plans.updates) {
    const covered = files.some(({ doc }) => doc.cases.some((c) => c.expect?.some((x) => x.update === u.id)));
    if (!covered) problems.push(`No golden test expects ${u.id}`);
  }
  // Every situation needs at least one case.
  for (const p of plans.plans) {
    if (!files.some(({ doc }) => doc.cases.some((c) => c.situation === p.situation))) problems.push(`No golden test for situation ${p.situation}`);
  }
  return { files, problems };
}

export const json = (data: unknown): string => `${JSON.stringify(data, null, 2)}\n`;

/** The compiled files in packages/updates/data, and what each should contain. */
export function compiledFiles(loaded: Loaded): { path: string; text: string }[] {
  return [
    { path: join(DATA_DIR, "plans.json"), text: json(loaded.plans) },
    { path: join(DATA_DIR, "templates.json"), text: json(loaded.templates) },
    { path: join(DATA_DIR, "delivery-rules.json"), text: json(loaded.delivery) },
  ];
}
