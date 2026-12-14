# Decisions and questions

This file records choices made where `SPEC.md` is silent, and questions for Richard. Newest milestone first. Notes on what each source says are in `docs/sources.md`.

## Questions for Richard

Nothing has been changed or claimed as a legal duty without your agreement. Where I wasn't sure whether something is law, guidance or good practice, I marked it as the weaker one, as the spec asks.

### Open

- **Publishing release 0.1.0.** Once milestone 4 is merged to main: create a GitHub release with the tag `v0.1.0`, titled "0.1.0: first release", using the changelog entry as its notes. The release workflow attaches the `/v1/` files. The page needs GitHub Pages set up first (below) so the release's links work.
- **The stewards team and branch protection.** `CODEOWNERS` asks `@openhousing-uk/stewards` to review every change, and `GOVERNANCE.md` describes protecting `main`. Both need setting up on GitHub, as for Housing clocks.
- **Publishing the page.** When you're ready: in the repository's Settings, Pages, choose "GitHub Actions" as the source and set the custom domain to `updates.openhousing.org.uk`, then add the DNS record. `publish.yml` does the rest on every merge to main. Nothing is pushed or published until you do.
- **Someone to try the page with a screen reader**, and a few residents to try the resident view, before it's announced. The automated checks pass, but they can't tell us whether it makes sense to the people it's for.
- **Who should check the "keep safe" wording** (question 7). Richard doesn't know yet (12 December 2026). Until someone is found, the three blocks stay marked `needs_review: health`, their reviews stay empty and the page will show "not yet reviewed" (decision 4). The suggestion is an environmental health officer at a council, for all three blocks: they deal with damp, mould and home hazards every day. The Chartered Institute of Environmental Health could help find one. A Gas Safe registered engineer could also check the gas steps. The wording sticks closely to its published sources (UKHSA, GOV.UK and National Gas), which keeps the risk low while it waits.

### Answered 12 December 2026

1. **The Complaint Handling Code and STAIRs are both `guidance`.** No change: every item from both was already marked `guidance`.
2. **Good-practice timings:** use the defaults (within 1 hour for an emergency; the same working day by 5pm; the next working day by 5pm). No change.
3. **The written summary** goes by letter, email or portal, not text, and a portal message counts. No change.
4. **24 hours' written notice of a visit isn't law.** "Inspection booked" stays good practice. No change.
5. **Supplementary work:** "booked" stays `guidance` and "done" stays `law` (regulation 14(4)). No change.
6. **Yes to both, done in milestone 2 (see below):** add an update for regulation 14(5) (a document saying the work is no longer needed, and why, as soon as reasonably practicable), and model regulation 9(1) (no written summary is needed if all the work is finished within 3 working days; the tenant must still be told it's done).
7. **Health reviewer:** not known yet (see Open).
8. **Spotlight reports:** you downloaded all five, and I read them (notes in `docs/sources.md`). **None gives a contact timing,** so every good-practice timing stays Open Housing's suggestion. The damp and mould report (2021) backs several good-practice updates, so it's now a source on: inspection booked (and the date and time item), a failed visit, running late, supplementary work booked (explaining why it's needed), and both "work done" updates (checking back afterwards). Two template changes follow it: the inspection booked template now says to offer a choice of times and not to send an appointment by letter alone unless the resident asked; and the "no further action" written summary now offers a copy of the inspection report. The reports aren't in the operating model's regulation register, so these sources use the Housing Ombudsman's entry, `complaint-handling-code`. 
9. **STAIRs responses** tell the tenant they can ask for a review, as good practice. No change.
10. **Gas and carbon monoxide:** added to `content/keep-safe-emergency.yaml` from National Gas's emergency contacts page (<https://www.nationalgas.com/emergency-contacts>): what to do if you smell gas, what to do if a carbon monoxide alarm goes off, and the free 24-hour number, 0800 111 999. The page grants no licence to reuse its text, so the steps are in our own words, credited as the source. Sources may now be on `www.nationalgas.com` as well as legislation.gov.uk, GOV.UK and the Housing Ombudsman. The block stays `good_practice` and `needs_review: health`.
11. **Publishing the clocks packages:** agreed. Done on 14 December 2026: this project now depends on them from npm, and the submodule is gone. See "Publishing to npm".
12. **Appointment reminder: yes, done in milestone 2 (see below).** Add a good-practice update reminding the resident the day before a visit (Housing Ombudsman, knowledge and information management report, recommendation 21, which suggests a text message the day before). The `inspection_booked` and `works_booked` events gain an `appointment_at` time, so the planner can work out when the reminder is due.
13. **Regulation 14 covers emergency hazards as well as significant ones.** Checked against the regulation on legislation.gov.uk: it applies whenever "a relevant investigation identifies required work", with no hazard type, and 14(3)(c) names both "significant hazard or emergency hazard". So the "work no longer needed" update stays in all nine Awaab's Law plans, including the two emergency ones. No change.
14. **"Work no longer needed" by 5pm the next working day** is fine, still labelled Open Housing's suggestion for "as soon as reasonably practicable". No change.
15. **Quiet hours:** when `deliver()` is asked about a time that's already in quiet hours and waiting would miss the deadline, switching to a channel quiet hours don't cover, or sending straight away, is the right reading of the spec's "send it before the quiet period starts". No change.

## Decisions for Richard (answered 12 December 2026)

1. **Name and address:** Housing updates at `updates.openhousing.org.uk`. The schemas' `$id`s use it. It will be set once, in `site/site.json`, when the page is built (milestone 3), as in Housing clocks.
2. **Depending on Housing clocks:** a tagged Git version for now (see below).
3. **Good-practice timings:** few, based on the Housing Ombudsman's and the government's published expectations, and anything else labelled as Open Housing's suggestion.
4. **Reviewers:** not yet. Every update has `review: { legal: { by: null, on: null }, residents: { by: null, on: null } }`, and the page will show "not yet reviewed".
5. **Licences:** Apache 2.0 for code (`LICENSE`), CC BY 4.0 for plans, templates, content, schemas and tests (`LICENSE-DATA`). Both are the official texts, copied from Housing clocks. `@openhousing/updates` is `Apache-2.0 AND CC-BY-4.0`, because it ships the data. Wording adapted from GOV.UK is credited under the Open Government Licence (see "Templates").
6. **Languages:** England and English only, but templates and shared content are keyed by language (`languages.en`, `text.en`) from the start.
7. **Agentic-Housing:** not used.

## The notices, as data (0.1.2, 14 December 2026)

For the Open Housing connector, which shows Housing updates' answers and must give the same "not legal advice" note as the page. Until now the note was written only in the page's code, so the connector had to copy it. You agreed to this release on 14 December 2026.

- **The two notices are data,** in a new `notices` section of `delivery-rules.yaml`, beside the delivery notes that `answer()` and the page already show. CLAUDE.md keeps wording out of package code, and this is where the words the answer shows already live. `/v1/delivery-rules.json` gains the field, which the `/v1/` promise allows.
- **`answer()` includes them,** as `not_legal_advice` and `not_reviewed`, as Housing clocks' answer includes its disclaimer. `not_reviewed` is null only when there are updates and every one has a legal and a residents' review: the rule the page already used.
- **The package exports them** as `NOT_LEGAL_ADVICE` and `NOT_REVIEWED`.
- **The page shows the answer's own notices,** so the page and anything else using `answer()` can't drift apart. The wording is unchanged.

## Publishing to npm (14 December 2026)

For the Open Housing connector (`openhousing-uk/connector`, its milestone 0), which needs the packages from npm. You agreed on 14 December 2026 to publish them under the `openhousing` organisation on npm.

- **Housing clocks comes from npm,** at exact versions: `@openhousing/clocks` and `@openhousing/legal-rules` 0.1.1, the first versions published there. 0.1.1 changes no deadline from 0.1.0, which the submodule pinned. The submodule at `vendor/housing-clocks` is gone, and so is its line in `pnpm-workspace.yaml`. CI no longer checks out submodules.
- **Exact versions, not ranges,** so a new clocks version, which may change a deadline, only arrives through a pull request that runs the golden tests. `pnpm deps:check` fails if the package and the tests use different versions, or if `clocks` and `legal-rules` differ (they're released together).
- **The page reads the clocks version** from `@openhousing/clocks/package.json`, which clocks now exports, instead of from the submodule.
- **`@openhousing/updates` is public,** version 0.1.1. It's a patch release: no update, wording or send-by time changes. What's published is the built JavaScript and type declarations in `dist/`, the data, a README and both licences (`LICENSE-DATA`, CC BY 4.0, for the plans and templates). The TypeScript source isn't published any more, because nothing points at it.
- **`pnpm pack:check`** packs the package, checks what's in it, installs it into an empty project with npm (which fetches Housing clocks from npm, as it would for anyone), typechecks against it, and runs the golden tests against the installed copy (`vitest.pack.config.ts`). It runs on every pull request, and before every publish. `PACK_CHECK_ALSO` lets it use Housing clocks tarballs that aren't on npm yet; I used that to test this change before clocks 0.1.1 was published.
- **`.github/workflows/npm.yml`** runs when a steward publishes a GitHub release, the same way as Housing clocks: every check, the tag must match both versions, `pnpm pack:check`, then `npm stage publish` with provenance, in a GitHub environment called `npm`. A maintainer approves the staged version on npmjs.com with two-factor authentication, because npm no longer lets tokens that skip it publish directly (see Housing clocks' decisions, "Staged publishing"). It uses an `NPM_TOKEN` secret until trusted publishing is set up, and can be run by hand for a tag. `publishConfig.provenance` is true, so publishing by hand from a laptop fails.
- **To move to a new clocks version:** change the version in `package.json` and `packages/updates/package.json`, run `pnpm install` and `pnpm check`, and say in the changelog if any send-by time changed. `pnpm validate` fails if a plan uses a rule or situation id the new version doesn't have.

## Milestone 4 decisions

- **The README** is for three readers, in the spec's order: someone who wants to know what to tell a resident (the page), someone building it into a system (the files and golden tests), and someone using the code (the package). It ends by asking for reviewers: a housing lawyer for the 9 `law` updates, a residents' panel for the wording, and someone qualified in health for the advice on keeping safe.
- **`CONTRIBUTING.md` and `GOVERNANCE.md`** are adapted from Housing clocks. A change to a `law` or `guidance` update needs a steward's approval, 7 days open for comment, and a note of who checked the source. A change to wording needs a steward's approval and, before 1.0, a note of who read it from a resident's point of view. Version 1.0 waits until every `law` update has had a legal review and the wording a residents' panel's review.
- **Good-practice updates** also stay open for comment for 7 days, because landlords may copy their timings. That's my addition to the spec.
- **Health reviewers** are a role in `GOVERNANCE.md`, because the "keep safe" wording needs one (see Open).
- **`docs/how-to-add-an-update.md`** follows a change from spotting it to a merged pull request: choosing the basis, writing a new version, the wording, hand-worked golden tests, the checks and the pull request notes. Its rules are the ones `pnpm check` enforces.
- **Issue forms:** "An update looks wrong", "The wording could be better", "The law or guidance has changed" and "I can review". A deadline that looks wrong goes to Housing clocks' form.
- **Release 0.1.0:** the version is `0.1.0` in both `package.json` files, and `CHANGELOG.md` has the entry. `.github/workflows/release.yml` (copied from clocks) runs when a GitHub release is published: it checks the tag matches the version, builds the site and attaches the six `/v1/` files. Creating the release is yours to do (see Open).

## Milestone 3 decisions

### The page

- **One page, `site/index.html`, built like Housing clocks:** the same Open Housing styles, header, footer, fonts and content security policy (`connect-src 'none'`, so the page can't send anything anywhere). `pnpm site:build` bundles `site/app.ts` with esbuild into `_site/`.
- **Everything it shows comes from `answer()`** in `@openhousing/updates`, and every legal deadline from `answer()` in `@openhousing/clocks`. The page only reads the form, draws the timeline and keeps the link up to date, so a hosted API built later would return exactly what the page shows.
- **Who are you?** Staff see each update's wording (a text message and a letter or email, each with a copy button), what it must say and where that comes from. Residents see the same timeline in their own words (`resident_label` and the resident explainer), with no templates, and an "If you haven't heard" box: contact your landlord, then complain, then the Housing Ombudsman, plus the emergency number for gas.
- **The timeline:** dated updates and Housing clocks deadlines together, in time order, then "when this happens" updates in plan order. Each says its basis in words (Law, Guidance, Good practice), not by colour alone, and where its timing comes from: Open Housing's suggestion, published guidance, or a Housing clocks deadline with a link to that calculation on clocks.openhousing.org.uk.
- **Deadlines from Housing clocks** are marked **Law** for Awaab's Law and **Guidance** for the Complaint Handling Code and STAIRs (answer 1). That mapping is in `site/app.ts`, because clocks' rules don't carry a basis. If clocks adds one, the page should use it.
- **"What's happened since?"** lets you add events (a booking with its visit time, a finished investigation, work done, a failed visit, a deadline at risk, more time agreed, and so on). It only offers the events that matter to the chosen plan. Once added, "when this happens" updates become dates.
- **The words for events** ("An inspection was booked") are page text in `site/app.ts`, not plan data. They label form controls and don't appear in any update.
- **Links:** `?situation=…&reported=YYYY-MM-DDTHH:MM` (London time), with `hazard`, `landlord`, `view=resident`, repeatable `event=name,YYYY-MM-DDTHH:MM[,visit=…][,clock=…][,until=YYYY-MM-DD][,all=yes]` and `open=<update id>` to open one update's wording. The address bar updates as you go, so a link always recreates what's on screen.
- **Templates with options** (the written summary has one for action needed and one for no further action) show as "Option 1 of 2", with the template's note underneath.
- **"This isn't legal advice"** shows above every timeline, with "The plans and wording haven't yet been reviewed by a lawyer or a residents' panel" until every update shown is reviewed. Each update also says "Not yet reviewed" (decision 4).

### Use the plans in your own system (`/v1/`)

- **Six files at `updates.openhousing.org.uk/v1/`:** `plans.json`, `templates.json` (resolved: shared content filled in, markers removed, placeholders left as `{{name}}`), `templates.csv` (one row per template, language and form, for spreadsheets and low-code tools), `delivery-rules.json`, `golden-tests.json` and `index.json` (version, build time, the Housing clocks version, counts, and each file with its schema). Each has a JSON Schema under `/schema/`.
- **The promise is Housing clocks':** add, never rename or remove; a breaking change goes in `/v2/`, with `/v1/` kept for at least 12 months.
- **The build checks the files it writes:** they match their schemas, the plans equal the planner's data, the templates equal `render()`'s output, the CSV has a row for every form, and every golden test passes through the planner from `golden-tests.json`.
- `api.html` covers journeys 3 and 5 (a supplier building updates into a system, and a small association setting up automatic messages), with the situations, events and quiet hours filled in from the data.

### Checks

- `pnpm site:check`: axe-core accessibility checks and no sideways scrolling, in light and dark, at 1300px, 390px and 320px, on 9 pages and states (copied from Housing clocks).
- `pnpm site:test`: 53 Playwright tests, in New York time to prove the page uses London time whatever the device's time zone:
  - the five user journeys in the spec;
  - every golden test case through a share link (all 34), checking the updates and send-by times on the page against the hand-worked answers;
  - adding events by hand, errors that say what to fix and move focus to it, keyboard use, and no network requests after the page loads;
  - a page on another website can fetch every `/v1/` file.
- **Playwright is pinned to 1.65**, the version Housing clocks uses, so both projects share the same downloaded browsers.
- **CI** runs the site checks after `pnpm check` and `pnpm build`. As in Housing clocks, Firefox and WebKit report problems without failing a pull request for now. `.github/workflows/publish.yml` publishes `_site/` with GitHub Pages on every merge to main, then checks the live `/v1/` files from another site.

### Not done in milestone 3

- Publishing: GitHub Pages and the custom domain need setting up (see Open).
- A dark-mode screenshot review by a person: the automated checks pass in both, but nobody has looked at it with assistive technology yet.

## Milestone 2 decisions

### plan()

- **What it returns:** `updates` (triggered, in order of send-by time), `notNeeded` (triggered, but not needed after all) and `waiting` (in the plan, with no trigger yet: "when this happens", in plan order). Each entry carries the whole update, so labels, basis, sources, channels and templates come with it.
- **Regulation 14(5), work no longer needed:** a new event, `work_no_longer_needed`, and a new update, `awaab.significant.no_longer_needed` (law, must be in writing: letter, email or portal). It must say no further action is needed, why, and how to contact us (all regulation 14(5) and (6)), plus how to complain (guidance 7.5). It's in all nine Awaab's Law plans, because regulation 14 covers emergency hazards too (answer 13). Timing: the next working day by 5pm, Open Housing's suggestion for "as soon as reasonably practicable".
- **Regulation 9(4), no written summary needed:** `works_completed` and `supplementary_work_completed` events can say `all_work_done: true`. An update with `not_needed_if: all_work_done_before_send_by` (the written summary, and the emergency "next steps" summary, which is the same duty) moves to `notNeeded` if such an event happens by the time it's due. The "work done" update still goes, as regulation 14(4) requires.
- **Appointment reminder:** a new update, `awaab.appointment.reminder` (good practice, from the Ombudsman's information management report, recommendation 21). `inspection_booked`, `works_booked` and `supplementary_work_booked` events can carry `appointment_at`. A new trigger code, `appointment`, makes the reminder due from midnight London time on the calendar day before the visit (`days_before: 1`, in the plan), and a new send-by type, `same_day`, means by 5pm that day, working day or not, because visits can be on a Monday. In seven plans: every one with a booking.
  - **No reminder** if the visit was booked on or after the day before (the booking update does the job).
  - **A rebooking replaces the earlier booking:** if the same kind of visit is booked again before the first reminder is due, only the new one gets a reminder, so nobody is reminded of a cancelled visit. A system with two separate visits of the same kind should send both bookings; the second would then replace the first's reminder only if it was made before that reminder was due.
- **Errors:** an appointment time on anything but a booking, an appointment before its booking, or `all_work_done` on anything but finished work, is a `bad_event`.

### render()

- `render(templateId, values, form, language = "en")`, where `form` is `short`, `full` or `resident_explainer`. It includes shared content, removes the must-include markers, and fills placeholders. **It never invents a value:** a missing one stays as `{{name}}` and is listed in `missing`. The full form returns its subject line too.
- **Unit tests for every template:** every form of every template, in every language, filled in with the example values, has nothing missing and no syntax left over (102 tests).

### deliver()

- `deliver({ update, sendBy }, preferences, at)` returns when (`at`), how (`channel`, and the template `form` for it), `alsoInWriting`, `formats` and `notes`. It never sends anything.
- **Channel order:** the resident's preferred channels that the plan allows, then the plan's other allowed channels in the order listed (delivery-rules.yaml, guidance 4.4 and 7.3).
- **Quiet hours:** 8pm to 8am by default; a landlord can pass its own, or `null` for none. Only texts and calls wait. An urgent update goes straight away. **If waiting would miss the deadline,** it goes now by the next allowed channel that quiet hours don't cover (such as email), or, if there isn't one, it goes now anyway. This applies to every deadline, not just legal ones, because it only changes the channel or sends sooner, never later. The spec says "send it before the quiet period starts", but deliver() only knows the time it's asked about, so if that's already in quiet hours it can only switch channel or send now.
- **In writing:** an update that must be in writing, sent by phone (only the offers of somewhere else to stay allow it), names the first allowed written channel in `alsoInWriting`.
- **Notes** are codes (`held_for_quiet_hours`, `switched_channel_for_deadline`, `sent_in_quiet_hours_for_deadline`, `urgent`, `also_in_writing`, `preferred_channel_not_allowed`, `accessible_formats`, `too_late`). Their wording is in `delivery-rules.yaml`, not in code.

### answer()

- `answer(situation, startedAt, options)` returns plain JSON (dates as ISO strings) with the timeline, the not-needed and waiting updates, and for each update its labels, basis, sources, what it must say, channels, review status (`reviewed: false` until both reviews are recorded), and its templates rendered with any values given. With `preferences`, each update also says when and how to send it, from the trigger time or `now`, whichever is later. `ANSWER_FORMAT` is 1.

### Golden tests

- **34 cases** (24 for Awaab's Law). The 7 new ones cover: the reminder held for quiet hours; a Sunday reminder in summer time; a rebooking with no reminder; regulation 9(4); work no longer needed, by letter in large print for a resident who prefers texts; switching from phone to email to meet a deadline at 9pm; and an urgent emergency call with a letter as well. Every answer was worked out by hand first, and the planner agreed with all of them.
- **The runner now checks `deliver()`** for every expectation that has `deliver`, and `notNeeded` against `expect_not_needed`. The two quiet-hours cases from milestone 1 now run instead of showing as "todo".

### Not done in milestone 2

- `clock_met`: no update uses it, and `plan()` doesn't yet take when a duty was met.
- Checking an agreed extension's new date against the Code's usual limit.

## Milestone 1 decisions

### Depending on Housing clocks

*Replaced on 14 December 2026: Housing clocks now comes from npm (see "Publishing to npm"). Kept for the record.*

- **The clocks repository was a Git submodule at `vendor/housing-clocks`, checked out at the `v0.1.0` tag,** and its two packages are in this pnpm workspace (`pnpm-workspace.yaml`). `@openhousing/updates` depends on them as `workspace:*`.
- **Why not a plain Git dependency:** pnpm can install a package from a subfolder of a tagged repository, and I tried it. But the clocks packages list only `dist` and `data` in `files`, and `dist` isn't committed, so what pnpm installs has no code. Their `workspace:*` link between the two packages also needs an override. The submodule avoids both, with no change to the clocks repository.
- **To move to a new clocks version:** `git -C vendor/housing-clocks fetch --tags && git -C vendor/housing-clocks checkout v0.2.0`, run `pnpm install` and `pnpm check`, and commit the new submodule pointer. `pnpm validate` will fail if a plan uses a rule or situation id the new version doesn't have.
- **To switch to npm:** remove the submodule and the second line of `pnpm-workspace.yaml`, and depend on the published versions.
- **CI** checks out the submodule (`submodules: true`).

### Plan format

- **One file per family** (`plans/awaab.yaml`, `plans/complaint-handling-code.yaml`, `plans/stairs.yaml`). Each defines its **updates once**, and then lists **plans**: for each Housing clocks situation, the update ids it gets. Several situations share updates (the written summary appears in seven Awaab's Law plans), so defining them once keeps the wording and sources in one place.
- **Every one of the 16 Housing clocks situations has a plan.** `pnpm validate` fails if one is missing, or if a plan names a situation clocks doesn't have.
- **Fields added to the spec's format** (all checked by `schema/plans.schema.json`):
  - `open_housing_suggestion`: true when good practice has no published source (decision 3). Good practice with no sources must say so.
  - `urgent`: quiet hours don't apply (the emergency acknowledgement and the emergency offer of somewhere to stay).
  - `send_by.set_by`: who sets the timing: `clocks` (the law or the Code, through Housing clocks), `guidance` or `open_housing`. A legal deadline is always `clocks`.
  - `send_by.type: trigger_clock`: the due time of whichever clock the trigger was about. Used for the emergency offer of somewhere else to stay, which follows either the 24-hour emergency clock or the emergency safety work clock.
  - `trigger.clocks`: for `clock_at_risk` and `event`, only these clocks (for example, an extension to the stage 1 response, not stage 2).
  - `must_include[].id`, to match the marker in the template, and `must_include[].templates`, when an item applies to only one of an update's templates (the written summary says either what we'll do or why no action is needed).
  - The pack header `family`, `title` and `jurisdiction`, as in Housing clocks, and `x-` keys for shared YAML anchors, which are left out of the compiled files.
- **Events.** The spec's list, plus `supplementary_work_booked`, `supplementary_work_completed`, `complaint_acknowledged` and `escalation_acknowledged`. Where an event has the same name as a Housing clocks start code (`investigation_concluded`, `complaint_acknowledged`, `escalation_acknowledged`), a clock that starts on that code starts when the event happens. A clock that starts the same way as the situation starts with it.
- **Extensions.** An `extension_agreed` event names the clock and the new date (`until`, a London date). The response is then due by the end of that day. The planner doesn't check the new date against the Code's usual limit, or that the extension update goes before the original deadline; it may in milestone 2.
- **"Running late"** is for the investigation and supplementary work deadlines. When a safety work deadline is at risk, the offer of somewhere else to stay says sorry and why, so the resident gets one update, not two. A golden test found this: my first version sent both.
- **Channels.** The written summary and both complaint responses must be in writing and allow letter, email and portal. The offers of somewhere else to stay must be in writing (regulation 17's advice is a document) but allow a phone call too: phone first, then write. `in_person` isn't allowed for any update yet, because handing over a letter is a letter.

### Basis

- **Law:** the written summaries (regulation 9), telling the tenant about the timing of safety work and when it's done (regulation 14), and the offers of somewhere else to stay with advice on keeping safe (regulations 16 and 17).
- **Guidance:** everything from the Complaint Handling Code and STAIRs (question 1), telling the tenant when we couldn't get in (guidance 5.2), supplementary work booked (question 5).
- **Good practice:** the Awaab's Law acknowledgements, inspection booked, running late, and the STAIRs acknowledgements of reviews and publication complaints. Acknowledging Awaab's Law reports is supported by the guidance's "keep the tenant updated throughout", so it lists that source, but no source requires an acknowledgement, so it isn't marked `guidance`. The two inspection-request acknowledgements have no source and are marked `open_housing_suggestion: true`.

### Good-practice timings

All are Open Housing's suggestion (`set_by: open_housing`), because no source I read gives a timing (question 2). They are few, as decision 3 asks:

| Timing | Used for |
| --- | --- |
| **Within 1 hour** | Acknowledging an emergency hazard |
| **The same working day, by 5pm** (or 5pm the next working day, if it happens after 5pm or on a non-working day) | Acknowledging a hazard report or inspection request; telling them a visit or work is booked; a failed visit; running late; telling them about an extension |
| **The next working day, by 5pm** | Telling them work is finished; acknowledging STAIRs requests, reviews and publication complaints ("promptly" in the policy statement, with no number) |

The 5pm end of the working day is in `delivery-rules.yaml`, not in code. Working days come from Housing clocks.

### Templates

- **One file per template, one folder per family** (`templates/awaab/`, `templates/complaint-handling-code/`, `templates/stairs/`), named after the template id. Each has `short`, `full` (`subject` and `body`, in Markdown) and `resident_explainer`, keyed by language.
- **32 templates for 30 updates.** Two updates have two: the acknowledgement (damp and mould, with the health guidance; other hazards, with general advice) and the written summary (action needed; no further action).
- **Syntax:** placeholders `{{name}}`, shared content `{{> id}}`, and must-include markers `{# must: id #}` just before the sentence. Markers are removed when a template is filled in.
- **Placeholders** are listed once in `content/placeholders.yaml`, each with a description and a made-up typical example. There are 42.
- **Shared content** is in `content/`: keeping safe from damp and mould, keeping safe in an emergency, keeping safe from other hazards, what Awaab's Law means, how to complain, the Housing Ombudsman, and who to contact.
- **Forms by channel** are in `delivery-rules.yaml`: text and phone use the short form (for a phone call it's a script), email, letter and portal the full form.
- **The written summary templates** (both, and the emergency one) start from the government's draft template in section 7.2 of the Awaab's Law Phase 2 guidance: the same parts in the same order, in our own words, credited in each template's `credit` field under the Open Government Licence v3.0. So is `content/awaabs-law.yaml`. `content/keep-safe-damp-mould.yaml` is adapted from the government's damp and mould health guidance, under the same licence.
- **The Housing Ombudsman's contact details** are its phone number and website, from its contact page. Opening hours aren't given, because they change.

### Checks (`pnpm templates:check`)

- **Reading level: Flesch reading ease of at least 60** for every form of every template and every piece of shared content, filled in with the example values. 60 to 70 is "plain English", which most adults read easily. It's our own small implementation (`scripts/lib/readability.ts`), so there's no new dependency; headings and list items count as sentences. Today the lowest score is 61.9 (who to contact) and the average is 81.7.
- **Text messages:** at most 300 characters filled in with the examples; no links except `{{contact_url}}`; and every one gives `{{reference}}`, so the resident can tell it's genuine.
- **No words the writing guide rules out,** such as "decant", "remedial", "operative", "via" and "lifestyle".
- **Every must-include item is marked** in each full form it applies to, and no marker is left over.
- **Every channel an update allows has its form.**
- **Placeholders and shared content** must be on the lists.
- **Housing clocks ids:** `pnpm validate` checks every clocks rule id in a plan exists in the version this project depends on, belongs to the same family, and starts either with the situation or on a named event.

### The planner (milestone 1 part)

- The golden tests must run in CI in this milestone, so `packages/updates` has the core of `plan()`: it finds the updates whose triggers have happened and works out each send-by time, taking legal deadlines from `@openhousing/clocks`. Milestone 2 adds labels for the page, "when this happens" entries, `render()`, `deliver()` and `answer()`.
- The compiled data (`packages/updates/data/*.json`) is committed, like Housing clocks' `rules.json`. `pnpm validate` fails if it's out of date with the YAML.
- `pnpm deps:check` checks the package depends only on the two clocks packages, imports nothing else, reads no clock, and has no hard-coded dates or durations.

### Golden tests

- **27 cases**: 17 for Awaab's Law, 4 for complaints and 6 for STAIRs. They cover every situation and every update, bank holidays (Easter, May, August, Christmas and New Year), weekends, both clock changes, late-evening triggers, exactly 5pm, extensions, two failed visits, hazards not covered, a council landlord under STAIRs, and dates before the law applies.
- Every `send_by` was worked out by hand before running the planner. The one disagreement was a mistake in the plan, not the arithmetic (see "Running late"), and the plan was fixed.
- **Quiet hours:** two cases have `deliver` expectations (an urgent emergency text at 11:30pm, and a running-late text held until 8am). They're checked from milestone 2, when `deliver()` exists; until then they show as "todo".

### Not done in milestone 1

- A weekly check of `ohom_register_id`s and activity codes against the operating model, like Housing clocks' `rules:check`. The ids and codes used here were checked by hand against the operating model's register and activity list on 12 December 2026.
- The page, the `/v1/` files and the Playwright and accessibility checks (milestone 3).
- `README.md`, `CONTRIBUTING.md`, `GOVERNANCE.md` and `CHANGELOG.md` in full (milestone 4). There's a short README for now.
