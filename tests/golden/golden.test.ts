// Runs every golden test case in tests/golden/*.yaml through the planner.
// The expected answers were worked out by hand; this checks the planner agrees.
// `deliver` expectations are checked from milestone 2, when deliver() exists.
import { describe, expect, it } from "vitest";
import { plan } from "@openhousing/updates";
import { loadAll, loadGoldenTests, type GoldenCase } from "../../scripts/lib/data.js";

const { plans, problems: dataProblems } = loadAll();
const { files, problems } = loadGoldenTests(plans);

it("the plans and golden test files are valid, and every update and situation has a case", () => {
  expect([...dataProblems, ...problems]).toEqual([]);
});

const run = (c: GoldenCase) =>
  plan(c.situation, new Date(c.started), {
    hazard: c.hazard,
    landlord: c.landlord,
    events: c.events.map((e) => ({ event: e.event as never, at: new Date(e.at), clock: e.clock, until: e.until })),
  });

for (const { file, doc } of files) {
  describe(file, () => {
    for (const c of doc.cases) {
      it(c.name, () => {
        const result = run(c);
        if (c.expect_not_covered) {
          expect(result.covered, c.why).toBe(false);
          if (!result.covered) expect(result.reason).toBe(c.expect_not_covered);
          return;
        }
        expect(result.covered, c.why).toBe(true);
        if (!result.covered) return;
        const got = result.updates.map((u) => ({ update: u.update.id, send_by: u.sendBy?.toISOString() ?? null }));
        const want = c.expect!.map((x) => ({ update: x.update, send_by: new Date(x.send_by).toISOString() }));
        expect(got, c.why).toEqual(want);
      });
      if (c.expect?.some((x) => x.deliver)) it.todo(`${c.name}: deliver() (milestone 2)`);
    }
  });
}
