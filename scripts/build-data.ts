// pnpm data:build: compiles plans/, templates/, content/ and delivery-rules.yaml
// into packages/updates/data/*.json. With --check, says whether they're up to
// date instead (pnpm validate runs that).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { DATA_DIR, compiledFiles, loadAll } from "./lib/data.js";

const loaded = loadAll();
if (loaded.problems.length) {
  console.error(`Fix these first (pnpm validate):\n${loaded.problems.map((p) => `  - ${p}`).join("\n")}`);
  process.exit(1);
}
const check = process.argv.includes("--check");
const stale: string[] = [];
mkdirSync(DATA_DIR, { recursive: true });
for (const { path, text } of compiledFiles(loaded)) {
  const current = existsSync(path) ? readFileSync(path, "utf8") : null;
  if (current === text) continue;
  if (check) stale.push(path.slice(path.indexOf("packages/")));
  else writeFileSync(path, text);
}
if (stale.length) {
  console.error(`Out of date with the YAML: ${stale.join(", ")}. Run pnpm data:build.`);
  process.exit(1);
}
console.log(check ? "Compiled data is up to date." : "Compiled the plans, templates and delivery rules.");
