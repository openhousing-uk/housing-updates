// deliver(): when and how one update should go, following delivery-rules.yaml.
//
// - The resident's preferred channel first, then the plan's other allowed
//   channels in the order listed.
// - Quiet hours: texts and calls wait until quiet hours end, unless the update
//   is urgent. If waiting would miss the deadline, use an allowed channel that
//   quiet hours don't cover, or if there isn't one, send it straight away.
// - In writing: an update that must be in writing is never sent only by phone
//   or in person; deliver() names a written channel to send it by too.
// - Accessible formats: returned with the update. They aren't made here.
//
// Pure: the time is passed in. It never sends anything.
import { addDays, londonDate, londonInstant } from "@openhousing/clocks";
import { DELIVERY_RULES } from "./data.js";
import type { AccessibleFormat, Channel, DeliveryNote, Form, Update } from "./types.js";

export type QuietHours = { from: string; to: string };

export type Preferences = {
  /** The resident's channels, most preferred first. */
  channels?: Channel[];
  /** Accessible formats the resident needs. */
  formats?: AccessibleFormat[];
  /** The landlord's own quiet hours, or null for none. Leave out for the default in delivery-rules.yaml. */
  quietHours?: QuietHours | null;
};

export type Delivery = {
  /** When to send it: the time given, or when quiet hours end. */
  at: Date;
  channel: Channel;
  /** Which template form the channel uses. */
  form: Form;
  /** A written channel to send it by too, when it must be in writing and the channel isn't. */
  alsoInWriting: Channel | null;
  formats: AccessibleFormat[];
  /** Codes explained in delivery-rules.yaml (notes), in the order they apply. */
  notes: DeliveryNote[];
};

export class DeliverInputError extends Error {
  constructor(public readonly code: "unknown_channel" | "unknown_format" | "bad_time", message: string) {
    super(message);
    this.name = "DeliverInputError";
  }
}

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const written = (c: Channel) => DELIVERY_RULES.channels.find((x) => x.id === c)?.written ?? false;

/** If `at` is in quiet hours, when they end; otherwise null. Quiet hours can run past midnight. */
export function quietHoursEnd(at: Date, quiet: QuietHours): Date | null {
  if (quiet.from === quiet.to) return null;
  const day = londonDate(at);
  const from = londonInstant(day, quiet.from).getTime();
  const to = londonInstant(day, quiet.to).getTime();
  const t = at.getTime();
  if (quiet.from > quiet.to) {
    // Overnight, such as 20:00 to 08:00.
    if (t >= from) return londonInstant(addDays(day, 1), quiet.to);
    if (t < to) return new Date(to);
    return null;
  }
  return t >= from && t < to ? new Date(to) : null;
}

/** When and how to send an update that's due by `sendBy`, if it's ready to go at `at`. */
export function deliver(item: { update: Update; sendBy: Date | null }, preferences: Preferences = {}, at: Date): Delivery {
  const { update, sendBy } = item;
  const allowed = update.channels.allowed;
  const known = new Set(DELIVERY_RULES.channels.map((c) => c.id));
  for (const c of preferences.channels ?? []) if (!known.has(c)) throw new DeliverInputError("unknown_channel", `There's no channel called "${c}".`);
  const formats = preferences.formats ?? [];
  for (const f of formats) if (!DELIVERY_RULES.accessible_formats.formats.includes(f)) throw new DeliverInputError("unknown_format", `There's no format called "${f}".`);
  const quiet = preferences.quietHours === undefined ? DELIVERY_RULES.quiet_hours : preferences.quietHours;
  if (quiet && !(TIME.test(quiet.from) && TIME.test(quiet.to))) throw new DeliverInputError("bad_time", "Give quiet hours as HH:MM.");

  const notes: DeliveryNote[] = [];
  const preferred = (preferences.channels ?? []).filter((c) => allowed.includes(c));
  const order = [...new Set([...preferred, ...allowed])];
  if (preferences.channels?.length && !allowed.includes(preferences.channels[0]!)) notes.push("preferred_channel_not_allowed");
  if (sendBy && at.getTime() > sendBy.getTime()) notes.push("too_late");

  let channel = order[0]!;
  let when = at;
  const quietChannels = DELIVERY_RULES.quiet_hours.channels;
  const ends = quiet && quietChannels.includes(channel) ? quietHoursEnd(at, quiet) : null;
  if (ends) {
    if (update.urgent) notes.push("urgent");
    else if (!sendBy || ends.getTime() <= sendBy.getTime()) {
      when = ends;
      notes.push("held_for_quiet_hours");
    } else {
      const other = order.find((c) => !quietChannels.includes(c));
      if (other) {
        channel = other;
        notes.push("switched_channel_for_deadline");
      } else notes.push("sent_in_quiet_hours_for_deadline");
    }
  }

  let alsoInWriting: Channel | null = null;
  if (update.channels.must_be_in_writing && !written(channel)) {
    alsoInWriting = order.find((c) => c !== channel && written(c)) ?? null;
    if (alsoInWriting) notes.push("also_in_writing");
  }
  if (formats.length) notes.push("accessible_formats");

  return { at: when, channel, form: DELIVERY_RULES.forms[channel], alsoInWriting, formats: [...formats], notes };
}
