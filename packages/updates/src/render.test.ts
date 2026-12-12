// render() fills in every form of every template, in every language, with the
// made-up example values from content/placeholders.yaml.
import { describe, expect, it } from "vitest";
import { PLACEHOLDERS, TEMPLATES } from "./data.js";
import { RenderInputError, render, type RenderForm } from "./render.js";

const examples = Object.fromEntries(PLACEHOLDERS.map((p) => [p.id, p.example]));
const FORMS: RenderForm[] = ["short", "full", "resident_explainer"];

describe("render() with every template", () => {
  for (const t of TEMPLATES) {
    for (const language of Object.keys(t.languages)) {
      for (const form of FORMS) {
        it(`${t.id} (${language}, ${form})`, () => {
          const r = render(t.id, examples, form, language);
          expect(r.missing).toEqual([]);
          expect(r.text).not.toMatch(/\{\{|\}\}|\{#|#\}/);
          expect(r.text.trim().length).toBeGreaterThan(20);
          if (form === "full") expect(r.subject).toMatch(/\S/);
          else expect(r.subject).toBeNull();
          for (const value of Object.values(examples)) if (r.text.includes(value)) return;
          if (form !== "resident_explainer") throw new Error("no placeholder value appears in the text");
        });
      }
    }
  }
});

describe("render()", () => {
  it("never invents a value: missing ones stay as they are and are listed once", () => {
    const r = render("awaab.significant.inspection_booked", { landlord_name: "Example Homes" }, "full");
    expect(r.missing).toContain("reference");
    expect(r.missing).toContain("appointment_date");
    expect(new Set(r.missing).size).toBe(r.missing.length);
    expect(r.subject).toContain("{{appointment_date}}");
    expect(r.text).toContain("{{resident_name}}");
    expect(r.text).toContain("Example Homes");
  });

  it("includes shared content and removes the must-include markers", () => {
    const r = render("awaab.significant.written_summary.no_action", examples, "full");
    expect(r.text).not.toContain("{{>");
    expect(r.text).not.toContain("must:");
    expect(r.text).toContain(examples.contact_phone);
  });

  it("rejects an unknown template, language or form", () => {
    expect(() => render("awaab.no_such_template", {}, "short")).toThrow(RenderInputError);
    expect(() => render("awaab.significant.acknowledge", {}, "short", "cy")).toThrow(/no "cy" wording/);
    expect(() => render("awaab.significant.acknowledge", {}, "long" as never)).toThrow(/no form/);
  });
});
