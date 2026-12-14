// Housing updates: what a social landlord in England should tell a resident,
// when, and in what words. Plans and templates are data; the planner is pure.
// Deadlines come from @openhousing/clocks, so the two projects never disagree.
export {
  UPDATES, PLANS, FAMILIES, TEMPLATES, CONTENT, PLACEHOLDERS, DELIVERY_RULES, NOT_LEGAL_ADVICE, NOT_REVIEWED,
  planFor, versionsOfUpdate, updateInForceOn, templateById,
} from "./data.js";
export { plan, PlanInputError, type PlanEvent, type PlanOptions, type PlannedUpdate, type PlanResult } from "./plan.js";
export { render, RenderInputError, type Rendered, type RenderForm } from "./render.js";
export { deliver, quietHoursEnd, DeliverInputError, type Delivery, type Preferences, type QuietHours } from "./deliver.js";
export {
  answer, ANSWER_FORMAT,
  type AnswerJson, type AnswerOptions, type AnsweredUpdate, type AnsweredTemplate, type AnsweredDelivery, type NotNeededUpdate, type WaitingUpdate,
} from "./answer.js";
export { PLACEHOLDER, INCLUDE, MARKER, placeholdersIn, includesIn, markersIn, expandIncludes, stripMarkers, fill } from "./text.js";
export type * from "./types.js";
