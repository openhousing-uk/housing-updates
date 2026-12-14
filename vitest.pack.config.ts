import { defineConfig } from "vitest/config";

// Used by `pnpm pack:check`: runs the golden tests against @openhousing/updates
// as installed from its packed tarball into an empty project, not the source.
const app = process.env.PACK_CHECK_APP;
if (!app) throw new Error("Run this through pnpm pack:check, which sets PACK_CHECK_APP.");

export default defineConfig({
  test: { include: ["tests/golden/**/*.test.ts"] },
  resolve: { alias: [{ find: /^@openhousing\/updates$/, replacement: `${app}/node_modules/@openhousing/updates/dist/src/index.js` }] },
});
