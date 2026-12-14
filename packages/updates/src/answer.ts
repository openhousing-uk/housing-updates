// answer(): everything the page shows for one situation, as plain JSON, so a
// future hosted API would return exactly what the page shows. Built from
// plan(), render() and deliver(). Times are ISO 8601 strings.
import { DELIVERY_RULES, NOT_LEGAL_ADVICE, NOT_REVIEWED, templateById } from "./data.js";
import { deliver, type Preferences } from "./deliver.js";
import { plan, type PlanOptions, type PlannedUpdate } from "./plan.js";
import { render } from "./render.js";
import type { Basis, Channel, DeliveryNote, Form, MustInclude, Source, TriggerCode, Update } from "./types.js";

/** The version of the answer's shape. Goes up when a field changes or goes. */
export const ANSWER_FORMAT = 1;

export type AnswerOptions = PlanOptions & {
  /** The resident's preferences. When given, each update says when and how to send it. */
  preferences?: Preferences;
  /** Placeholder values. Anything missing stays as {{name}} and is listed. */
  values?: Record<string, string>;
  language?: string;
  /** The time now, if later than the trigger: deliveries are worked out from then. */
  now?: Date;
};

export type AnsweredTemplate = {
  id: string;
  note: string | null;
  credit: string | null;
  needs_review: string[];
  short: { text: string; missing: string[] };
  full: { subject: string; text: string; missing: string[] };
  resident_explainer: { text: string; missing: string[] };
};

type AboutUpdate = {
  id: string;
  version: number;
  label: string;
  resident_label: string;
  basis: Basis;
  open_housing_suggestion: boolean;
  sources: Source[];
  urgent: boolean;
  send_by_set_by: string;
  must_include: MustInclude[];
  channels: { allowed: Channel[]; must_be_in_writing: boolean };
  review: Update["review"];
  /** False until both a legal and a residents' review are recorded: the page says "not yet reviewed". */
  reviewed: boolean;
  templates: AnsweredTemplate[];
};

export type AnsweredDelivery = {
  at: string;
  channel: Channel;
  form: Form;
  also_in_writing: Channel | null;
  formats: string[];
  notes: { code: DeliveryNote; text: string }[];
};

export type AnsweredUpdate = AboutUpdate & {
  trigger: { code: TriggerCode; text: string; at: string; clock: string | null };
  send_by: string | null;
  delivery: AnsweredDelivery | null;
};

export type NotNeededUpdate = AnsweredUpdate & { not_needed: { text: string; basis: Basis; sources: Source[] } };
export type WaitingUpdate = AboutUpdate & { trigger: { code: TriggerCode; text: string } };

export type AnswerJson = {
  format: number;
  situation: { id: string; label: string };
  started_at: string;
  covered: boolean;
  not_covered_reason: string | null;
  rule: { id: string; version: number; label: string } | null;
  /** Updates due now or done, in order of send-by time. */
  updates: AnsweredUpdate[];
  /** Updates whose trigger happened, but which aren't needed after all. */
  not_needed: NotNeededUpdate[];
  /** "When this happens": updates still waiting for their trigger. */
  waiting: WaitingUpdate[];
  /** That this isn't legal advice. Show it with the answer. */
  not_legal_advice: string;
  /** That the plans and wording haven't been reviewed, or null once every update in the answer has been. */
  not_reviewed: string | null;
};

export function answer(situationId: string, startedAt: Date, options: AnswerOptions = {}): AnswerJson {
  const result = plan(situationId, startedAt, options);
  const language = options.language ?? "en";
  const values = options.values ?? {};
  const base = {
    format: ANSWER_FORMAT,
    situation: { id: result.situation.id, label: result.situation.label },
    started_at: startedAt.toISOString(),
  };
  if (!result.covered) {
    return {
      ...base, covered: false, not_covered_reason: result.reason, rule: null, updates: [], not_needed: [], waiting: [],
      not_legal_advice: NOT_LEGAL_ADVICE, not_reviewed: NOT_REVIEWED,
    };
  }

  const templates = (u: Update): AnsweredTemplate[] =>
    u.templates.map((id) => {
      const t = templateById(id)!;
      const short = render(id, values, "short", language);
      const full = render(id, values, "full", language);
      const explainer = render(id, values, "resident_explainer", language);
      return {
        id,
        note: t.note ?? null,
        credit: t.credit ?? null,
        needs_review: t.needs_review ?? [],
        short: { text: short.text, missing: short.missing },
        full: { subject: full.subject ?? "", text: full.text, missing: full.missing },
        resident_explainer: { text: explainer.text, missing: explainer.missing },
      };
    });

  const about = (u: Update): AboutUpdate => ({
    id: u.id,
    version: u.version,
    label: u.label,
    resident_label: u.resident_label,
    basis: u.basis,
    open_housing_suggestion: u.open_housing_suggestion,
    sources: u.sources,
    urgent: u.urgent,
    send_by_set_by: u.send_by.set_by,
    must_include: u.must_include,
    channels: u.channels,
    review: u.review,
    reviewed: u.review.legal.by !== null && u.review.residents.by !== null,
    templates: templates(u),
  });

  const answered = (p: PlannedUpdate): AnsweredUpdate => {
    let delivery: AnsweredDelivery | null = null;
    if (options.preferences) {
      const at = options.now && options.now.getTime() > p.trigger.at.getTime() ? options.now : p.trigger.at;
      const d = deliver(p, options.preferences, at);
      delivery = {
        at: d.at.toISOString(),
        channel: d.channel,
        form: d.form,
        also_in_writing: d.alsoInWriting,
        formats: d.formats,
        notes: d.notes.map((code) => ({ code, text: DELIVERY_RULES.notes[code] })),
      };
    }
    return {
      ...about(p.update),
      trigger: { code: p.trigger.code, text: p.update.trigger.text, at: p.trigger.at.toISOString(), clock: p.trigger.clock },
      send_by: p.sendBy?.toISOString() ?? null,
      delivery,
    };
  };

  const updates = result.updates.map(answered);
  return {
    ...base,
    covered: true,
    not_covered_reason: null,
    rule: { id: result.rule.id, version: result.rule.version, label: result.rule.label },
    updates,
    not_needed: result.notNeeded.map((p) => ({
      ...answered(p),
      delivery: null,
      not_needed: { text: p.update.not_needed_if!.text, basis: p.update.not_needed_if!.basis, sources: p.update.not_needed_if!.sources },
    })),
    waiting: result.waiting.map((u) => ({ ...about(u), trigger: { code: u.trigger.code, text: u.trigger.text } })),
    not_legal_advice: NOT_LEGAL_ADVICE,
    // As the page: reviewed only when there are updates and every one has been.
    not_reviewed: updates.length > 0 && updates.every((u) => u.reviewed) ? null : NOT_REVIEWED,
  };
}
