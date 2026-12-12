# Housing updates

What a social landlord in England should tell a resident, when, and in what words, while a repair, hazard, complaint or information request is under way. The companion to [Housing clocks](https://github.com/openhousing-uk/housing-clocks): clocks says when something is due; updates says what the resident should hear on the way there.

**Status: milestone 3 of 4.** The update plans, templates and their checks are here, and so are the planner (`plan()`, `render()`, `deliver()` and `answer()`) and the page, which will be at updates.openhousing.org.uk. It isn't published yet. Nothing here has been reviewed by a lawyer or a residents' panel. It isn't legal advice.

## What's here

- `plans/`: for each Housing clocks situation, the updates a resident should get, what starts each one, when it must be sent by, what it must say, and whether that's the **law**, **guidance** or **good practice**, with sources.
- `templates/`: plain-English wording for each update: a text message, a letter or email, and a sentence for residents.
- `content/`: wording used in more than one template, and the list of placeholders.
- `delivery-rules.yaml`: the working day, quiet hours, channels and accessible formats.
- `tests/golden/`: hand-worked cases: a situation, a start time and some events give the updates due, with send-by times.
- `schema/`: JSON Schemas for every data file.
- `packages/updates`: `@openhousing/updates`, the planner: `plan()` gives the updates due and their send-by times, `render()` fills in a template, `deliver()` says when and how to send an update, and `answer()` gives everything the page will show, as JSON.
- `site/`: the page. It shows the updates for a situation as a timeline, for staff or for residents, and publishes every plan, template and golden test as files at `/v1/`.
- `docs/`: `writing-guide.md`, `decisions.md` (choices and open questions) and `sources.md` (what each source says).

## Running the checks

You need Node 22 and pnpm. Housing clocks is a Git submodule, so clone with `--recurse-submodules`, or run `git submodule update --init` after cloning.

```bash
pnpm install
pnpm check
```

`pnpm data:build` recompiles `packages/updates/data/` after you change any YAML.

To build and check the page:

```bash
pnpm exec playwright install chromium
pnpm check:site
```

`pnpm site:serve` serves `_site/` at <http://localhost:4173>.

## Licences

Code: Apache 2.0 (`LICENSE`). Plans, templates, content, schemas and tests: CC BY 4.0 (`LICENSE-DATA`); please credit "Housing updates, Open Housing". Some wording is adapted from GOV.UK guidance under the Open Government Licence v3.0; each template or content file that does so says so.
