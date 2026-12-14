// pnpm deps:check: checks the packages keep their promises.
//
// - @openhousing/updates depends only on @openhousing/legal-rules and @openhousing/clocks.
// - Package code imports nothing else (no node: modules, no other packages).
// - Package code is pure: no clock reads, randomness, network or process access.
// - No date or duration is written into package code: they live in plans/*.yaml or delivery-rules.yaml.
// - It depends on exact versions of the Housing clocks packages, the same ones the tests use.
// - The package's copy of LICENSE-DATA (published with its data) matches the root one.
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { ROOT } from "./lib/data.js";

const PACKAGES: Record<string, { dir: string; allowed: string[] }> = {
  "@openhousing/updates": { dir: "packages/updates", allowed: ["@openhousing/legal-rules", "@openhousing/clocks"] },
};

const problems: string[] = [];

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return name.endsWith(".ts") && !name.endsWith(".test.ts") ? [path] : [];
  });
}

const IMPURE: [RegExp, string][] = [
  [/\bDate\.now\s*\(/, "reads the clock (Date.now)"],
  [/\bnew Date\s*\(\s*\)/, "reads the clock (new Date())"],
  [/\bMath\.random\s*\(/, "uses randomness"],
  [/\bfetch\s*\(/, "uses the network"],
  [/\bprocess\./, "reads the process environment"],
];
const DATE = /\b(19|20)\d{2}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])\b/;
const DURATION = /\bvalue\s*:\s*\d+\s*,\s*unit\s*:|\bunit\s*:\s*["'](hours|working_days|calendar_days|weeks)["']\s*,\s*value\s*:\s*\d/;

for (const [name, { dir, allowed }] of Object.entries(PACKAGES)) {
  const pkg = JSON.parse(readFileSync(join(ROOT, dir, "package.json"), "utf8")) as Record<string, Record<string, string> | string>;
  if (pkg.name !== name) problems.push(`${dir}/package.json should be named ${name}`);
  for (const field of ["dependencies", "peerDependencies", "optionalDependencies"]) {
    for (const dep of Object.keys((pkg[field] as Record<string, string> | undefined) ?? {})) {
      if (!allowed.includes(dep)) problems.push(`${name} may not depend on ${dep} (${field})`);
    }
  }

  for (const file of sourceFiles(join(ROOT, dir, "src"))) {
    const where = relative(ROOT, file);
    const text = readFileSync(file, "utf8");
    const code = text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1");
    for (const m of code.matchAll(/\bfrom\s+["']([^"']+)["']|\bimport\s*\(\s*["']([^"']+)["']\s*\)|\bimport\s+["']([^"']+)["']/gm)) {
      const spec = m[1] ?? m[2] ?? m[3]!;
      if (spec.startsWith(".")) continue;
      if (!allowed.includes(spec)) problems.push(`${where} imports "${spec}": ${name} may only import ${allowed.length ? allowed.join(", ") + " and " : ""}its own files`);
    }
    for (const [re, what] of IMPURE) if (re.test(code)) problems.push(`${where} ${what}: pass time and data in instead`);
    const date = code.match(DATE);
    if (date) problems.push(`${where} has a hard-coded date (${date[0]}): put it in plans/*.yaml or delivery-rules.yaml`);
    if (DURATION.test(code)) problems.push(`${where} has a hard-coded duration: put it in plans/*.yaml or delivery-rules.yaml`);
  }
}

const rootPkg = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8")) as { devDependencies: Record<string, string> };
const updatesPkg = JSON.parse(readFileSync(join(ROOT, "packages/updates/package.json"), "utf8")) as { dependencies: Record<string, string> };
for (const dep of ["@openhousing/clocks", "@openhousing/legal-rules"]) {
  const version = updatesPkg.dependencies[dep];
  if (!version || !/^\d+\.\d+\.\d+$/.test(version)) problems.push(`@openhousing/updates should depend on an exact version of ${dep}, not "${version}"`);
  else if (rootPkg.devDependencies[dep] !== version) problems.push(`@openhousing/updates depends on ${dep} ${version}, but the tests use ${rootPkg.devDependencies[dep]}: make them the same`);
}
if (updatesPkg.dependencies["@openhousing/clocks"] !== updatesPkg.dependencies["@openhousing/legal-rules"]) {
  problems.push("@openhousing/clocks and @openhousing/legal-rules are released together: depend on the same version of both");
}
if (readFileSync(join(ROOT, "packages/updates/LICENSE-DATA"), "utf8") !== readFileSync(join(ROOT, "LICENSE-DATA"), "utf8")) {
  problems.push("packages/updates/LICENSE-DATA should be a copy of LICENSE-DATA");
}

if (problems.length) {
  console.error(`Package checks found ${problems.length} problem(s):\n${problems.map((p) => `  - ${p}`).join("\n")}`);
  process.exit(1);
}
console.log("Package checks passed: dependencies, imports, purity and no hard-coded dates or durations.");
