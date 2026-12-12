// The planner: turns a situation, a start time and the events so far into the
// updates a resident should get, each with its send-by time, plus the updates
// still waiting for something to happen, and any that aren't needed after all.
//
// Pure: no network, no files, no clock reads. Times, events and the
// working-day calendar are passed in. Deadlines come from @openhousing/clocks.
import {
  WorkingCalendar, addDays, computeDue, endOfLondonDay, endOfPeriod, londonDate, londonInstant, londonMidnight, ruleApplying, ruleById, situationById,
  type ClockRule, type HazardCategory, type LandlordType, type NotCoveredReason, type Situation,
} from "@openhousing/clocks";
import { DELIVERY_RULES, planFor, updateInForceOn } from "./data.js";
import type { BookingEvent, EventName, SendBy, TriggerCode, Update } from "./types.js";

const BOOKINGS: readonly EventName[] = ["inspection_booked", "works_booked", "supplementary_work_booked"] satisfies BookingEvent[];
const COMPLETIONS: readonly EventName[] = ["works_completed", "supplementary_work_completed"];

export type PlanEvent = {
  event: EventName | "clock_at_risk";
  at: Date;
  /** For clock_at_risk and extension_agreed: which Housing clocks rule. */
  clock?: string;
  /** For extension_agreed: the new date (YYYY-MM-DD, London). */
  until?: string;
  /** For inspection_booked, works_booked and supplementary_work_booked: when the visit is. */
  appointmentAt?: Date;
  /** For works_completed and supplementary_work_completed: true when all the required work is now finished. */
  allWorkDone?: boolean;
};

export type PlanOptions = {
  events?: PlanEvent[];
  hazard?: HazardCategory;
  landlord?: LandlordType;
  calendar?: WorkingCalendar;
};

export type PlannedUpdate = {
  update: Update;
  trigger: { code: TriggerCode; at: Date; clock: string | null };
  /** When it must go by, or null if that depends on something that hasn't happened yet. */
  sendBy: Date | null;
};

export type PlanResult =
  | {
      covered: true;
      situation: Situation;
      rule: ClockRule;
      /** Updates whose trigger has happened, in order of send-by time. */
      updates: PlannedUpdate[];
      /** Updates whose trigger happened but which aren't needed after all (see not_needed_if), in plan order. */
      notNeeded: PlannedUpdate[];
      /** Updates in the plan whose trigger hasn't happened yet: "when this happens". In plan order. */
      waiting: Update[];
    }
  | { covered: false; situation: Situation; reason: NotCoveredReason };

export class PlanInputError extends Error {
  constructor(public readonly code: "unknown_situation" | "no_plan" | "hazard_needed" | "landlord_needed" | "bad_event", message: string) {
    super(message);
    this.name = "PlanInputError";
  }
}

type Trigger = { at: Date; clock: string | null };

export function plan(situationId: string, startedAt: Date, options: PlanOptions = {}): PlanResult {
  const situation = situationById(situationId);
  if (!situation) throw new PlanInputError("unknown_situation", `There's no situation called "${situationId}".`);
  const entry = planFor(situationId);
  if (!entry) throw new PlanInputError("no_plan", `There's no plan for "${situationId}".`);
  const hazard = situation.hazard ?? options.hazard;
  if (situation.asks?.includes("hazard") && !hazard) throw new PlanInputError("hazard_needed", "Say which type of hazard it is.");
  if (situation.asks?.includes("landlord") && !options.landlord) throw new PlanInputError("landlord_needed", "Say which type of landlord it is.");
  const context = { hazard, landlord: options.landlord };
  const calendar = options.calendar ?? new WorkingCalendar();
  const events = [...(options.events ?? [])].sort((a, b) => a.at.getTime() - b.at.getTime());
  for (const e of events) {
    if (e.event === "clock_at_risk" && !e.clock) throw new PlanInputError("bad_event", "Say which deadline is at risk.");
    if (e.appointmentAt && !BOOKINGS.includes(e.event as EventName)) throw new PlanInputError("bad_event", `Only a booking can have an appointment time, not ${e.event}.`);
    if (e.appointmentAt && e.appointmentAt.getTime() < e.at.getTime()) throw new PlanInputError("bad_event", "An appointment can't be before it was booked.");
    if (e.allWorkDone !== undefined && !COMPLETIONS.includes(e.event as EventName)) throw new PlanInputError("bad_event", `Only finished work can say all the work is done, not ${e.event}.`);
  }

  const main = ruleApplying(situation.rule, startedAt, context);
  if (!main.rule) return { covered: false, situation, reason: main.reason };
  const startCode = main.rule.starts.code;

  /** When a clock started: with the situation, or at the event it starts on. */
  const clockStart = (ruleId: string): Date | null => {
    if (ruleId === situation.rule || situation.also?.includes(ruleId)) return startedAt;
    const code = ruleById(ruleId).starts.code;
    if (code === startCode) return startedAt;
    return events.find((e) => e.event === code)?.at ?? null;
  };

  /** When a clock is due, with any extension agreed, or null if it hasn't started or doesn't apply. */
  const clockDue = (ruleId: string): Date | null => {
    const start = clockStart(ruleId);
    if (!start) return null;
    const rule = ruleApplying(ruleId, start, context).rule;
    if (!rule) return null;
    const extension = events.filter((e) => e.event === "extension_agreed" && e.clock === ruleId && e.until).pop();
    if (extension && rule.extension.allowed) return endOfLondonDay(extension.until!);
    return computeDue(rule, start, calendar);
  };

  const ends = DELIVERY_RULES.working_day.ends;
  const nextWorkingDay = (day: string) => calendar.nthWorkingDay(addDays(day, 1), 1);

  const sendBy = (rule: SendBy, trigger: Trigger): Date | null => {
    switch (rule.type) {
      case "clock":
        return clockDue(rule.clock);
      case "trigger_clock":
        return trigger.clock ? clockDue(trigger.clock) : null;
      case "offset":
        return rule.unit === "hours"
          ? new Date(trigger.at.getTime() + rule.value * 3600_000)
          : endOfPeriod({ value: rule.value, unit: rule.unit }, true, trigger.at, calendar);
      case "same_working_day": {
        const day = londonDate(trigger.at);
        const close = londonInstant(day, ends);
        if (calendar.isWorkingDay(day) && trigger.at.getTime() < close.getTime()) return close;
        return londonInstant(nextWorkingDay(day), ends);
      }
      case "next_working_day":
        return londonInstant(nextWorkingDay(londonDate(trigger.at)), ends);
      case "same_day": {
        const day = londonDate(trigger.at);
        const close = londonInstant(day, ends);
        return trigger.at.getTime() < close.getTime() ? close : endOfLondonDay(day);
      }
    }
  };

  const triggers = (u: Update): Trigger[] => {
    const t = u.trigger;
    const matches = (clock: string | undefined) => !t.clocks || (clock !== undefined && t.clocks.includes(clock));
    switch (t.code) {
      case "clock_started": {
        const at = clockStart(t.clock!);
        return at ? [{ at, clock: t.clock! }] : [];
      }
      case "event":
        return events.filter((e) => e.event === t.event && matches(e.clock)).map((e) => ({ at: e.at, clock: e.clock ?? null }));
      case "clock_at_risk":
        return events.filter((e) => e.event === "clock_at_risk" && matches(e.clock)).map((e) => ({ at: e.at, clock: e.clock! }));
      case "clock_breached": {
        const due = clockDue(t.clock!);
        return due ? [{ at: new Date(due.getTime() + 1), clock: t.clock! }] : [];
      }
      case "clock_warning": {
        const start = clockStart(t.clock!);
        const due = clockDue(t.clock!);
        if (!start || !due) return [];
        return [{ at: new Date(start.getTime() + t.at! * (due.getTime() - start.getTime())), clock: t.clock! }];
      }
      case "appointment": {
        // From the start of the day, days_before days before each appointment. Not if it was booked on or after that
        // day (the booking update covers it), or if the same kind of visit was booked again before then.
        const bookings = events.filter((e) => t.events!.includes(e.event as BookingEvent) && e.appointmentAt);
        return bookings.flatMap((e) => {
          const at = londonMidnight(addDays(londonDate(e.appointmentAt!), -t.days_before!));
          if (e.at.getTime() >= at.getTime()) return [];
          const rebooked = bookings.some((later) => later !== e && later.event === e.event && later.at.getTime() > e.at.getTime() && later.at.getTime() < at.getTime());
          return rebooked ? [] : [{ at, clock: null }];
        });
      }
      case "clock_met":
        // Needs to know when the duty was met, which plan() doesn't take yet.
        return [];
    }
  };

  /** Whether an update that has happened isn't needed after all. */
  const notNeeded = (u: Update, by: Date | null): boolean => {
    if (!u.not_needed_if || !by) return false;
    return events.some((e) => e.allWorkDone === true && e.at.getTime() <= by.getTime());
  };

  const day = londonDate(startedAt);
  const planned: (PlannedUpdate & { order: number })[] = [];
  const skipped: PlannedUpdate[] = [];
  const waiting: Update[] = [];
  entry.updates.forEach((id, order) => {
    const update = updateInForceOn(id, day);
    if (!update) return;
    const happened = triggers(update);
    if (!happened.length) waiting.push(update);
    for (const trigger of happened) {
      const item = { update, trigger: { code: update.trigger.code, ...trigger }, sendBy: sendBy(update.send_by, trigger) };
      if (notNeeded(update, item.sendBy)) skipped.push(item);
      else planned.push({ ...item, order });
    }
  });
  planned.sort((a, b) => {
    const as = a.sendBy?.getTime() ?? Infinity;
    const bs = b.sendBy?.getTime() ?? Infinity;
    return as - bs || a.trigger.at.getTime() - b.trigger.at.getTime() || a.order - b.order;
  });
  return { covered: true, situation, rule: main.rule, updates: planned.map(({ order: _order, ...p }) => p), notNeeded: skipped, waiting };
}
