import { describe, expect, it } from "vitest";
import { expandIncludes, fill, includesIn, markersIn, placeholdersIn, stripMarkers } from "./text.js";

describe("template syntax", () => {
  const text = "{# must: when #}We'll visit on {{appointment_date}}, {{ appointment_window }}.\n\n{{> contact-us}}";

  it("finds placeholders, includes and markers", () => {
    expect(placeholdersIn(text)).toEqual(["appointment_date", "appointment_window"]);
    expect(includesIn(text)).toEqual(["contact-us"]);
    expect(markersIn(text)).toEqual(["when"]);
  });

  it("doesn't mistake an include for a placeholder", () => {
    expect(placeholdersIn("{{> housing-ombudsman}}")).toEqual([]);
  });

  it("includes shared content, including content inside content", () => {
    const content = (id: string) => ({ a: "A then {{> b}}", b: "B with {{reference}}" })[id as "a"] ?? null;
    expect(expandIncludes("Start. {{> a}}", content)).toBe("Start. A then B with {{reference}}");
    expect(expandIncludes("{{> missing}}", content)).toBe("{{> missing}}");
  });

  it("stops content that includes itself", () => {
    expect(() => expandIncludes("{{> a}}", () => "{{> a}}")).toThrow(/includes itself/);
  });

  it("removes markers and fills placeholders, listing any that are missing", () => {
    const { text: out, missing } = fill(stripMarkers(text), { appointment_date: "Thursday 14 January 2027" });
    expect(out).toBe("We'll visit on Thursday 14 January 2027, {{ appointment_window }}.\n\n{{> contact-us}}");
    expect(missing).toEqual(["appointment_window"]);
  });
});
