// The plans, templates and delivery rules, compiled from plans/*.yaml,
// templates/**/*.yaml, content/*.yaml and delivery-rules.yaml by
// `pnpm data:build`. Imported as JSON: this package reads no files.
import plansJson from "../data/plans.json" with { type: "json" };
import templatesJson from "../data/templates.json" with { type: "json" };
import deliveryJson from "../data/delivery-rules.json" with { type: "json" };
import type { DeliveryRules, Plan, PlanData, Template, TemplateData, Update } from "./types.js";

const plans = plansJson as PlanData;
const templates = templatesJson as TemplateData;

/** Every version of every update, in file order. */
export const UPDATES: readonly Update[] = plans.updates;
export const PLANS: readonly Plan[] = plans.plans;
export const FAMILIES = plans.families;
export const TEMPLATES: readonly Template[] = templates.templates;
export const CONTENT = templates.content;
export const PLACEHOLDERS = templates.placeholders;
export const DELIVERY_RULES = deliveryJson as DeliveryRules;

/** "This isn’t legal advice." Every answer says it, as the page does. */
export const NOT_LEGAL_ADVICE: string = DELIVERY_RULES.notices.not_legal_advice;
/** Said until every update in an answer has been reviewed by a lawyer and a residents' panel. */
export const NOT_REVIEWED: string = DELIVERY_RULES.notices.not_reviewed;

/** The plan for a Housing clocks situation, or null. */
export function planFor(situation: string): Plan | null {
  return PLANS.find((p) => p.situation === situation) ?? null;
}

/** Every version of an update, oldest first. */
export function versionsOfUpdate(id: string): Update[] {
  return UPDATES.filter((u) => u.id === id).sort((a, b) => a.version - b.version);
}

/** The version of an update in force on a London date (YYYY-MM-DD), or null. */
export function updateInForceOn(id: string, londonDay: string): Update | null {
  return versionsOfUpdate(id).find((u) => u.effective_from <= londonDay && (u.effective_to === null || londonDay < u.effective_to)) ?? null;
}

export function templateById(id: string): Template | null {
  return TEMPLATES.find((t) => t.id === id) ?? null;
}
