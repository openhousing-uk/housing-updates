// render(): fills in one form of a template. Shared content is included, the
// must-include markers are removed, and placeholders are filled from the values
// given. It never invents a value: a missing one is left as {{name}} and listed.
import { CONTENT, templateById } from "./data.js";
import { expandIncludes, fill, stripMarkers } from "./text.js";
import type { Form } from "./types.js";

export type RenderForm = Form | "resident_explainer";

export type Rendered = {
  /** The subject line, for the full form only. */
  subject: string | null;
  text: string;
  /** Placeholders with no value, once each, in the order they first appear. */
  missing: string[];
};

export class RenderInputError extends Error {
  constructor(public readonly code: "unknown_template" | "unknown_language" | "unknown_form", message: string) {
    super(message);
    this.name = "RenderInputError";
  }
}

export function render(templateId: string, values: Record<string, string>, form: RenderForm, language = "en"): Rendered {
  const template = templateById(templateId);
  if (!template) throw new RenderInputError("unknown_template", `There's no template called "${templateId}".`);
  const wording = template.languages[language];
  if (!wording) throw new RenderInputError("unknown_language", `Template "${templateId}" has no "${language}" wording.`);
  const content = (id: string) => CONTENT.find((c) => c.id === id)?.text[language] ?? null;
  const prepare = (text: string) => stripMarkers(expandIncludes(text, content));

  switch (form) {
    case "short": {
      const body = fill(prepare(wording.short), values);
      return { subject: null, text: body.text, missing: body.missing };
    }
    case "resident_explainer": {
      const body = fill(prepare(wording.resident_explainer), values);
      return { subject: null, text: body.text, missing: body.missing };
    }
    case "full": {
      const subject = fill(prepare(wording.full.subject), values);
      const body = fill(prepare(wording.full.body), values);
      return { subject: subject.text, text: body.text, missing: [...new Set([...subject.missing, ...body.missing])] };
    }
    default:
      throw new RenderInputError("unknown_form", `There's no form called "${String(form)}".`);
  }
}
