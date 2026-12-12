// Housing updates: what a social landlord in England should tell a resident,
// when, and in what words. Plans and templates are data; the planner is pure.
// Deadlines come from @openhousing/clocks, so the two projects never disagree.
export {
  UPDATES, PLANS, FAMILIES, TEMPLATES, CONTENT, PLACEHOLDERS, DELIVERY_RULES,
  planFor, versionsOfUpdate, updateInForceOn, templateById,
} from "./data.js";
export { plan, PlanInputError, type PlanEvent, type PlanOptions, type PlannedUpdate, type PlanResult } from "./plan.js";
export { PLACEHOLDER, INCLUDE, MARKER, placeholdersIn, includesIn, markersIn, expandIncludes, stripMarkers, fill } from "./text.js";
export type * from "./types.js";
