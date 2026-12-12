// The page. It gets every update from answer() in @openhousing/updates and every
// legal deadline from answer() in @openhousing/clocks, so a hosted API built
// later would return exactly what this page shows. This file only reads the
// form, draws the timeline and keeps the link up to date. Nothing entered here
// leaves the browser.
import {
  FAMILIES, HAZARD_CATEGORIES, LANDLORD_TYPES, SITUATIONS, AnswerInputError, answer as clocksAnswer, durationText, endOfLondonDay,
  longDateTime, londonClock, londonDate, londonInstant, ruleById, situationById, type AnswerResult, type Deadline, type Situation,
} from "@openhousing/clocks";
import {
  DELIVERY_RULES, PLACEHOLDERS, PlanInputError, UPDATES, answer, planFor, render,
  type AnswerJson, type AnsweredUpdate, type Basis, type Channel, type PlanEvent, type SendBy, type Update, type WaitingUpdate,
} from "@openhousing/updates";

/** Set by the build from site/site.json. */
declare const __CLOCKS_URL__: string;

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const form = $<HTMLFormElement>("plan");
const situationSelect = $<HTMLSelectElement>("situation");
const hazardField = $("hazard-field");
const hazardSelect = $<HTMLSelectElement>("hazard");
const landlordField = $("landlord-field");
const landlordOptions = $("landlord-options");
const dateInput = $<HTMLInputElement>("date");
const timeInput = $<HTMLInputElement>("time");
const whenLegend = $("when-legend");
const eventsBox = $<HTMLDetailsElement>("events-box");
const eventsList = $("events");
const result = $("result");
const announce = $("announce");

/** An element with text and children. Text is always set as text, never as HTML. */
function el<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, string> = {}, ...children: (Node | string | null | false | undefined)[]) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  for (const c of children) if (c !== null && c !== false && c !== undefined) node.append(c);
  return node;
}

// ---------------------------------------------------------------- words for the page

const BASIS: Record<Basis, string> = { law: "Law", guidance: "Guidance", good_practice: "Good practice" };
const CHANNEL: Record<Channel, string> = { text: "text message", email: "email", letter: "letter", phone: "phone call", portal: "portal message", in_person: "in person" };
const EVENT_LABELS: Record<string, string> = {
  inspection_booked: "An inspection was booked",
  investigation_concluded: "The investigation finished",
  works_booked: "Safety work was booked",
  works_completed: "Safety work was finished",
  supplementary_work_booked: "Other work to stop it coming back was booked",
  supplementary_work_completed: "Other work to stop it coming back was finished",
  work_no_longer_needed: "The work is no longer needed",
  access_failed: "We couldn’t get in",
  clock_at_risk: "We expect to miss a deadline",
  extension_agreed: "More time was agreed",
  complaint_acknowledged: "The complaint was acknowledged",
  escalation_acknowledged: "The request to escalate was acknowledged",
  response_sent: "The response was sent",
};
const EVENT_ORDER = Object.keys(EVENT_LABELS);
const BOOKINGS = ["inspection_booked", "works_booked", "supplementary_work_booked"];
const COMPLETIONS = ["works_completed", "supplementary_work_completed"];

const list = (items: string[]) => (items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} or ${items.at(-1)}`);
/** "17:00" as "5pm". */
function clockWords(hhmm: string): string {
  const [h, m] = hhmm.split(":").map(Number) as [number, number];
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}${m ? `:${String(m).padStart(2, "0")}` : ""}${h < 12 ? "am" : "pm"}`;
}
const workingDayEnds = clockWords(DELIVERY_RULES.working_day.ends);

function sendByWords(u: Update): string {
  const s: SendBy = u.send_by;
  switch (s.type) {
    case "clock":
      return u.trigger.code === "clock_started" && u.trigger.clock === s.clock
        ? `Within ${durationText(ruleById(s.clock).duration)}`
        : `By the deadline for ${ruleById(s.clock).shortLabel.toLowerCase()}`;
    case "trigger_clock": return "By the deadline that’s at risk";
    case "offset": return `Within ${durationText({ value: s.value, unit: s.unit })}`;
    case "same_working_day": return `By ${workingDayEnds} the same working day`;
    case "next_working_day": return `By ${workingDayEnds} the next working day`;
    case "same_day": return `By ${workingDayEnds} that day`;
  }
}

const examples = Object.fromEntries(PLACEHOLDERS.map((p) => [p.id, p.example]));

// ---------------------------------------------------------------- the form

const familyOf = (s: Situation) => ruleById(s.rule).family;
for (const f of FAMILIES) {
  const group = el("optgroup", { label: f.title });
  for (const s of SITUATIONS.filter((x) => familyOf(x) === f.family && planFor(x.id))) group.append(el("option", { value: s.id }, s.label));
  situationSelect.append(group);
}
for (const c of HAZARD_CATEGORIES) hazardSelect.append(el("option", { value: c.id }, c.label));
for (const l of LANDLORD_TYPES) {
  const id = `landlord-${l.id}`;
  landlordOptions.append(el("div", { class: "radio" }, el("input", { type: "radio", name: "landlord", id, value: l.id }), el("label", { for: id }, l.label)));
}

const current = () => situationById(situationSelect.value);
const asks = (q: "hazard" | "landlord") => current()?.asks?.includes(q) ?? false;
const chosenLandlord = () => form.querySelector<HTMLInputElement>('input[name="landlord"]:checked')?.value ?? "";
const view = () => (form.querySelector<HTMLInputElement>('input[name="view"]:checked')?.value === "resident" ? "resident" : "staff");

function setNow() {
  // The page may read the clock; the planner never does.
  const now = new Date();
  dateInput.value = londonDate(now);
  timeInput.value = londonClock(now);
}

function showFields() {
  const s = current();
  hazardField.hidden = !asks("hazard");
  landlordField.hidden = !asks("landlord");
  whenLegend.textContent = s?.when ?? "When did it start?";
  drawEvents();
}

// ---------------------------------------------------------------- events

type EventRow = { key: number; event: string; date: string; time: string; visitDate: string; visitTime: string; clock: string; until: string; all: boolean };
let rows: EventRow[] = [];
let nextKey = 1;

const planUpdates = (situationId: string): Update[] =>
  (planFor(situationId)?.updates ?? []).map((id) => UPDATES.filter((u) => u.id === id).at(-1)!);

/** The events that matter to this situation's plan, in a sensible order. */
function eventsFor(situationId: string): string[] {
  const s = situationById(situationId);
  if (!s) return [];
  const startCode = ruleById(s.rule).starts.code;
  const found = new Set<string>();
  for (const u of planUpdates(situationId)) {
    if (u.trigger.event) found.add(u.trigger.event);
    for (const e of u.trigger.events ?? []) found.add(e);
    if (u.trigger.code === "clock_at_risk") found.add("clock_at_risk");
    for (const clock of [u.trigger.clock, u.send_by.type === "clock" ? u.send_by.clock : undefined]) {
      if (!clock || clock === s.rule || s.also?.includes(clock)) continue;
      const code = ruleById(clock).starts.code;
      if (code !== startCode && EVENT_LABELS[code]) found.add(code);
    }
  }
  return EVENT_ORDER.filter((e) => found.has(e));
}

/** The deadlines an event can be about: for "at risk" and "more time agreed". */
function clocksFor(situationId: string, event: string): string[] {
  const ids = new Set<string>();
  for (const u of planUpdates(situationId)) {
    const matches = event === "clock_at_risk" ? u.trigger.code === "clock_at_risk" : u.trigger.event === event;
    if (matches) for (const c of u.trigger.clocks ?? []) ids.add(c);
  }
  return [...ids];
}

const needsClock = (e: string) => e === "clock_at_risk" || e === "extension_agreed";

function field(id: string, label: string, control: HTMLElement) {
  return el("div", {}, el("label", { for: id }, label), control);
}

function eventRow(r: EventRow, n: number, situationId: string) {
  const p = `ev${r.key}`;
  const type = el("select", { id: `${p}-type`, "data-key": String(r.key), "data-part": "event" }, el("option", { value: "" }, "Choose what happened"));
  for (const e of eventsFor(situationId)) type.append(el("option", { value: e }, EVENT_LABELS[e]!));
  type.value = r.event;
  const input = (part: keyof EventRow, kind: string, value: string, label: string) =>
    field(`${p}-${part}`, label, el("input", { id: `${p}-${part}`, type: kind, value, "data-key": String(r.key), "data-part": part }));
  const parts: (Node | null)[] = [
    el("div", { class: "row" }, field(`${p}-type`, "What happened?", type)),
    el("div", { class: "row" }, input("date", "date", r.date, "Date"), input("time", "time", r.time, "Time")),
  ];
  if (BOOKINGS.includes(r.event)) {
    parts.push(el("p", { class: "hint" }, "When is the visit? Leave it out if you don’t know yet."),
      el("div", { class: "row" }, input("visitDate", "date", r.visitDate, "Visit date"), input("visitTime", "time", r.visitTime, "Visit time")));
  }
  if (needsClock(r.event)) {
    const clock = el("select", { id: `${p}-clock`, "data-key": String(r.key), "data-part": "clock" }, el("option", { value: "" }, "Choose the deadline"));
    for (const c of clocksFor(situationId, r.event)) clock.append(el("option", { value: c }, ruleById(c).label));
    clock.value = r.clock;
    parts.push(el("div", { class: "row" }, field(`${p}-clock`, "Which deadline?", clock)));
  }
  if (r.event === "extension_agreed") parts.push(el("div", { class: "row" }, input("until", "date", r.until, "The new date")));
  if (COMPLETIONS.includes(r.event)) {
    const box = el("input", { type: "checkbox", id: `${p}-all`, "data-key": String(r.key), "data-part": "all" });
    (box as HTMLInputElement).checked = r.all;
    parts.push(el("div", { class: "check" }, box, el("label", { for: `${p}-all` }, "All the work needed is now finished")));
  }
  parts.push(el("div", {}, el("button", { type: "button", class: "btn ghost small", "data-remove": String(r.key) }, `Remove event ${n}`)));
  return el("fieldset", { class: "event", id: `${p}` }, el("legend", {}, `Event ${n}`), ...parts.filter((x): x is Node => x !== null));
}

function drawEvents() {
  const s = current();
  eventsList.replaceChildren(...rows.map((r, i) => eventRow(r, i + 1, s?.id ?? "")));
  $("add-event").hidden = !s || eventsFor(s.id).length === 0;
}

eventsList.addEventListener("input", (e) => {
  const t = e.target as HTMLInputElement | HTMLSelectElement;
  const r = rows.find((x) => String(x.key) === t.dataset.key);
  if (!r || !t.dataset.part) return;
  const part = t.dataset.part as keyof EventRow;
  if (part === "all") r.all = (t as HTMLInputElement).checked;
  else (r as Record<string, unknown>)[part] = t.value;
  if (part === "event") {
    r.clock = "";
    drawEvents();
    document.getElementById(`ev${r.key}-type`)?.focus();
  }
});
eventsList.addEventListener("click", (e) => {
  const button = (e.target as HTMLElement).closest<HTMLButtonElement>("button[data-remove]");
  if (!button) return;
  const i = rows.findIndex((r) => String(r.key) === button.dataset.remove);
  rows.splice(i, 1);
  drawEvents();
  (eventsList.querySelector<HTMLSelectElement>(`#ev${rows[Math.min(i, rows.length - 1)]?.key}-type`) ?? $("add-event")).focus();
  if (!result.hidden) update(false);
});
$("add-event").addEventListener("click", () => {
  rows.push({ key: nextKey++, event: "", date: dateInput.value, time: "", visitDate: "", visitTime: "", clock: "", until: "", all: false });
  drawEvents();
  document.getElementById(`ev${rows.at(-1)!.key}-type`)?.focus();
});

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^\d{2}:\d{2}/;

/** The events as the planner takes them, or the first problem with them. */
function readEvents(): { events: PlanEvent[] } | { problem: string; focus: string } {
  const events: PlanEvent[] = [];
  for (const [i, r] of rows.entries()) {
    const n = i + 1;
    const p = `ev${r.key}`;
    if (!r.event) return { problem: `Choose what happened for event ${n}.`, focus: `${p}-type` };
    if (!DATE.test(r.date) || !TIME.test(r.time)) return { problem: `Enter the date and time of event ${n}.`, focus: `${p}-${DATE.test(r.date) ? "time" : "date"}` };
    if (needsClock(r.event) && !r.clock) return { problem: `Choose which deadline event ${n} is about.`, focus: `${p}-clock` };
    if (r.event === "extension_agreed" && !DATE.test(r.until)) return { problem: `Enter the new date for event ${n}.`, focus: `${p}-until` };
    const hasVisit = BOOKINGS.includes(r.event) && (r.visitDate || r.visitTime);
    if (hasVisit && (!DATE.test(r.visitDate) || !TIME.test(r.visitTime))) return { problem: `Enter both the date and time of the visit for event ${n}.`, focus: `${p}-visitDate` };
    events.push({
      event: r.event as PlanEvent["event"],
      at: londonInstant(r.date, r.time.slice(0, 5)),
      ...(needsClock(r.event) ? { clock: r.clock } : {}),
      ...(r.event === "extension_agreed" ? { until: r.until } : {}),
      ...(hasVisit ? { appointmentAt: londonInstant(r.visitDate, r.visitTime.slice(0, 5)) } : {}),
      ...(COMPLETIONS.includes(r.event) && r.all ? { allWorkDone: true } : {}),
    });
  }
  return { events };
}

// ---------------------------------------------------------------- errors

const ERRORS = ["situation", "hazard", "landlord", "when", "events"] as const;
type Field = (typeof ERRORS)[number];

function clearErrors() {
  for (const f of ERRORS) {
    const e = $(`${f}-error`);
    e.hidden = true;
    e.textContent = "";
  }
  for (const c of form.querySelectorAll("[aria-invalid]")) c.removeAttribute("aria-invalid");
}

function showError(field: Field, message: string, control?: HTMLElement | null) {
  const e = $(`${field}-error`);
  e.textContent = message;
  e.hidden = false;
  control?.setAttribute("aria-invalid", "true");
  if (field === "events") eventsBox.open = true;
}

/** The first missing answer, if any, so the page can say what to fill in. */
function missing(): { field: Field; message: string; control: HTMLElement | null } | null {
  if (!current()) return { field: "situation", message: "Choose what happened.", control: situationSelect };
  if (asks("hazard") && !hazardSelect.value) return { field: "hazard", message: "Choose the type of hazard.", control: hazardSelect };
  if (asks("landlord") && !chosenLandlord()) return { field: "landlord", message: "Choose the type of landlord.", control: form.querySelector<HTMLInputElement>('input[name="landlord"]') };
  if (!DATE.test(dateInput.value) || !TIME.test(timeInput.value)) return { field: "when", message: "Enter the date and time it started.", control: dateInput };
  const ev = readEvents();
  if ("problem" in ev) return { field: "events", message: ev.problem, control: document.getElementById(ev.focus) };
  return null;
}

// ---------------------------------------------------------------- the link

function shareLink(): string {
  const p = new URLSearchParams();
  if (view() === "resident") p.set("view", "resident");
  p.set("situation", situationSelect.value);
  p.set("reported", `${dateInput.value}T${timeInput.value.slice(0, 5)}`);
  if (asks("hazard") && hazardSelect.value) p.set("hazard", hazardSelect.value);
  if (asks("landlord") && chosenLandlord()) p.set("landlord", chosenLandlord());
  for (const r of rows) {
    const parts = [r.event, `${r.date}T${r.time.slice(0, 5)}`];
    if (BOOKINGS.includes(r.event) && r.visitDate && r.visitTime) parts.push(`visit=${r.visitDate}T${r.visitTime.slice(0, 5)}`);
    if (needsClock(r.event)) parts.push(`clock=${r.clock}`);
    if (r.event === "extension_agreed") parts.push(`until=${r.until}`);
    if (COMPLETIONS.includes(r.event) && r.all) parts.push("all=yes");
    p.append("event", parts.join(","));
  }
  return `${location.origin}${location.pathname}?${p.toString()}`;
}

const LOCAL = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})$/;

/** Fills the form from a link. Times are London time, such as 2027-01-11T10:15. */
function readLink(): boolean {
  const p = new URLSearchParams(location.search);
  if (p.get("view") === "resident") $<HTMLInputElement>("view-resident").checked = true;
  const id = p.get("situation");
  if (!id || !situationById(id) || !planFor(id)) return false;
  situationSelect.value = id;
  const hazard = p.get("hazard");
  if (hazard && HAZARD_CATEGORIES.some((c) => c.id === hazard)) hazardSelect.value = hazard;
  const landlord = p.get("landlord");
  const radio = landlord ? form.querySelector<HTMLInputElement>(`input[name="landlord"][value="${CSS.escape(landlord)}"]`) : null;
  if (radio) radio.checked = true;
  const local = (p.get("reported") ?? "").match(LOCAL);
  if (local) {
    dateInput.value = local[1]!;
    timeInput.value = local[2]!;
  }
  rows = [];
  for (const value of p.getAll("event")) {
    const [event = "", at = "", ...extra] = value.split(",");
    const when = at.match(LOCAL);
    if (!EVENT_LABELS[event] || !when) continue;
    const opt = Object.fromEntries(extra.map((x) => x.split("=") as [string, string]));
    const visit = (opt.visit ?? "").match(LOCAL);
    rows.push({
      key: nextKey++, event, date: when[1]!, time: when[2]!,
      visitDate: visit?.[1] ?? "", visitTime: visit?.[2] ?? "", clock: opt.clock ?? "", until: opt.until ?? "", all: opt.all === "yes",
    });
  }
  if (rows.length) eventsBox.open = true;
  return true;
}

// ---------------------------------------------------------------- the timeline

let opened = new URLSearchParams(location.search).get("open");

const clocksLink = (situationId: string, start: Date, extra: Record<string, string> = {}) => {
  const p = new URLSearchParams({ situation: situationId, reported: `${londonDate(start)}T${londonClock(start)}`, ...extra });
  return `${__CLOCKS_URL__}/?${p.toString()}`;
};

/** A Housing clocks calculation for a rule that starts at `start`, if one of its situations gives that rule. */
function clocksLinkForRule(ruleId: string, start: Date): string | null {
  const s = SITUATIONS.find((x) => x.rule === ruleId);
  if (!s) return null;
  const extra: Record<string, string> = {};
  if (s.asks?.includes("hazard") && asks("hazard") && hazardSelect.value) extra.hazard = hazardSelect.value;
  if (s.asks?.includes("hazard") && !extra.hazard) return null;
  if (s.asks?.includes("landlord") && chosenLandlord()) extra.landlord = chosenLandlord();
  return clocksLink(s.id, start, extra);
}

function tags(basis: Basis, extra: string[] = []) {
  return el("p", { class: "tags" }, el("span", { class: `tag ${basis}` }, BASIS[basis]), ...extra.map((t) => el("span", { class: "tag plain" }, t)));
}

function sourcesList(u: { sources: { title: string; url: string; section: string | null }[]; open_housing_suggestion: boolean }) {
  if (!u.sources.length) {
    return el("p", {}, u.open_housing_suggestion ? "Open Housing’s suggestion: no published source says this, so it’s open to challenge." : "No published source.");
  }
  return el("ul", { class: "sources" }, ...u.sources.map((s) => el("li", {}, el("a", { href: s.url }, s.title), s.section ? `, ${s.section}` : "")));
}

function mustList(u: AnsweredUpdate | WaitingUpdate) {
  return el("ul", { class: "must" }, ...u.must_include.map((m) => el("li", {}, el("span", { class: "basis" }, `${BASIS[m.basis]}: `), m.text)));
}

function details(u: AnsweredUpdate | WaitingUpdate) {
  const resident = view() === "resident";
  const forms = new Set(u.channels.allowed.map((c) => DELIVERY_RULES.forms[c]));
  const body: (Node | null)[] = [];
  if (resident) {
    body.push(el("p", {}, u.templates[0]!.resident_explainer.text));
  } else {
    for (const [i, t] of u.templates.entries()) {
      const tid = t.id.replace(/\./g, "-");
      if (u.templates.length > 1) body.push(el("h4", {}, `Option ${i + 1} of ${u.templates.length}`));
      if (t.note) body.push(el("p", { class: "note" }, t.note));
      if (forms.has("short")) {
        const length = render(t.id, examples, "short").text.length;
        body.push(
          el("h5", {}, "Text message or phone call"),
          el("pre", { class: "wording", id: `w-${tid}-short` }, t.short.text),
          el("p", { class: "count" }, `About ${length} characters with typical details filled in.`),
          el("div", { class: "copy-row" }, el("button", { type: "button", class: "btn ghost small", "data-copy": `w-${tid}-short` }, "Copy the text message")),
        );
      }
      if (forms.has("full")) {
        body.push(
          el("h5", {}, "Letter, email or portal message"),
          el("pre", { class: "wording", id: `w-${tid}-full` }, el("span", { class: "subject" }, t.full.subject), t.full.text),
          el("div", { class: "copy-row" }, el("button", { type: "button", class: "btn ghost small", "data-copy": `w-${tid}-full` }, "Copy the letter or email")),
        );
      }
      if (t.credit) body.push(el("p", { class: "hint" }, t.credit));
      if (t.needs_review.includes("health")) body.push(el("p", { class: "hint" }, "The advice on keeping safe needs checking by someone qualified in health."));
    }
  }
  body.push(
    el("h4", {}, resident ? "What it should tell you" : "What it must say"),
    mustList(u),
    el("h4", {}, "Where this comes from"),
    sourcesList(u),
    el("p", { class: "review unchecked" }, u.reviewed ? "Reviewed." : "Not yet reviewed by a lawyer or a residents’ panel."),
  );
  const d = el("details", { id: `d-${u.id.replace(/\./g, "-")}` },
    el("summary", {}, resident ? "What it should tell you, and why" : "See the wording and what it must say"),
    ...body.filter((x): x is Node => x !== null));
  if (opened === u.id) d.setAttribute("open", "");
  return d;
}

function channelLine(u: AnsweredUpdate | WaitingUpdate) {
  const parts = [`By ${list(u.channels.allowed.map((c) => CHANNEL[c]))}.`];
  if (u.channels.must_be_in_writing) parts.push("It must be in writing.");
  if (u.urgent) parts.push("Urgent: send it straight away, even at night.");
  return el("p", { class: "channels" }, parts.join(" "));
}

function timingLine(u: AnsweredUpdate | WaitingUpdate, startedAt: Date | null) {
  if (u.send_by_set_by === "open_housing") return el("p", { class: "timing" }, "Timing: Open Housing’s suggestion.");
  if (u.send_by_set_by === "guidance") return el("p", { class: "timing" }, "Timing: from published guidance.");
  const clock = "trigger" in u && "at" in u.trigger && u.trigger.code === "clock_started" ? u.trigger.clock : null;
  const link = clock && startedAt ? clocksLinkForRule(clock, startedAt) : null;
  return el("p", { class: "timing" }, "Timing: the deadline, worked out by Housing clocks.", link ? " " : "", link ? el("a", { href: link }, "See how it’s worked out") : "");
}

type Item = { at: number | null; node: HTMLElement };

function updateItem(u: AnsweredUpdate): Item {
  const resident = view() === "resident";
  const due = u.send_by ? new Date(u.send_by) : null;
  const when = due
    ? el("p", { class: "at" }, "By ", el("span", { class: "day" }, longDateTime(due)))
    : el("p", { class: "at pending" }, u.trigger.text);
  const node = el("li", { class: "item", "data-kind": "update", "data-update": u.id, "data-send-by": u.send_by ?? "", "data-trigger-at": u.trigger.at },
    when,
    el("div", { class: "what" },
      el("h3", {}, resident ? u.resident_label : u.label),
      tags(u.basis, u.open_housing_suggestion ? ["Open Housing’s suggestion"] : []),
      resident ? null : channelLine(u),
      resident ? null : timingLine(u, new Date(u.trigger.at)),
      details(u),
    ));
  return { at: due?.getTime() ?? null, node };
}

function waitingItem(u: WaitingUpdate): HTMLElement {
  const resident = view() === "resident";
  return el("li", { class: "item", "data-kind": "waiting", "data-update": u.id, "data-send-by": "" },
    el("p", { class: "at pending" }, `${u.trigger.text}. `, el("span", {}, `${sendByWords(UPDATES.find((x) => x.id === u.id && x.version === u.version)!)}.`)),
    el("div", { class: "what" },
      el("h3", {}, resident ? u.resident_label : u.label),
      tags(u.basis, u.open_housing_suggestion ? ["Open Housing’s suggestion"] : []),
      resident ? null : channelLine(u),
      resident ? null : timingLine(u, null),
      details(u),
    ));
}

function deadlineItem(d: Deadline, basis: Basis, start: Date, events: PlanEvent[]): Item {
  const resident = view() === "resident";
  const extension = events.filter((e) => e.event === "extension_agreed" && e.clock === d.rule.id && e.until).pop();
  const due = extension ? endOfLondonDay(extension.until!) : new Date(d.due.at);
  const link = clocksLinkForRule(d.rule.id, start);
  const node = el("li", { class: "item deadline-item", "data-kind": "deadline", "data-rule": d.rule.id, "data-send-by": due.toISOString() },
    el("p", { class: "at" }, "By ", el("span", { class: "day" }, longDateTime(due))),
    el("div", { class: "what" },
      el("h3", {}, `${resident ? "Your landlord’s deadline" : "Deadline"}: ${ruleById(d.rule.id).shortLabel.toLowerCase()}`),
      tags(basis, ["Housing clocks"]),
      el("p", { class: "timing" }, `${d.timeLimit}. ${d.starts}.`, extension ? " More time was agreed, so this is the new date." : ""),
      link ? el("p", {}, el("a", { href: link }, "See how it’s worked out on Housing clocks")) : null,
    ));
  return { at: due.getTime(), node };
}

/** Awaab's Law deadlines are the law; the Complaint Handling Code and STAIRs are guidance (docs/decisions.md). */
const deadlineBasis = (ruleId: string): Basis => (ruleById(ruleId).family === "awaab" ? "law" : "guidance");

function shareBlock(link: string) {
  return [
    el("h3", {}, "Copy or share"),
    el("div", { class: "field" },
      el("label", { for: "share-link" }, "Link to this timeline"),
      el("input", { id: "share-link", type: "text", readonly: "", value: link, class: "share" }),
    ),
    el("div", { class: "ctas" }, el("button", { type: "button", class: "btn ghost small", "data-copy": "share-link" }, "Copy the link")),
  ];
}

function draw(a: AnswerJson, clocks: AnswerResult, events: PlanEvent[], link: string) {
  const resident = view() === "resident";
  const start = new Date(a.started_at);
  const reviewed = a.updates.length > 0 && a.updates.every((u) => u.reviewed);
  const parts: (Node | null)[] = [
    el("h2", { id: "result-h", tabindex: "-1", "data-covered": String(a.covered) }, resident ? "What you should hear, and when" : "What to tell them, and when"),
    el("p", { class: "advice" }, el("strong", {}, "This isn’t legal advice. "),
      reviewed ? "" : "The plans and wording haven’t yet been reviewed by a lawyer or a residents’ panel."),
  ];
  if (!a.covered) {
    parts.push(el("p", { class: "explain" }, clocks.status === "not_covered" ? clocks.explanation : "The law behind these updates doesn’t apply here."));
  } else {
    parts.push(el("p", { class: "timeline-intro" }, `${a.situation.label}: ${longDateTime(start)}.`));
    const dated: Item[] = [];
    const undated: HTMLElement[] = [];
    for (const u of a.updates) {
      const item = updateItem(u);
      if (item.at === null) undated.push(item.node);
      else dated.push(item);
    }
    if (clocks.status === "due") {
      for (const d of [clocks.deadline, ...clocks.alsoDue]) dated.push(deadlineItem(d, deadlineBasis(d.rule.id), start, events));
    }
    dated.sort((x, y) => x.at! - y.at!);
    parts.push(el("ol", { class: "timeline", id: "timeline" }, ...dated.map((i) => i.node), ...undated, ...a.waiting.map(waitingItem)));
    if (a.not_needed.length) {
      parts.push(el("h3", {}, "Not needed"), el("ul", {}, ...a.not_needed.map((u) => el("li", { "data-not-needed": u.id }, el("b", {}, resident ? u.resident_label : u.label), `. ${u.not_needed.text}`))));
    }
  }
  if (resident) parts.push(($<HTMLTemplateElement>("havent-heard")).content.cloneNode(true));
  parts.push(...shareBlock(link), el("p", { class: "copied", id: "copied", role: "status" }));
  result.replaceChildren(...parts.filter((p): p is Node => p !== null));
  result.hidden = false;
}

function summary(a: AnswerJson): string {
  if (!a.covered) return "No updates: the law behind them doesn’t apply here.";
  const next = a.updates.find((u) => u.send_by);
  const head = `${a.updates.length} ${a.updates.length === 1 ? "update" : "updates"} due, and ${a.waiting.length} for when things happen.`;
  return next ? `${head} First: ${view() === "resident" ? next.resident_label : next.label}, by ${longDateTime(new Date(next.send_by!))}.` : head;
}

/** Works out and shows the timeline. `focus` moves focus to it, after the button is pressed. */
function update(focus: boolean) {
  clearErrors();
  const gap = missing();
  if (gap) {
    if (focus) {
      showError(gap.field, gap.message, gap.control);
      gap.control?.focus();
    }
    result.hidden = true;
    announce.textContent = "";
    return;
  }
  const s = current()!;
  const startedAt = londonInstant(dateInput.value, timeInput.value.slice(0, 5));
  const { events } = readEvents() as { events: PlanEvent[] };
  const hazard = asks("hazard") && hazardSelect.value ? hazardSelect.value : undefined;
  const landlord = asks("landlord") ? (chosenLandlord() as "private_registered_providers" | "local_authorities") : undefined;
  let a: AnswerJson;
  let clocks: AnswerResult;
  try {
    a = answer(s.id, startedAt, { events, hazard: hazard as never, landlord });
    clocks = clocksAnswer(s.id, startedAt, { now: new Date(), hazard, landlord });
  } catch (e) {
    if (e instanceof PlanInputError) {
      showError(e.code === "bad_event" ? "events" : e.code === "hazard_needed" ? "hazard" : e.code === "landlord_needed" ? "landlord" : "situation", e.message);
    } else if (e instanceof AnswerInputError) {
      showError(e.code.startsWith("landlord") ? "landlord" : e.code.includes("hazard") ? "hazard" : e.code === "invalid_time" ? "when" : "situation", e.message);
    } else throw e;
    result.hidden = true;
    return;
  }
  const link = shareLink();
  history.replaceState(null, "", link);
  draw(a, clocks, events, link);
  announce.textContent = summary(a);
  if (focus) $("result-h").focus();
  else if (opened) document.getElementById(`d-${opened.replace(/\./g, "-")}`)?.scrollIntoView();
  opened = null;
}

// ---------------------------------------------------------------- copying

async function copy(text: string, done: string) {
  const status = document.getElementById("copied");
  try {
    await navigator.clipboard.writeText(text);
    if (status) status.textContent = done;
  } catch {
    if (status) status.textContent = "Your browser didn’t let the page copy. Select the text and copy it yourself.";
  }
}

result.addEventListener("click", (e) => {
  const button = (e.target as HTMLElement).closest<HTMLButtonElement>("button[data-copy]");
  if (!button) return;
  const target = document.getElementById(button.dataset.copy!);
  if (!target) return;
  if (target instanceof HTMLInputElement) {
    void copy(target.value, "Link copied.");
    return;
  }
  const subject = target.querySelector(".subject")?.textContent;
  const body = [...target.childNodes].filter((n) => !(n instanceof HTMLElement && n.classList.contains("subject"))).map((n) => n.textContent).join("");
  void copy(subject ? `${subject}\n\n${body}` : body, subject ? "Letter or email copied." : "Text message copied.");
});

// ---------------------------------------------------------------- start

form.addEventListener("submit", (e) => {
  e.preventDefault();
  update(true);
});
form.addEventListener("change", (e) => {
  if (e.target === situationSelect) {
    rows = [];
    showFields();
  }
  if (!result.hidden || missing() === null) update(false);
});
$("now").addEventListener("click", () => {
  setNow();
  if (!result.hidden || missing() === null) update(false);
});

setNow();
const linked = readLink();
showFields();
if (linked) update(false);
