# How to add an update

This guide follows a change from the moment someone spots it to a merged pull request. The change might be in the law, in guidance such as the Complaint Handling Code, or in what counts as good practice. It's for anyone who changes `plans/`, `templates/` or `content/`: stewards, contributors and suppliers who've found a mistake.

The short version: **a change in what an update means is a new version of it, with a future start date, its sources, wording that says everything it must, hand-worked golden tests and a note of who checked it.** Never edit a version that's already published to change what it means.

## 1. Spotting a change

Changes usually arrive in one of four ways.

- **Housing clocks changes.** When clocks adds a rule, a rule version or a situation, this project needs a plan or an update for it. `pnpm validate` fails when a clocks situation has no plan, so moving to a new clocks version (see `docs/decisions.md`, "Depending on Housing clocks") shows you what's missing.
- **The operating model's regulation watcher.** The [Open Housing Operating Model](https://github.com/openhousing-uk/open-housing-operating-model) opens an issue labelled `regulation-watch` when a source changes. When one touches Awaab's Law, the Complaint Handling Code or STAIRs, open a ["The law or guidance has changed" issue](https://github.com/openhousing-uk/housing-updates/issues/new?template=law-change.yml) here and link to it.
- **The Housing Ombudsman publishes something new,** such as a spotlight report or a change to the Code. Spotlight reports are good practice, not guidance (see `docs/sources.md`).
- **Someone tells us,** through an issue: ["An update looks wrong"](https://github.com/openhousing-uk/housing-updates/issues/new?template=wrong-update.yml) or ["The wording could be better"](https://github.com/openhousing-uk/housing-updates/issues/new?template=wording.yml).

Don't add or change a `law` or `guidance` update because of a draft, a consultation or an announcement. Wait for the regulations, the final Code or the published guidance, with a confirmed start date.

**If the problem is a deadline,** it isn't ours to change: raise it with [Housing clocks](https://github.com/openhousing-uk/housing-clocks/issues/new?template=wrong-deadline.yml).

## 2. Deciding what kind of change it is

| What's changed | What to do |
|---|---|
| What starts an update, when it must go, what it must say, its channels, or its basis | Add a **new version** of the update |
| Something new a resident should be told | Add a **new update** (version 1), list it in the plans it belongs to, and write its template |
| The wording, with no change to what it must say | Edit the template. This is a wording change: it needs a resident's-eye read before 1.0 |
| A source's address or paragraph number, a typo | Edit it, with no change to its meaning |
| An update is no longer needed | Set `effective_to` on its last version. Never delete one |

If you're unsure whether a change alters the meaning, treat it as a new version.

## 3. Choosing the basis

Every update, and every item it must include, has a basis:

- **`law`:** an Act or regulations say it. Name the regulation and paragraph.
- **`guidance`:** statutory or published guidance says it, such as the government's Awaab's Law guidance, the Complaint Handling Code or the Regulator's STAIRs requirements.
- **`good_practice`:** nothing requires it, but it helps residents. Base it on the Housing Ombudsman's or the government's published expectations where you can.

**Never call something law unless a source says so.** If you're not sure, mark it as the weaker basis and say why in the pull request. The checks make sure a `law` or `guidance` update has at least one `law` or `guidance` item in what it must include, and that good practice with no published source says `open_housing_suggestion: true`.

**Timings.** A legal deadline always comes from Housing clocks (`send_by.type: clock`, `set_by: clocks`). Any other timing is good practice, and should be one of the few we already use: the same working day by 5pm, the next working day by 5pm, within an hour for an emergency, or by 5pm on the day of a reminder. Mark it `set_by: open_housing` unless the Ombudsman or the government published it (`set_by: guidance`). Don't invent new timings without raising them in an issue first.

## 4. Writing the new version

Updates live in `plans/<family>.yaml`. The format is in `schema/plans.schema.json`. Copy the latest version of the update, put the copy straight after it, and change it:

```yaml
  - id: complaint.stage1.extension
    version: 2                      # one more than the last
    label: If you need more time, give the new date and the reason
    resident_label: …
    basis: guidance
    open_housing_suggestion: false
    sources: [*code_6_4]
    trigger: { … }
    send_by: { type: same_working_day, set_by: open_housing }
    must_include:
      - id: new_timescale           # matches a {# must: new_timescale #} marker in the template
        text: The expected new timescale
        basis: guidance
        sources: [*code_6_4]
    …
    effective_from: "2027-10-01"    # the first London date the change applies to
    effective_to: null
    supersedes: 1
    change_note: The 2027 Code asks landlords to say how they'll keep the resident updated.
    review:                         # stays empty until someone has reviewed it
      legal: { by: null, on: null }
      residents: { by: null, on: null }
```

Then set the previous version's `effective_to` to the same date (`"2027-10-01"`). The checks make sure versions count up, each new one supersedes the last, the dates join up, and each new version has a `change_note`.

- **Dates are London dates.** A version applies when the situation starts on or after `effective_from`, in London time.
- **Every source needs a link** and, where it can, a section or paragraph. Sources that are used more than once go in `x-sources` at the top of the file. `ohom_register_id` names the matching entry in the operating model's regulation register.
- **Plain English** for `label`, `resident_label`, `trigger.text`, `must_include[].text` and `change_note`.
- **No wording, dates or durations in code.** They live only in the YAML.
- **A new update** needs listing under each plan it belongs to, in `plans:` at the bottom of the file. Update ids are permanent: never rename or remove one.
- **A new event** (something that happens during a case, such as `works_booked`) needs adding to `schema/common.schema.json`, `packages/updates/src/types.ts`, `scripts/lib/data.ts` and the page's event labels in `site/app.ts`. Raise it in an issue first.

## 5. Writing the wording

Templates live in `templates/<family>/<template id>.yaml` (format: `schema/template.schema.json`). Follow [the writing guide](writing-guide.md). Each template has, in each language:

- **`short`:** for a text message or a phone call script. It must be 300 characters or fewer with typical details filled in, with no links except `{{contact_url}}`.
- **`full`:** a subject and body for a letter, email or portal message.
- **`resident_explainer`:** one or two sentences telling a resident what they should hear, for the page's resident view.

Some rules for writing them:

- **Mark each thing the update must say** in the full form with `{# must: <id> #}` just before it, using the ids from `must_include`. The checks fail if anything is missing.
- **Use only listed placeholders,** such as `{{due_date}}`. They're in `content/placeholders.yaml`, with an example for each; add one there if you need it. Placeholders are for the landlord's own details, never made-up values.
- **Reuse shared wording** with `{{> content-id}}`, such as `{{> contact-us}}` or `{{> housing-ombudsman}}`.
- **Advice on keeping safe** comes only from published health or government guidance. Record the source and mark it `needs_review: health`.
- **Wording adapted from GOV.UK** needs a `credit` under the Open Government Licence.

`pnpm templates:check` checks all of this, and that each template is easy to read (a Flesch reading ease of 60 or more).

## 6. Working out the golden tests by hand

Every update needs at least one golden test that expects it, and every plan at least one test; the check fails until they have one. Add cases to `tests/golden/<family>.yaml` (format: `schema/golden-tests.schema.json`).

**Work each answer out by hand, from the plan, the Housing clocks deadline and the GOV.UK bank holiday list. Don't run the planner to get it.** The point of a golden test is that a person checked it. Write the working in `why`, so anyone can follow it.

For a new update or version, include at least:

- **the boundary:** a situation that starts the day before the new version, and one on the day it starts
- **a hard case:** a send-by time that crosses a bank holiday, a weekend, a clock change or 5pm, whichever the timing is most likely to get wrong
- **quiet hours,** if it can be sent by text or phone: add `preferences` and a `deliver` expectation
- **anything that stops it,** such as a `not_needed_if`, with `expect_not_needed`

```yaml
  - name: Stage 1 response needs more time over Easter and the clocks going forward
    situation: stage-1-acknowledged
    started: "2027-03-01T09:30:00Z"
    events:
      - { event: extension_agreed, clock: complaint.stage1.respond, at: "2027-03-10T15:00:00Z", until: "2027-03-31" }
    expect:
      - { update: complaint.stage1.extension, send_by: "2027-03-10T17:00:00Z" }
      - { update: complaint.stage1.response, send_by: "2027-03-31T22:59:59.999Z" }
    why: >-
      The extension update is due by 5pm that day (GMT, 17:00Z), and the response by the end of Wednesday
      31 March. The clocks went forward on 28 March, so that's 22:59:59.999Z.
```

Use made-up situations only. Never a real resident, address or case.

## 7. Checking it

```bash
pnpm data:build       # compiles the YAML into packages/updates/data/
pnpm check            # schemas, template checks, types, lint, unit and golden tests, purity
pnpm site:build       # builds the page and /v1/ files, and runs every golden test against them
pnpm site:test        # browser tests, including every golden test through a share link
```

If a golden test fails, find out whether the test or the plan is wrong before changing either. If the planner can't handle the new update (a new kind of trigger, say), that's a code change: raise it in the issue first.

Try the page too (`pnpm site:serve`). Look at your update in both the staff and resident views, and read the wording out loud.

## 8. The pull request

Open a pull request that links to the issue. Fill in the checklist, including:

- **for a `law` or `guidance` update: the source** you checked it against, with the paragraph, and **who checked it against the source,** and when
- **for any wording change: who read it from a resident's point of view,** and when

Before version 1.0, every such change needs these notes, even if it's the author. When a lawyer or a residents' panel has reviewed a version, record it in `review` (`by`: name, qualification and organisation, or the panel's name; `on`: the date). Fill in both or neither: the checks refuse half a review. The page shows an update as reviewed only when both reviews are recorded.

A steward must approve it before it's merged (see [GOVERNANCE.md](../GOVERNANCE.md)). Changes to `law`, `guidance` and `good_practice` updates stay open for comment for at least 7 days, unless the law starts sooner.

## 9. After it's merged

- The page and the `/v1/` files are published automatically from `main`.
- Add an entry to `CHANGELOG.md`, and publish a release (see GOVERNANCE.md). A new update, version or send-by time is a minor release, such as 0.2.0. The release says which updates changed, so people checking their own systems know to run the golden tests again.
- Close the issue, and comment on the operating model's `regulation-watch` issue if there was one.
