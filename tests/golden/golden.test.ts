// Runs every golden test case in tests/golden/*.yaml through plan() and, where
// a case says how an update should go, deliver(). The expected answers were
// worked out by hand; this checks the planner agrees.
import { describe, expect, it } from "vitest";
import { deliver, plan, type Preferences } from "@openhousing/updates";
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
    events: c.events.map((e) => ({
      event: e.event as never,
      at: new Date(e.at),
      clock: e.clock,
      until: e.until,
      appointmentAt: e.appointment_at ? new Date(e.appointment_at) : undefined,
      allWorkDone: e.all_work_done,
    })),
  });

const iso = (s: string) => new Date(s).toISOString();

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
        const want = c.expect!.map((x) => ({ update: x.update, send_by: iso(x.send_by) }));
        expect(got, c.why).toEqual(want);
        expect(result.notNeeded.map((u) => u.update.id), c.why).toEqual(c.expect_not_needed ?? []);

        const preferences: Preferences = {
          channels: c.preferences?.channels as Preferences["channels"],
          formats: c.preferences?.formats as Preferences["formats"],
          ...(c.preferences?.quiet_hours ? { quietHours: c.preferences.quiet_hours } : {}),
        };
        c.expect!.forEach((x, i) => {
          if (!x.deliver) return;
          const planned = result.updates[i]!;
          const d = deliver(planned, preferences, planned.trigger.at);
          const gotDelivery = {
            at: d.at.toISOString(),
            channel: d.channel,
            also_in_writing: d.alsoInWriting,
            ...(x.deliver.formats ? { formats: d.formats } : {}),
            ...(x.deliver.notes ? { notes: d.notes } : {}),
          };
          const wantDelivery = {
            at: iso(x.deliver.at),
            channel: x.deliver.channel,
            also_in_writing: x.deliver.also_in_writing ?? null,
            ...(x.deliver.formats ? { formats: x.deliver.formats } : {}),
            ...(x.deliver.notes ? { notes: x.deliver.notes } : {}),
          };
          expect(gotDelivery, `${x.update}: ${c.why}`).toEqual(wantDelivery);
        });
      });
    }
  });
}
