// Types for the plans, templates and delivery rules. The package keeps the
// data's own snake_case names, so what you read here matches the published
// files and the YAML in plans/.

export type Family = "awaab" | "complaint" | "stairs";
export type Basis = "law" | "guidance" | "good_practice";
export type Channel = "text" | "email" | "letter" | "phone" | "portal" | "in_person";
export type Form = "short" | "full";

export type EventName =
  | "inspection_booked"
  | "investigation_concluded"
  | "works_booked"
  | "works_completed"
  | "supplementary_work_booked"
  | "supplementary_work_completed"
  | "extension_agreed"
  | "response_sent"
  | "access_failed"
  | "complaint_acknowledged"
  | "escalation_acknowledged"
  | "work_no_longer_needed";

/** The booking events that can carry an appointment time. */
export type BookingEvent = "inspection_booked" | "works_booked" | "supplementary_work_booked";

export type TriggerCode = "clock_started" | "clock_warning" | "clock_at_risk" | "clock_met" | "clock_breached" | "event" | "appointment";

export type Source = { title: string; url: string; section: string | null; ohom_register_id: string };

export type Trigger = {
  code: TriggerCode;
  /** For clock_started, clock_warning, clock_met and clock_breached. */
  clock?: string;
  /** For clock_at_risk and event: only these clocks. */
  clocks?: string[];
  event?: EventName;
  /** For clock_warning: the share of the time used. */
  at?: number;
  /** For appointment: the booking events it watches. */
  events?: BookingEvent[];
  /** For appointment: how many calendar days before the appointment. */
  days_before?: number;
  text: string;
};

export type SendBy =
  | { type: "clock"; clock: string; set_by: "clocks" }
  | { type: "trigger_clock"; set_by: "clocks" }
  | { type: "offset"; value: number; unit: "hours" | "working_days" | "calendar_days"; set_by: "guidance" | "open_housing" }
  | { type: "same_working_day" | "next_working_day" | "same_day"; set_by: "guidance" | "open_housing" };

/** When an update isn't needed after all. */
export type NotNeededIf = { code: "all_work_done_before_send_by"; text: string; basis: Basis; sources: Source[] };

export type MustInclude = { id: string; text: string; basis: Basis; sources?: Source[]; templates?: string[] };
export type ReviewEntry = { by: string | null; on: string | null };

export type Update = {
  id: string;
  version: number;
  label: string;
  resident_label: string;
  basis: Basis;
  open_housing_suggestion: boolean;
  sources: Source[];
  trigger: Trigger;
  send_by: SendBy;
  urgent: boolean;
  not_needed_if?: NotNeededIf;
  must_include: MustInclude[];
  channels: { allowed: Channel[]; must_be_in_writing: boolean };
  templates: string[];
  ohom_activities: string[];
  effective_from: string;
  effective_to: string | null;
  supersedes: number | null;
  change_note: string | null;
  review: { legal: ReviewEntry; residents: ReviewEntry };
};

export type Plan = { situation: string; family: Family; updates: string[] };
export type FamilyInfo = { family: Family; title: string; jurisdiction: "england" };

/** The compiled plans: data/plans.json. */
export type PlanData = { about: string; families: FamilyInfo[]; updates: Update[]; plans: Plan[] };

export type Wording = { short: string; full: { subject: string; body: string }; resident_explainer: string };
export type Template = {
  id: string;
  update: string;
  note?: string;
  credit?: string;
  needs_review?: ("health" | "legal" | "residents")[];
  languages: Record<string, Wording>;
};
export type Content = {
  id: string;
  title: string;
  basis: Basis;
  needs_review: ("health" | "legal" | "residents")[];
  sources: Source[];
  licence?: string;
  text: Record<string, string>;
};
export type Placeholder = { id: string; description: string; example: string };

/** The compiled templates: data/templates.json. Shared content is kept separate, not resolved. */
export type TemplateData = { about: string; placeholders: Placeholder[]; content: Content[]; templates: Template[] };

export type AccessibleFormat = "large_print" | "easy_read" | "translation" | "braille" | "british_sign_language";

/** The notes deliver() can give. Their wording is in delivery-rules.yaml. */
export type DeliveryNote =
  | "urgent"
  | "held_for_quiet_hours"
  | "switched_channel_for_deadline"
  | "sent_in_quiet_hours_for_deadline"
  | "preferred_channel_not_allowed"
  | "also_in_writing"
  | "accessible_formats"
  | "too_late";

export type DeliveryRules = {
  version: number;
  jurisdiction: "england";
  working_day: { ends: string; basis: Basis; note: string };
  quiet_hours: { from: string; to: string; channels: Channel[]; basis: Basis; note: string };
  channels: { id: Channel; written: boolean }[];
  forms: Record<Channel, Form>;
  preferred_channel: { rule: string; basis: Basis; sources: Source[] };
  accessible_formats: { formats: AccessibleFormat[]; basis: Basis; sources: Source[] };
  notes: Record<DeliveryNote, string>;
  /** What every answer says about itself. */
  notices: { not_legal_advice: string; not_reviewed: string };
};
