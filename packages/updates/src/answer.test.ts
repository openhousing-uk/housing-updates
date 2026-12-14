import { describe, expect, it } from "vitest";
import { ANSWER_FORMAT, answer } from "./answer.js";
import { DELIVERY_RULES, NOT_LEGAL_ADVICE, NOT_REVIEWED } from "./data.js";

describe("answer()", () => {
  const started = new Date("2027-02-01T10:00:00Z");
  const events = [{ event: "inspection_booked" as const, at: new Date("2027-02-02T11:00:00Z"), appointmentAt: new Date("2027-02-04T09:00:00Z") }];

  it("is plain JSON", () => {
    const a = answer("damp-and-mould", started, { events, preferences: { channels: ["text"] } });
    expect(JSON.parse(JSON.stringify(a))).toEqual(a);
    expect(a.format).toBe(ANSWER_FORMAT);
  });

  it("gives the timeline, the waiting updates and how to send each one", () => {
    const a = answer("damp-and-mould", started, { events, preferences: { channels: ["text"] } });
    expect(a.covered).toBe(true);
    expect(a.updates.map((u) => [u.id, u.send_by])).toEqual([
      ["awaab.significant.acknowledge", "2027-02-01T17:00:00.000Z"],
      ["awaab.significant.inspection_booked", "2027-02-02T17:00:00.000Z"],
      ["awaab.appointment.reminder", "2027-02-03T17:00:00.000Z"],
    ]);
    const reminder = a.updates[2]!;
    expect(reminder.delivery).toEqual({
      at: "2027-02-03T08:00:00.000Z",
      channel: "text",
      form: "short",
      also_in_writing: null,
      formats: [],
      notes: [{ code: "held_for_quiet_hours", text: DELIVERY_RULES.notes.held_for_quiet_hours }],
    });
    expect(a.waiting.map((u) => u.id)).toContain("awaab.significant.written_summary");
    expect(a.waiting.find((u) => u.id === "awaab.significant.written_summary")!.trigger.text).toMatch(/\w/);
  });

  it("shows the wording with placeholders left in, and lists what's missing", () => {
    const a = answer("damp-and-mould", started);
    const t = a.updates[0]!.templates[0]!;
    expect(t.short.text).toContain("{{reference}}");
    expect(t.short.missing).toContain("reference");
    const filled = answer("damp-and-mould", started, { values: { reference: "EX-0001" } }).updates[0]!.templates[0]!;
    expect(filled.short.text).toContain("EX-0001");
    expect(filled.short.missing).not.toContain("reference");
  });

  it("says nothing is reviewed yet, and gives no delivery without preferences", () => {
    const a = answer("damp-and-mould", started);
    expect(a.updates.every((u) => u.reviewed === false && u.delivery === null)).toBe(true);
  });

  it("says it isn't legal advice and isn't reviewed, in the words from delivery-rules.yaml", () => {
    expect(NOT_LEGAL_ADVICE).toBe(DELIVERY_RULES.notices.not_legal_advice);
    expect(NOT_REVIEWED).toBe(DELIVERY_RULES.notices.not_reviewed);
    const a = answer("damp-and-mould", started, { events });
    expect(a.not_legal_advice).toBe(NOT_LEGAL_ADVICE);
    expect(a.not_reviewed).toBe(NOT_REVIEWED);
    const notCovered = answer("stairs-information-request", started, { landlord: "local_authorities" });
    expect(notCovered.covered).toBe(false);
    expect(notCovered.not_legal_advice).toBe(NOT_LEGAL_ADVICE);
    expect(notCovered.not_reviewed).toBe(NOT_REVIEWED);
  });

  it("lists updates that aren't needed after all, with why", () => {
    const a = answer("investigation-summary", new Date("2027-01-21T15:00:00Z"), {
      events: [{ event: "works_completed", at: new Date("2027-01-22T09:00:00Z"), allWorkDone: true }],
    });
    expect(a.not_needed.map((u) => u.id)).toEqual(["awaab.significant.written_summary"]);
    expect(a.not_needed[0]!.not_needed.basis).toBe("law");
    expect(a.updates.map((u) => u.id)).toContain("awaab.significant.safety_work_done");
  });

  it("says why it isn't covered", () => {
    const a = answer("significant-hazard", new Date("2026-11-27T10:00:00Z"), { hazard: "falls" });
    expect(a).toMatchObject({ covered: false, not_covered_reason: "hazard_not_covered", rule: null, updates: [] });
  });

  it("works out deliveries from now, if that's later than the trigger", () => {
    const a = answer("damp-and-mould", started, { preferences: { channels: ["email"] }, now: new Date("2027-02-01T12:00:00Z") });
    expect(a.updates[0]!.delivery!.at).toBe("2027-02-01T12:00:00.000Z");
  });
});
