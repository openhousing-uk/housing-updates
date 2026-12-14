// pnpm pack:check: checks @openhousing/updates as npm would publish it, before it's published.
//
// Run `pnpm build` first. This:
// - packs the package with `pnpm pack`, as the release workflow does
// - checks the packed package.json: public, the right version and repository,
//   exact versions of the Housing clocks packages, and every file its exports
//   point at is in the tarball
// - checks the README and licences are included, and no tests are
// Then it installs the tarball into an empty project with npm, as a stranger
// would (npm fetches the Housing clocks packages it depends on), typechecks a
// small TypeScript file against it, and runs every golden test through the
// installed package.
//
// To check against Housing clocks tarballs that aren't on npm yet, list them in
// PACK_CHECK_ALSO, separated by spaces.
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ROOT } from "./lib/data.js";

const NAME = "@openhousing/updates";
const DIR = "packages/updates";
const REPOSITORY = "git+https://github.com/openhousing-uk/housing-updates.git";

type Manifest = {
  name: string; version: string; private?: boolean; license?: string;
  repository?: { url?: string; directory?: string };
  exports?: Record<string, string | Record<string, string>>;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
};

const root = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8")) as Manifest;
const work = mkdtempSync(join(tmpdir(), "housing-updates-pack-"));
const problems: string[] = [];
const say = (problem: string) => problems.push(`${NAME}: ${problem}`);
const run = (cmd: string, args: string[], cwd: string, env: NodeJS.ProcessEnv = process.env) =>
  execFileSync(cmd, args, { cwd, env, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });

try {
  run("pnpm", ["pack", "--pack-destination", work], join(ROOT, DIR));
  const tarball = join(work, `openhousing-updates-${root.version}.tgz`);
  const files = run("tar", ["-tzf", tarball], work).split("\n").filter(Boolean).map((f) => f.replace(/^package\//, ""));
  const manifest = JSON.parse(run("tar", ["-xOzf", tarball, "package/package.json"], work)) as Manifest;

  if (manifest.private) say("is marked private");
  if (manifest.version !== root.version) say(`is version ${manifest.version}, but the root package.json says ${root.version}`);
  if (manifest.repository?.url !== REPOSITORY) say(`repository.url should be ${REPOSITORY}: npm's trusted publishing checks it`);
  if (manifest.repository?.directory !== DIR) say(`repository.directory should be ${DIR}`);
  if (!manifest.license) say("has no licence");
  for (const dep of ["@openhousing/clocks", "@openhousing/legal-rules"]) {
    const range = manifest.dependencies?.[dep];
    const tested = root.devDependencies?.[dep];
    if (!range || !/^\d+\.\d+\.\d+$/.test(range)) say(`should depend on an exact version of ${dep}, not "${range}"`);
    else if (range !== tested) say(`depends on ${dep} ${range}, but the tests run against ${tested} (root package.json)`);
  }
  const targets = Object.values(manifest.exports ?? {}).flatMap((t) => (typeof t === "string" ? [t] : Object.values(t)));
  if (!targets.some((t) => t.endsWith(".js"))) say("exports no JavaScript");
  for (const target of targets) {
    if (target.endsWith(".ts") && !target.endsWith(".d.ts")) say(`exports TypeScript source (${target}): publishConfig.exports wasn't applied`);
    if (!files.includes(target.replace(/^\.\//, ""))) say(`exports ${target}, which isn't in the tarball: run pnpm build first`);
  }
  for (const file of ["README.md", "LICENSE", "LICENSE-DATA"]) if (!files.includes(file)) say(`has no ${file}`);
  if (files.some((f) => /\.test\.(js|ts|d\.ts)$/.test(f))) say("includes test files");

  // Install the tarball into an empty project, as someone using it would.
  const app = join(work, "app");
  mkdirSync(app);
  writeFileSync(join(app, "package.json"), JSON.stringify({ name: "pack-check", private: true, type: "module" }));
  const also = (process.env.PACK_CHECK_ALSO ?? "").split(" ").filter(Boolean);
  run("npm", ["install", "--no-audit", "--no-fund", "--ignore-scripts", tarball, ...also], app);

  // The types work for someone using TypeScript.
  writeFileSync(join(app, "check.ts"), [
    `import { plan, render, type PlanResult } from "@openhousing/updates";`,
    `const result: PlanResult = plan("damp-and-mould", new Date(0));`,
    `export { result, render };`,
  ].join("\n"));
  writeFileSync(join(app, "tsconfig.json"), JSON.stringify({
    compilerOptions: { noEmit: true, strict: true, module: "nodenext", moduleResolution: "nodenext", target: "es2022", lib: ["es2023"], types: [] },
    files: ["check.ts"],
  }));
  try {
    run(join(ROOT, "node_modules/.bin/tsc"), ["-p", "tsconfig.json"], app);
  } catch (e) {
    problems.push(`The installed package's types don't work:\n${(e as { stdout?: string }).stdout ?? e}`);
  }

  // Every golden test, through the installed package (vitest.pack.config.ts).
  try {
    run(join(ROOT, "node_modules/.bin/vitest"), ["run", "-c", "vitest.pack.config.ts"], ROOT, { ...process.env, PACK_CHECK_APP: app });
  } catch (e) {
    problems.push(`The golden tests fail through the installed package:\n${(e as { stdout?: string }).stdout ?? e}`);
  }

  if (!problems.length) {
    const clocks = (JSON.parse(readFileSync(join(app, "node_modules/@openhousing/clocks/package.json"), "utf8")) as Manifest).version;
    console.log(`Pack checks passed: ${NAME} packs correctly at ${root.version}, installs into an empty project with Housing clocks ${clocks}, typechecks, and passes every golden test.`);
  }
} finally {
  rmSync(work, { recursive: true, force: true });
}

if (problems.length) {
  console.error(`Pack checks found ${problems.length} problem(s):\n${problems.map((p) => `  - ${p}`).join("\n")}`);
  process.exit(1);
}
