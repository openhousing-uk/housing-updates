import { describe, expect, it } from "vitest";
import { updateInForceOn } from "./data.js";
import { DeliverInputError, deliver, quietHoursEnd } from "./deliver.js";
import type { Update } from "./types.js";

const update = (id: string): Update => updateInForceOn(id, "2027-06-01")!;
const runningLate = update("awaab.significant.running_late");
const summary = update("awaab.significant.written_summary");
const altAccommodation = update("awaab.significant.alternative_accommodation");

describe("quietHoursEnd()", () => {
  const q = { from: "20:00", to: "08:00" };
  it("works across midnight, in London time", () => {
    expect(quietHoursEnd(new Date("2027-01-11T19:59:00Z"), q)).toBeNull();
    expect(quietHoursEnd(new Date("2027-01-11T20:00:00Z"), q)?.toISOString()).toBe("2027-01-12T08:00:00.000Z");
    expect(quietHoursEnd(new Date("2027-01-12T07:59:00Z"), q)?.toISOString()).toBe("2027-01-12T08:00:00.000Z");
    expect(quietHoursEnd(new Date("2027-01-12T08:00:00Z"), q)).toBeNull();
    // 9:30pm BST is 20:30Z; quiet hours end at 8am BST, 07:00Z.
    expect(quietHoursEnd(new Date("2027-07-12T20:30:00Z"), q)?.toISOString()).toBe("2027-07-13T07:00:00.000Z");
  });
  it("works for quiet hours within a day, and none", () => {
    expect(quietHoursEnd(new Date("2027-01-11T13:30:00Z"), { from: "13:00", to: "14:00" })?.toISOString()).toBe("2027-01-11T14:00:00.000Z");
    expect(quietHoursEnd(new Date("2027-01-11T14:00:00Z"), { from: "13:00", to: "14:00" })).toBeNull();
    expect(quietHoursEnd(new Date("2027-01-11T23:00:00Z"), { from: "08:00", to: "08:00" })).toBeNull();
  });
});

describe("deliver()", () => {
  it("uses the preferred channel, and the form for it", () => {
    const d = deliver({ update: runningLate, sendBy: null }, { channels: ["email", "text"] }, new Date("2027-01-11T10:00:00Z"));
    expect(d).toEqual({ at: new Date("2027-01-11T10:00:00Z"), channel: "email", form: "full", alsoInWriting: null, formats: [], notes: [] });
  });

  it("uses the plan's order when there's no preference", () => {
    expect(deliver({ update: runningLate, sendBy: null }, {}, new Date("2027-01-11T10:00:00Z")).channel).toBe("text");
  });

  it("follows the landlord's own quiet hours, or none", () => {
    const at = new Date("2027-01-11T19:00:00Z");
    expect(deliver({ update: runningLate, sendBy: null }, { channels: ["text"], quietHours: { from: "18:00", to: "09:00" } }, at).at.toISOString()).toBe("2027-01-12T09:00:00.000Z");
    expect(deliver({ update: runningLate, sendBy: null }, { channels: ["text"], quietHours: null }, at).at).toEqual(at);
  });

  it("sends in quiet hours when there's no other way to meet the deadline", () => {
    const sendBy = new Date("2027-01-12T06:00:00Z");
    const d = deliver({ update: runningLate, sendBy }, { channels: ["text"] }, new Date("2027-01-11T22:00:00Z"));
    // running_late allows text, email, letter and phone; email isn't covered by quiet hours, so it switches.
    expect(d).toMatchObject({ channel: "email", notes: ["switched_channel_for_deadline"] });
    const phoneOnly = { ...runningLate, channels: { allowed: ["phone" as const], must_be_in_writing: false } };
    expect(deliver({ update: phoneOnly, sendBy }, {}, new Date("2027-01-11T22:00:00Z"))).toMatchObject({
      channel: "phone",
      at: new Date("2027-01-11T22:00:00Z"),
      notes: ["sent_in_quiet_hours_for_deadline"],
    });
  });

  it("never meets an update that must be in writing by phone alone", () => {
    const d = deliver({ update: altAccommodation, sendBy: null }, { channels: ["phone"] }, new Date("2027-01-11T10:00:00Z"));
    expect(d).toMatchObject({ channel: "phone", alsoInWriting: "letter", notes: ["also_in_writing"] });
  });

  it("uses an allowed channel when the preferred one isn't, and says so", () => {
    const d = deliver({ update: summary, sendBy: null }, { channels: ["text", "email"] }, new Date("2027-01-11T10:00:00Z"));
    expect(d).toMatchObject({ channel: "email", notes: ["preferred_channel_not_allowed"] });
  });

  it("says when it's already late, and returns accessible formats", () => {
    const d = deliver({ update: summary, sendBy: new Date("2027-01-10T23:59:59Z") }, { formats: ["braille"] }, new Date("2027-01-11T10:00:00Z"));
    expect(d).toMatchObject({ channel: "letter", formats: ["braille"], notes: ["too_late", "accessible_formats"] });
  });

  it("rejects unknown channels, formats and times", () => {
    const at = new Date("2027-01-11T10:00:00Z");
    expect(() => deliver({ update: summary, sendBy: null }, { channels: ["fax" as never] }, at)).toThrow(DeliverInputError);
    expect(() => deliver({ update: summary, sendBy: null }, { formats: ["audio" as never] }, at)).toThrow(/no format/);
    expect(() => deliver({ update: summary, sendBy: null }, { quietHours: { from: "8pm", to: "8am" } }, at)).toThrow(/HH:MM/);
  });
});
