import { defineConfig } from "@playwright/test";

// Browser tests of the built site (run pnpm site:build first). Set SITE_URL to
// test a deployed copy instead, such as https://updates.openhousing.org.uk/.
const local = "http://127.0.0.1:4174/";
export default defineConfig({
  testDir: "tests/site",
  timeout: 30_000,
  reporter: process.env.CI ? "github" : "list",
  use: { baseURL: process.env.SITE_URL ?? local, timezoneId: "America/New_York", locale: "en-GB" },
  webServer: process.env.SITE_URL ? undefined : { command: "tsx scripts/serve-site.ts 4174", url: local, reuseExistingServer: !process.env.CI },
});
