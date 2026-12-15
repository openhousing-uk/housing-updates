# Changelog

All notable changes are recorded here. Versions follow the rules in [GOVERNANCE.md](GOVERNANCE.md). When a release changes an update or a send-by time, it says which, so anyone checking their own system knows to run the golden tests again.

## Unreleased

Nothing yet.

## 0.1.3: Housing clocks 0.1.2

No update, wording or send-by time has changed. You don't need to run the golden tests again.

- Uses `@openhousing/clocks` and `@openhousing/legal-rules` 0.1.2. They add a London time helper and change no rule or deadline. Anything using both Housing clocks 0.1.2 and Housing updates (such as the Open Housing connector) now has one copy of Housing clocks, so the versions an answer reports are the ones it used.

## 0.1.2: the notices, as data

No update, wording or send-by time has changed. You don't need to run the golden tests again.

- `answer()` now says that it isn't legal advice, and whether the plans and wording have been reviewed, in two new fields: `not_legal_advice` and `not_reviewed` (null once every update in the answer has been reviewed). The page shows the same words.
- The package exports them as `NOT_LEGAL_ADVICE` and `NOT_REVIEWED`, so anything showing an answer, such as the Open Housing connector, can use the same words.
- They're data, in a new `notices` section of `delivery-rules.yaml`, and so in `/v1/delivery-rules.json` too.

## 0.1.1: the package on npm

No update, wording or send-by time has changed. You don't need to run the golden tests again.

- `@openhousing/updates` is published on npm, with provenance. Each version is approved by a maintainer with two-factor authentication before it's published. Install it with `npm install @openhousing/updates`.
- It uses Housing clocks 0.1.1 from npm, which has the same deadlines as 0.1.0. The Git submodule is gone, so you no longer need `--recurse-submodules` to clone.
- The package has a README, and includes the CC BY 4.0 licence for its data.
- A new check, `pnpm pack:check`, installs the package as npm would publish it into an empty project and runs every golden test through it.

## 0.1.0: first release

The first release of Housing updates: what a social landlord in England should tell a resident, when, and in what words, as data, a planner and a page. It uses the deadlines from Housing clocks 0.1.0. Nothing has yet been reviewed by a lawyer, a residents' panel or a health reviewer.

**Plans (16 plans, 32 updates)**, one for every Housing clocks situation. Each update says whether it's the law, guidance or good practice, with its sources. Timings no law or guidance sets are marked as Open Housing's suggestion.
- **Awaab's Law (18 updates, 9 of them law):**
  - acknowledging a report, with how to keep safe, and confirming a request for an inspection
  - telling the resident when an inspection, safety work or other work is booked, with a reminder the day before
  - if a visit couldn't go ahead, and if a deadline is at risk
  - the written summary of what an investigation found, within 3 working days, unless all the work is already done (regulation 9(4))
  - offering somewhere else to stay when the home can't be made safe in time
  - telling the resident an emergency hazard has been made safe, that the work is done, or in writing that it's no longer needed, and why (regulation 14(5))
- **The Housing Ombudsman's Complaint Handling Code (6 updates, all guidance):** acknowledging and responding at stage 1 and stage 2, and asking for more time.
- **STAIRs (8 updates):** acknowledging and answering information requests and reviews, asking for more time, and complaints about a publication scheme.

**Wording (34 templates, 7 pieces of shared content)**, in plain English, each with a text message or phone script, a letter or email, and a sentence for residents. Every template says everything its update must, fits a text message and is easy to read, and the checks enforce this. Advice on keeping safe comes from the government's guidance on the health risks of damp and mould and from National Gas, and is marked as needing a health review.

**Delivery rules:** the working day (to 5pm), quiet hours for texts and calls (8pm to 8am, unless urgent or a deadline would be missed), which channels count as writing, and accessible formats.

**34 golden test cases,** worked out by hand, covering bank holidays, Christmas, the clocks changing, quiet hours, appointment reminders and the days the rules began.

**The page,** at updates.openhousing.org.uk
- Pick what happened and when, and add what's happened since. See a timeline of each update and the deadlines from Housing clocks, with links to how each deadline was worked out.
- Staff see the wording ready to copy, with what it must say and why. Residents see the same timeline in their own words, and what to do if they haven't heard.
- Share a link that recreates the timeline. Nothing you enter leaves your device.
- Meets WCAG 2.2 AA as far as we know: checked with axe-core in light and dark mode at 320, 390 and 1300px, and with a keyboard. Not yet tested with disabled people.

**The plans as files,** under `/v1/`: `plans.json`, `templates.json`, `templates.csv`, `delivery-rules.json`, `golden-tests.json` and `index.json`, each with a JSON Schema. Any website can fetch them. They're attached to this release too. See [Use the plans in your own system](https://updates.openhousing.org.uk/api.html).

**Package** (not yet on npm): `@openhousing/updates`, with `plan()`, `render()`, `deliver()` and `answer()`.

**Licences:** Apache-2.0 for the code, CC BY 4.0 for the plans, templates, tests and text. Some wording is adapted from GOV.UK under the Open Government Licence v3.0.
