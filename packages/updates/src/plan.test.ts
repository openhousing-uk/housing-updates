// Unit tests for the planner's own logic. The hand-worked cases are the golden
// tests in tests/golden/.
import { describe, expect, it } from "vitest";
import { WorkingCalendar } from "@openhousing/clocks";
import { PLANS, UPDATES, planFor, updateInForceOn } from "./data.js";
import { PlanInputError, plan } from "./plan.js";

const ids = (r: ReturnType<typeof plan>) => (r.covered ? r.updates.map((u) => u.update.id) : []);

describe("plan()", () => {
  it("rejects unknown situations and missing answers", () => {
    expect(() => plan("no-such-thing", new Date("2027-01-11T10:00:00Z"))).toThrow(PlanInputError);
    expect(() => plan("immediate-danger", new Date("2027-01-11T10:00:00Z"))).toThrow(/type of hazard/);
    expect(() => plan("stairs-information-request", new Date("2027-06-01T10:00:00Z"))).toThrow(/type of landlord/);
    expect(() =>
      plan("damp-and-mould", new Date("2027-01-11T10:00:00Z"), { events: [{ event: "clock_at_risk", at: new Date("2027-01-12T10:00:00Z") }] }),
    ).toThrow(/which deadline/);
  });

  it("lists only updates whose trigger has happened", () => {
    expect(ids(plan("damp-and-mould", new Date("2027-01-11T10:15:00Z")))).toEqual(["awaab.significant.acknowledge"]);
  });

  it("ignores events for other clocks", () => {
    const r = plan("stage-1-complaint", new Date("2027-01-11T10:00:00Z"), {
      events: [{ event: "extension_agreed", clock: "complaint.stage2.respond", at: new Date("2027-01-12T10:00:00Z"), until: "2027-02-01" }],
    });
    expect(ids(r)).toEqual(["complaint.stage1.acknowledge"]);
  });

  it("uses the calendar it's given", () => {
    // Make Monday 11 January 2027 a holiday: the acknowledgement moves to Tuesday.
    const calendar = new WorkingCalendar(["2027-01-11"]);
    const r = plan("damp-and-mould", new Date("2027-01-11T10:15:00Z"), { calendar });
    expect(r.covered && r.updates[0]!.sendBy!.toISOString()).toBe("2027-01-12T17:00:00.000Z");
  });

  it("says why there's no plan when the law doesn't apply", () => {
    const r = plan("significant-hazard", new Date("2026-11-27T10:00:00Z"), { hazard: "falls" });
    expect(r).toMatchObject({ covered: false, reason: "hazard_not_covered" });
  });

  it("rejects appointment times and all-work-done flags on the wrong events", () => {
    const at = new Date("2027-01-12T10:00:00Z");
    expect(() => plan("damp-and-mould", new Date("2027-01-11T10:00:00Z"), { events: [{ event: "access_failed", at, appointmentAt: at }] })).toThrow(/Only a booking/);
    expect(() =>
      plan("damp-and-mould", new Date("2027-01-11T10:00:00Z"), { events: [{ event: "inspection_booked", at, appointmentAt: new Date("2027-01-12T09:00:00Z") }] }),
    ).toThrow(/before it was booked/);
    expect(() => plan("damp-and-mould", new Date("2027-01-11T10:00:00Z"), { events: [{ event: "works_booked", at, allWorkDone: true }] })).toThrow(/Only finished work/);
  });

  it("lists the updates still waiting for their trigger, in plan order", () => {
    const r = plan("stage-1-complaint", new Date("2027-01-11T10:00:00Z"));
    expect(r.covered && r.waiting.map((u) => u.id)).toEqual(["complaint.stage1.extension", "complaint.stage1.response"]);
  });

  it("gives no reminder for a booking without an appointment time", () => {
    const r = plan("damp-and-mould", new Date("2027-01-11T10:00:00Z"), { events: [{ event: "inspection_booked", at: new Date("2027-01-11T11:00:00Z") }] });
    expect(ids(r)).not.toContain("awaab.appointment.reminder");
    expect(r.covered && r.waiting.map((u) => u.id)).toContain("awaab.appointment.reminder");
  });

  it("still needs the written summary if all the work is finished after it's due", () => {
    const r = plan("investigation-summary", new Date("2027-01-21T15:00:00Z"), {
      events: [{ event: "works_completed", at: new Date("2027-01-27T09:00:00Z"), allWorkDone: true }],
    });
    expect(ids(r)).toContain("awaab.significant.written_summary");
    expect(r.covered && r.notNeeded).toEqual([]);
  });

  it("gives the send-by time from Housing clocks for a legal deadline", () => {
    const r = plan("investigation-summary", new Date("2027-01-21T15:00:00Z"));
    expect(r.covered && r.updates[0]!.sendBy!.toISOString()).toBe("2027-01-26T23:59:59.999Z");
  });
});

describe("the data", () => {
  it("has a plan for each situation, and every update it names", () => {
    for (const p of PLANS) {
      expect(planFor(p.situation)).toBe(p);
      for (const id of p.updates) expect(UPDATES.some((u) => u.id === id)).toBe(true);
    }
  });

  it("finds the version in force on a date", () => {
    expect(updateInForceOn("stairs.request.response", "2027-03-31")).toBeNull();
    expect(updateInForceOn("stairs.request.response", "2027-04-01")?.version).toBe(1);
  });

  it("leaves every review empty until someone has done one", () => {
    for (const u of UPDATES) expect(u.review).toEqual({ legal: { by: null, on: null }, residents: { by: null, on: null } });
  });
});
