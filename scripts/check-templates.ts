// pnpm templates:check: checks the wording in templates/ and content/.
//
// - Templates use only the placeholders in content/placeholders.yaml.
// - Every update has a template form for each channel it allows.
// - Every must_include item is marked in the full form with {# must: id #}.
// - Text messages are at most 300 characters with typical values, and have no
//   links except {{contact_url}}.
// - Every form scores at least the reading-ease threshold with typical values.
// - No words the writing guide rules out.
import { expandIncludes, fill, markersIn, placeholdersIn, stripMarkers } from "../packages/updates/src/text.js";
import type { Form, Template, Wording } from "../packages/updates/src/types.js";
import { loadAll } from "./lib/data.js";
import { fleschReadingEase, plainText } from "./lib/readability.js";

/** The lowest Flesch reading ease allowed. See docs/decisions.md. */
export const READING_EASE_MIN = 60;
export const SHORT_MAX = 300;

/** Words the writing guide rules out. Matched as whole words, case ignored. */
const JARGON = [
  "hhsrs", "category 1", "void", "decant", "decants", "remediation", "remedial", "works order", "operative", "operatives",
  "in due course", "via", "per", "herewith", "aforementioned", "hereby", "pursuant", "notwithstanding", "breach of tenancy",
  "lifestyle", "injunction",
];
const URLISH = /https?:|www\.|\b[a-z0-9-]+\.(co\.uk|org\.uk|gov\.uk|com|uk|ly|io)\b/i;

const { plans, templates, delivery, problems } = loadAll();
if (problems.length) {
  console.error("Fix the data first (pnpm validate).");
  process.exit(1);
}

const placeholderIds = new Set(templates.placeholders.map((p) => p.id));
const examples = Object.fromEntries(templates.placeholders.map((p) => [p.id, p.example]));
const contentText = (lang: string) => (id: string) => templates.content.find((c) => c.id === id)?.text[lang] ?? null;
const found: string[] = [];
const scores: { where: string; score: number }[] = [];

/** A form with shared content included and typical values filled in, ready to measure. */
function filled(text: string, lang: string): string {
  return fill(stripMarkers(expandIncludes(text, contentText(lang))), examples).text;
}

function checkWords(where: string, text: string) {
  for (const word of JARGON) {
    if (new RegExp(`\\b${word.replace(/ /g, "\\s+")}\\b`, "i").test(stripMarkers(text))) found.push(`${where}: avoid "${word}" (docs/writing-guide.md)`);
  }
}

function checkReading(where: string, text: string) {
  const score = fleschReadingEase(plainText(text));
  scores.push({ where, score });
  if (score < READING_EASE_MIN) found.push(`${where}: reading ease ${score.toFixed(1)} is below ${READING_EASE_MIN}. Shorten sentences and use shorter words.`);
}

function checkTemplate(t: Template, lang: string, w: Wording) {
  const at = `${t.id} (${lang})`;
  const update = plans.updates.find((u) => u.id === t.update)!;

  // Placeholders, including those in shared content.
  for (const [name, text] of Object.entries({ short: w.short, subject: w.full.subject, body: w.full.body, resident_explainer: w.resident_explainer })) {
    for (const p of placeholdersIn(expandIncludes(text, contentText(lang)))) {
      if (!placeholderIds.has(p)) found.push(`${at} ${name}: {{${p}}} isn't in content/placeholders.yaml`);
    }
    checkWords(`${at} ${name}`, expandIncludes(text, contentText(lang)));
  }

  // A form for every channel the update allows.
  const forms: Record<Form, string> = { short: w.short, full: w.full.body };
  for (const channel of update.channels.allowed) {
    const form = delivery.forms[channel];
    if (!forms[form]?.trim()) found.push(`${at}: ${update.id} allows ${channel}, which needs the ${form} form`);
  }

  // must_include markers in the full form.
  const needed = update.must_include.filter((m) => !m.templates || m.templates.includes(t.id)).map((m) => m.id);
  const marked = markersIn(w.full.body);
  for (const id of needed) if (!marked.includes(id)) found.push(`${at}: full form has no {# must: ${id} #} marker for "${update.must_include.find((m) => m.id === id)!.text}"`);
  for (const id of marked) if (!needed.includes(id)) found.push(`${at}: marker {# must: ${id} #} isn't a must_include item for this template`);
  for (const id of [...markersIn(w.short), ...markersIn(w.resident_explainer)]) found.push(`${at}: marker ${id} belongs in the full form only`);

  // Text messages.
  const short = filled(w.short, lang);
  if (short.length > SHORT_MAX) found.push(`${at}: short form is ${short.length} characters with typical values (most ${SHORT_MAX})`);
  if (URLISH.test(w.short.replace(/\{\{\s*contact_url\s*\}\}/g, ""))) found.push(`${at}: short form has a link. Use {{contact_url}} only.`);
  if (!/\{\{\s*reference\s*\}\}/.test(w.short)) found.push(`${at}: short form should give {{reference}}, so the resident can tell it's real`);

  // Resident explainer.
  if (!/your landlord/i.test(w.resident_explainer)) found.push(`${at}: resident_explainer should say what "your landlord" should do`);

  // Reading level.
  checkReading(`${at} short`, short);
  checkReading(`${at} full`, `${filled(w.full.subject, lang)}\n${filled(w.full.body, lang)}`);
  checkReading(`${at} resident_explainer`, filled(w.resident_explainer, lang));
}

for (const t of templates.templates) for (const [lang, w] of Object.entries(t.languages)) checkTemplate(t, lang, w);
for (const c of templates.content) {
  for (const [lang, text] of Object.entries(c.text)) {
    const at = `content ${c.id} (${lang})`;
    for (const p of placeholdersIn(expandIncludes(text, contentText(lang)))) if (!placeholderIds.has(p)) found.push(`${at}: {{${p}}} isn't in content/placeholders.yaml`);
    checkWords(at, text);
    checkReading(at, filled(text, lang));
  }
}
for (const p of templates.placeholders) checkWords(`placeholder ${p.id} example`, p.example);

if (found.length) {
  console.error(`Template checks found ${found.length} problem(s):\n${found.map((p) => `  - ${p}`).join("\n")}`);
  process.exit(1);
}
const lowest = scores.reduce((a, b) => (b.score < a.score ? b : a));
const mean = scores.reduce((n, s) => n + s.score, 0) / scores.length;
console.log(
  `Template checks passed: ${templates.templates.length} templates and ${templates.content.length} pieces of shared content. ` +
  `Reading ease: lowest ${lowest.score.toFixed(1)} (${lowest.where}), average ${mean.toFixed(1)}, threshold ${READING_EASE_MIN}.`,
);
