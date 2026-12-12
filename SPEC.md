# Build spec: Housing updates

12 December 2026 · Richard Sage · for Claude Code

**Housing updates** is an Open Housing project. It sets out what a social landlord in England should tell a resident, when, and in what words, while a repair, hazard, complaint or information request is under way. It is the companion to [Housing clocks](https://clocks.openhousing.org.uk/): clocks says when something is due; updates says what the resident should hear on the way there.

It has four parts:

1. **Update plans:** for each situation, the updates a resident should get, what starts each one, when it must be sent by, what it must contain, and why (the law, regulator guidance or good practice), as data files with sources and test cases.
2. **Templates:** plain-English wording for each update, in a short form (text message) and a full form (letter or email), with placeholders, checked for reading level.
3. **A planner:** a small TypeScript library that turns a situation and a start time into a timeline of updates with send-by times, using Housing clocks for the deadlines, and fills in templates. It never sends anything.
4. **A public page,** "What to tell residents, and when", at `updates.openhousing.org.uk`: pick a situation and see the timeline, the wording and the law behind it, as a member of staff or as a resident.

It lives at `github.com/openhousing-uk/housing-updates`.

## Why this project

Every landlord writes its own acknowledgement letters, holding messages, written summaries and "we're running late" letters, and every housing management system supplier ships its own defaults. The legal duties behind them are the same for everyone. Awaab's Law requires a written summary of an investigation within 3 working days, and landlords must keep the tenant updated throughout and tell them how to keep safe. The Complaint Handling Code requires landlords to tell residents the expected timescale when they extend, to explain how to escalate at the end of stage 1, and to signpost the Ombudsman at the end of stage 2.

Government research on the first phase of Awaab's Law found that tenant satisfaction was driven more by clear communication and visible progress than by meeting the timescales exactly. Housing associations can't use GOV.UK Notify, and earlier attempts at shared housing tools found that reusable, standalone parts are what get adopted. So this project publishes the part that is the same for everyone: which updates, when, and what they must say, in open, tested, sourced form that any landlord, system or contractor can use.

Three families are in scope for the first release, matching Housing clocks:
- **Awaab's Law:** emergency hazards and significant hazards, including damp and mould
- **The Complaint Handling Code:** stage 1 and stage 2
- **STAIRs:** information requests and review requests

## How to use this spec

- Work one milestone at a time. Finish each one, with every check passing, then stop and summarise what you built, how to run it and what's left.
- Where this spec is silent, choose the simplest option that keeps the principles below, and record it in `docs/decisions.md`.
- Where this spec lists a **decision for Richard**, stop and ask. Don't guess.
- Never state that the law requires something unless a source says so. If you're not sure whether something is a legal duty, guidance or good practice, mark it as the weaker one and list it under "Questions for Richard" in `docs/decisions.md`.
- Never change a deadline here. Deadlines come from Housing clocks. If a deadline looks wrong, raise it there.
- There is no personal data anywhere in this project, and there never should be. Examples and test cases use made-up residents, addresses and reference numbers.

## Principles

1. **Plans and wording are data, not code.** Every update, trigger, timing and template lives in a data file with its source. Code never hard-codes wording or a timing.
2. **Be honest about the basis.** Every update says whether it is required by **law**, expected by **regulator or government guidance**, or recommended as **good practice**, with a source for the first two. The page shows the difference clearly. Good practice is never presented as a legal duty.
3. **Deadlines come from Housing clocks.** Where an update is tied to a legal deadline, the send-by time is calculated by `@openhousing/clocks` from the rule in force, so the two projects can never disagree.
4. **Written for residents first.** Templates are plain English, short, specific and kind. They say what happens next, when, and who to contact. They avoid jargon, blame and legal threats. Each template passes a reading-level check (see 1.4).
5. **Residents choose how they hear from you.** Plans say which channels can carry each update and which can't (for example, a written summary must be in writing). Delivery rules respect the resident's preferred channel, accessible formats and quiet hours.
6. **The planner is pure.** No network, no storage, no sending, no clock reads inside calculations. The current time, preferences and the bank holiday list are passed in.
7. **Reusable from day one.** Landlords and suppliers should be able to use the plans and templates without the planner, and the planner without the page.
8. **Accessible.** The page meets WCAG 2.2 AA, like every Open Housing site.

## User journeys

These show how the project is meant to be used in practice. They are also the acceptance tests for the page: each one must be possible, end to end, when milestone 3 is done. The people are made up.

### 1. Rewriting the damp and mould letters (a repairs manager)

Priya manages repairs at a 4,000-home housing association. After an Ombudsman finding about poor communication on a damp case, she's asked to review every message residents get about damp and mould.

1. She opens `updates.openhousing.org.uk`, picks **"A tenant reported damp and mould"** and enters Monday 11 January, 10:15am.
2. The page shows a timeline:
   - **Today, by 5pm:** acknowledgement, saying Awaab's Law applies, what happens next, and how to keep safe in the meantime. *Good practice, supported by the government's Awaab's Law guidance.*
   - **When the inspection is booked:** the date, time window and what the inspector will do. *Good practice.*
   - **By Monday 25 January, 11:59pm:** the investigation must be finished (from Housing clocks).
   - **Within 3 working days of the investigation finishing:** the written summary: what was found, whether there's a significant hazard, what work will be done and when. *Required by law.* It must be in writing.
   - **When safety work is booked, and when it's done.** *Guidance: keep the tenant updated throughout.*
   - **If a deadline is at risk:** a "we're running late" update explaining why and what happens now. *Good practice.*
3. She opens the written summary template and compares it with her current letter. Hers doesn't say when the work will start, or how to keep safe until then.
4. She copies the full-form template into her housing management system's letter templates, fills in her organisation's contact details, and shares the page link with her team as the standard to work to.

### 2. Checking what you should hear (a resident and their advocate)

Mr Okafor has reported mould in his son's bedroom. He's heard nothing for a week. His tenancy support worker, Jade, helps him check what he should expect.

1. Jade opens the page, picks the same situation and switches to **"I'm a resident"**.
2. The wording changes: "Your landlord should…" instead of "Send…". The timeline shows the date by which his landlord must have investigated, and that he should get a written summary within 3 working days after that.
3. A box explains what to do if he hasn't heard: contact the landlord, then make a complaint, then the Housing Ombudsman, with links.
4. Jade copies a share link that recreates the timeline, and sends it to Mr Okafor by text.

### 3. Building the updates into a system (a supplier's developer)

Tom works for a supplier of housing management software. Their customers keep asking for Awaab's Law communications that are "compliant out of the box".

1. Tom reads "Use the plans in your own system" and downloads `/v1/plans.json`, `/v1/templates.json` and `/v1/golden-tests.json`.
2. He maps each plan trigger, such as `investigation_concluded` or `works_booked`, to an event in his product's workflow.
3. He runs the golden tests against his implementation: for each case, a situation, a start time and a set of events give an expected list of updates with send-by times. Two fail: his product counted the written summary from the day the inspection was booked rather than the day the investigation concluded.
4. He ships the templates as editable defaults, credited to Housing updates under CC BY 4.0, and tells customers which plan version they follow.

### 4. Running late on a complaint (a complaints officer)

Sam handles complaints at a council landlord. A stage 1 complaint about a missed repair needs a contractor's report that won't arrive in time.

1. Sam picks **"We received a stage 1 complaint"**, enters the date, and opens **"If you need more time"**.
2. The page shows the extension update: it must tell the resident the expected new timescale and why, and include the Housing Ombudsman's contact details. It links to the Code.
3. The short form fits in a text message; the full form is for the email. Sam copies both into the case.

### 5. Setting up automatic messages (a small association using Power Automate)

Aisha is the only digital person at a 900-home association. She wants text messages to go out automatically when a repair is booked, without waking anyone at 6am.

1. She downloads `/v1/templates.csv` and `/v1/delivery-rules.json`.
2. She builds her flow from the plan's triggers, uses the short-form templates, and follows the delivery rules: no texts between 8pm and 8am, never text-only for an update that must be in writing, and use the resident's preferred channel first.
3. She checks a few dates against the page before going live.

## How the page might look

A rough sketch for the staff view, for orientation only. Follow the Open Housing look (see milestone 3).

```
What to tell residents, and when                     [ I'm staff | I'm a resident ]

What happened?   [ A tenant reported damp and mould            v ]
When?            [ 11/01/2027 ]  [ 10:15 ]   (Use the time now)
                                                           [ Show the updates ]

-----------------------------------------------------------------------------
Mon 11 Jan, by 5pm      Acknowledge and explain how to keep safe     GOOD PRACTICE
                        Text + letter or email · [See the wording]
When booked             Tell them when the inspection is             GOOD PRACTICE
Mon 25 Jan, 11:59pm     Investigation due (Housing clocks)           LAW
3 working days after    Written summary of what you found            LAW · in writing
the investigation ends  [See the wording]  [What it must include]
If you're running late  Explain why, and what happens now            GOOD PRACTICE
-----------------------------------------------------------------------------
This isn't legal advice. The wording hasn't yet been reviewed by a lawyer or a residents' panel.
```

## Repository layout

```
housing-updates/
├── plans/                     update plans (YAML), one file per family
│   ├── awaab.yaml
│   ├── complaint-handling-code.yaml
│   └── stairs.yaml
├── templates/                 wording (YAML or Markdown with front matter), one folder per family
├── content/                   shared wording: how to keep safe, how to complain, contact the Ombudsman
├── delivery-rules.yaml        channels, quiet hours, accessible formats
├── tests/golden/              golden test cases (YAML), one file per family
├── schema/                    JSON Schemas for every data file
├── packages/
│   └── updates/               the planner and template renderer
├── site/                      the page: static, no server
├── scripts/                   build, checks, reading level
├── docs/                      decisions.md, how-to-add-an-update.md, writing-guide.md
├── README.md  CHANGELOG.md  CONTRIBUTING.md  GOVERNANCE.md
└── LICENSE  LICENSE-DATA
```

Copy the tooling and conventions from `housing-clocks`: pnpm workspaces, TypeScript, Vitest, ESLint, Playwright, the CI workflows, the site build and the accessibility checks. The package is `@openhousing/updates`. It depends on `@openhousing/legal-rules` and `@openhousing/clocks` (see Decisions, 2) and nothing else at runtime.

## Milestone 1: Plans and templates as data

**1.1 Plan format.** A plan belongs to a situation (use the same stable ids as Housing clocks, such as `damp-and-mould` and `stage-1-complaint`) and lists updates. Each update has:

- `id` and `version`, for example `awaab.significant.written_summary` and `1`
- `label`, written plainly, for staff, and `resident_label`, for residents ("Your landlord should…")
- `basis`: `law`, `guidance` or `good_practice`
- `sources`: required for `law` and `guidance`; each with a `title`, a `url`, a `section` where there is one, and the matching `ohom_register_id` from the operating model's regulation register
- `trigger`: what makes the update due, as a code and in words. Use a fixed list, for example:
  - `clock_started` (the situation began)
  - `clock_warning` (a Housing clocks warning point, such as 80% of the time used)
  - `clock_at_risk` (staff expect to miss the deadline)
  - `clock_met` and `clock_breached`
  - `event`, with a named event: `inspection_booked`, `investigation_concluded`, `works_booked`, `works_completed`, `extension_agreed`, `response_sent`, `access_failed`
- `send_by`: when it must go, as one of:
  - a Housing clocks rule id (for example, the written summary uses `awaab.significant.summary`), so the time comes from clocks
  - a fixed offset from the trigger, with a unit (`hours`, `working_days`, `calendar_days`), for good-practice timings
  - `same_working_day` or `next_working_day`
- `must_include`: the content the update must contain, as a list of plain statements, each with its basis and source where it comes from the law or guidance. For example, for a Complaint Handling Code extension: the expected new timescale; the reason; the Housing Ombudsman's contact details
- `channels`: `allowed` (any of `text`, `email`, `letter`, `phone`, `portal`, `in_person`) and `must_be_in_writing` (true or false)
- `templates`: the template ids for this update
- `ohom_activities`: the operating model activity codes the update belongs to
- `effective_from`, `effective_to`, `supersedes`, `change_note`
- `review`: `{ legal: { by, on }, residents: { by, on } }`, each empty until done

Write a JSON Schema for plans and validate every file in CI.

**1.2 Content.** Write plans for every situation that Housing clocks covers, starting with these:
- **Damp and mould, and other significant hazards:** acknowledgement with how to keep safe; inspection booked; written summary; safety work booked; safety work done; supplementary work booked; running late; access failed.
- **Emergency hazards:** immediate acknowledgement with how to keep safe; made safe; what happens next; offer of alternative accommodation where the work can't be done in time (check the regulations and guidance for exactly what's required).
- **Stage 1 and stage 2 complaints:** acknowledgement; extension; response, including how to escalate (stage 1) or how to go to the Ombudsman (stage 2).
- **STAIRs:** acknowledgement; more time needed; response; review outcome.

Check every `law` and `guidance` claim against its source. Where the source is government guidance rather than the regulations, say `guidance`. The government's Awaab's Law phase 2 guidance includes a draft written summary template; use it as the starting point for that template, credited under the Open Government Licence, and record that in `docs/decisions.md`.

**1.3 Templates.** For each update, write:
- `short`: for a text message, at most 300 characters including placeholders at typical length, with no links that look like phishing (use the landlord's own named web address placeholder)
- `full`: for a letter or email, with a subject line, in short paragraphs
- `resident_explainer`: one or two sentences for the resident view of the page

Use placeholders in double braces, from a fixed, documented list: `{{landlord_name}}`, `{{reference}}`, `{{due_date}}`, `{{appointment_window}}`, `{{contact_phone}}`, `{{contact_url}}` and so on. A template may only use placeholders on the list. Shared wording, such as how to keep safe from damp and mould, how to complain and how to contact the Ombudsman, lives once in `content/` and is included by reference.

Write `docs/writing-guide.md` first, and follow it: say what's happening, what happens next, when, and who to contact; use "we" and "you"; no jargon or legal threats; one idea per sentence; dates written out in full ("Monday 25 January").

How-to-keep-safe wording must come from published health or government guidance, such as UKHSA's guidance on damp and mould, with the source recorded. It's a health matter, so mark it clearly as needing review.

**1.4 Checks.**
- Every template uses only listed placeholders, and every update has a template for each allowed channel.
- Reading level: run a readability check (Flesch reading ease, or similar, using a small dependency or your own implementation) on every template with typical placeholder values, and fail CI below an agreed threshold. Record the threshold in `docs/decisions.md`; aim for wording most adults can read easily.
- Every `must_include` item for an update is present in its `full` template. Mark the matching sentence in the template with a comment, so CI can check it's there.
- Every Housing clocks rule id used in a plan exists in the version of clocks this project depends on.

**1.5 Golden tests.** For each plan, write cases as data:

```yaml
- name: Damp reported on a Friday afternoon before a bank holiday, investigation finishes the next Thursday
  situation: damp-and-mould
  started: 2027-05-28T15:40:00+01:00
  events:
    - { event: inspection_booked, at: 2027-06-01T09:10:00+01:00 }
    - { event: investigation_concluded, at: 2027-06-03T14:00:00+01:00 }
  expect:
    - { update: awaab.significant.acknowledge, send_by: "..." }
    - { update: awaab.significant.inspection_booked, send_by: "..." }
    - { update: awaab.significant.written_summary, send_by: "..." }
  why: 31 May is a bank holiday. The written summary is due within 3 working days of the investigation concluding, so ...
```

Work out every `send_by` by hand and explain it in `why`. Cover bank holidays, weekends, the clocks changing, late-evening triggers, quiet hours, extensions and an access failure. The planner runs every case in CI.

**Done when**
- Every situation in Housing clocks has a plan, every update has its templates, and every file passes its schema.
- Every `law` and `guidance` item has a source, and `docs/decisions.md` lists every doubt.
- The checks in 1.4 and the golden tests pass in CI.

## Milestone 2: The planner

**2.1 `plan(situation, startedAt, options)`.** Returns the timeline: each update with its label, basis, sources, send-by time (or "when this happens" for event triggers), channels and templates. `options` can include known events with their times, landlord type, and the hazard category. Send-by times tied to a clocks rule come from `@openhousing/clocks`.

**2.2 `render(templateId, values, form)`.** Fills in a template. Returns the text and a list of any missing placeholders. It never invents a value.

**2.3 Delivery rules.** `delivery-rules.yaml` and `deliver(update, preferences, at)`, which returns when and how the update should go:
- **Quiet hours:** a default of no texts or calls between 8pm and 8am, configurable. If quiet hours would push a legally timed update past its deadline, send it before the quiet period starts, and say so.
- **Preferred channel first,** then fallbacks in order.
- **In writing when required:** never meet a `must_be_in_writing` update by text or phone alone.
- **Accessible formats:** where the resident needs large print, easy read, a translation, braille or British Sign Language, return that requirement with the update. Don't generate the formats themselves (see Roadmap).

**2.4 `answer(situation, startedAt, options)`.** Like Housing clocks, one function returns everything the page shows, as plain JSON, so a future hosted API would return exactly what the page shows.

**Done when** the golden tests pass through `plan()` and `deliver()`, `render()` has unit tests for every template, and the planner has no runtime dependencies beyond the two Housing clocks packages.

## Milestone 3: The page, and the plans as open files

**3.1 The page.** One static page, "What to tell residents, and when", that makes all five user journeys possible:
1. Pick a situation (the same list and wording as Housing clocks) and a start time, defaulting to now.
2. Optionally add events, such as "the investigation finished on…", so later send-by times become actual dates.
3. See the timeline, with each update's basis shown as a label (Law, Guidance, Good practice) that isn't colour alone.
4. Open any update to see the short and full wording, what it must include, and the source.
5. Copy the wording, or copy a link that recreates the timeline.
6. Switch between **"I'm staff"** and **"I'm a resident"**. The resident view uses `resident_label` and `resident_explainer`, and adds "If you haven't heard", with the route to complain and to the Ombudsman.
7. Link each legal deadline to the matching calculation on `clocks.openhousing.org.uk`.

Show "This isn't legal advice" and the review status near the timeline. Nothing entered leaves the browser.

**3.2 Open files.** Publish `/v1/` like Housing clocks:

| Address | Contents |
| --- | --- |
| `/v1/plans.json` | Every plan and update |
| `/v1/templates.json` | Every template, with shared content resolved |
| `/v1/templates.csv` | One row per template and form, for spreadsheets and low-code tools |
| `/v1/delivery-rules.json` | The delivery rules |
| `/v1/golden-tests.json` | Every golden test case |
| `/v1/index.json` | Version, build time, files and schemas, and the Housing clocks version used |

Same promise as Housing clocks: `v1` never breaks. Write `site/api.html`, "Use the plans in your own system", covering journeys 3 and 5.

**3.3 Build and checks.** Use the Open Housing look and the Housing clocks site structure. Copy its accessibility checks (axe-core, light and dark, 320 and 390px, keyboard). Add a Playwright test for each user journey above. Publish with GitHub Pages on every merge to `main`; Richard will set up `updates.openhousing.org.uk`.

**Done when** every user journey passes as a Playwright test, the accessibility checks pass, and every `/v1/` file is published and valid.

## Milestone 4: First release

- README for three readers, in order: someone who wants to know what to tell a resident (the page); someone building it into a system (the files and golden tests); someone using the code (the package).
- `docs/how-to-add-an-update.md`: how a change in the law, guidance or good practice becomes a reviewed update.
- `CONTRIBUTING.md` and `GOVERNANCE.md`, adapted from Housing clocks. A change to a `law` or `guidance` update needs a steward's approval and a note of who checked the source. A change to wording needs a steward's approval and, before 1.0, a note of who read it from a resident's point of view.
- Ask for reviewers in the README: a housing lawyer for the `law` items, and a residents' panel for the wording.
- Tag `0.1.0`, with a changelog entry and the files attached to the release.

## Decisions for Richard

Ask before acting on any of these.

1. **Name and address.** "Housing updates" at `updates.openhousing.org.uk` is the working name. Keep it in one place.
2. **How to depend on Housing clocks.** Options: publish `@openhousing/legal-rules` and `@openhousing/clocks` to npm first (decision 6 in the clocks spec); or depend on a tagged Git version. The suggestion is to publish to npm, because suppliers will want that anyway.
3. **Good-practice timings.** Whose good practice? The suggestion: keep them few, base them on the Housing Ombudsman's and the government's published expectations wherever possible, and mark everything else plainly as Open Housing's suggestion, open to challenge.
4. **Reviewers.** A housing lawyer for the `law` items, and a residents' panel (perhaps a tenant panel at a willing association) for the wording. Who, and how is their review recorded?
5. **Licences.** As Housing clocks: Apache 2.0 for code, CC BY 4.0 for plans, templates and tests. Content adapted from GOV.UK under the Open Government Licence is credited as such.
6. **Welsh and other languages.** Out of scope for 0.1.0 (England only), but should the format allow translations from the start? The suggestion is yes: `templates` keyed by language, with `en` only for now.
7. **Lee Reevell's Agentic-Housing research.** If the licence question is settled, its decisions kept by a person and its ways a resident could be harmed may help check the plans. Don't use it until Richard says so.

## Roadmap: build when there's demand

These need their own spec. Don't build them in milestones 1 to 4.

- **Sending adapters:** small interfaces for GOV.UK Notify (for council landlords who can use it) and common commercial providers, so a landlord can plug the planner into real sending. The planner stays pure; adapters sit outside it.
- **Accessible formats:** easy-read versions of the templates, written and tested with people who use easy read, and large-print letter layouts.
- **Translations,** starting with the most-used languages among social tenants in England, with community review.
- **More families:** repairs generally (beyond Awaab's Law), planned works and major works consultation, rent increase notices, and anti-social behaviour case updates.
- **A hosted API,** on the same terms as the one proposed for Housing clocks.

## Not in scope

- Sending messages, storing cases or keeping any record of residents. This project plans and words updates; landlords' own systems send and record them.
- Personal data of any kind, including in examples, tests and analytics.
- Marketing or service announcements. Only updates about a resident's own case.
- Wales, Scotland and Northern Ireland, for now. Keep `jurisdiction` in the format so they can be added.
