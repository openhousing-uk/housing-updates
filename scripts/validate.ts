// pnpm validate: checks every plan, template, piece of shared content, the
// placeholders, the delivery rules and every golden test file against their
// JSON Schemas, against each other and against the version of Housing clocks
// this project depends on (every situation has a plan; every clocks rule id
// used exists).
import { loadAll, loadGoldenTests } from "./lib/data.js";

const { plans, templates, problems } = loadAll();
const golden = problems.length ? { files: [], problems: [] } : loadGoldenTests(plans);
problems.push(...golden.problems);
if (problems.length) {
  console.error(`Found ${problems.length} problem(s):\n${problems.map((p) => `  - ${p}`).join("\n")}`);
  process.exit(1);
}
const cases = golden.files.reduce((n, f) => n + f.doc.cases.length, 0);
console.log(
  `All valid: ${plans.plans.length} plans, ${plans.updates.length} updates, ${templates.templates.length} templates, ` +
  `${templates.content.length} pieces of shared content, ${templates.placeholders.length} placeholders, ${cases} golden test cases.`,
);
