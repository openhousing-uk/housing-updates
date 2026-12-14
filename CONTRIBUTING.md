# Contributing

Thank you for helping landlords keep residents better informed. Contributions are welcome from anyone who works in, lives in or works with social housing: residents and advocates, complaints and repairs staff, housing lawyers, system suppliers and developers.

## Ways to take part

| If you want to… | Do this | Git needed? |
|---|---|---|
| Say an update, timing or basis looks wrong | Fill in [An update looks wrong](https://github.com/openhousing-uk/housing-updates/issues/new?template=wrong-update.yml) | No |
| Suggest better wording | Fill in [The wording could be better](https://github.com/openhousing-uk/housing-updates/issues/new?template=wording.yml) | No |
| Tell us the law or guidance has changed | Fill in [The law or guidance has changed](https://github.com/openhousing-uk/housing-updates/issues/new?template=law-change.yml) | No |
| Offer to review updates or wording | Fill in [I can review](https://github.com/openhousing-uk/housing-updates/issues/new?template=review.yml) | No |
| Say a deadline is wrong | Raise it with [Housing clocks](https://github.com/openhousing-uk/housing-clocks/issues/new?template=wrong-deadline.yml): deadlines come from there | No |
| Change an update or its wording, or add one | Follow [How to add an update](docs/how-to-add-an-update.md) and open a pull request | A little |
| Improve the code, the page or the docs | Open a pull request | Yes |

Maintainers turn agreed suggestions into changes, so an issue is always a good place to start.

## No personal data, ever

Never put a real resident's or case's details anywhere in this project: not in issues, tests, examples, placeholders or screenshots. Golden tests use made-up situations, and templates use placeholders such as `{{resident_name}}`. A link from the page holds only the situation, times and events, so it's safe to share.

## What's where

- `plans/`: one YAML file per family. Each defines its updates once, then lists, for each Housing clocks situation, the updates it gets.
- `templates/` and `content/`: the wording, keyed by language, and wording shared between templates. `content/placeholders.yaml` lists every placeholder.
- `delivery-rules.yaml`: the working day, quiet hours, channels, accessible formats, and the wording of delivery notes.
- `tests/golden/`: the golden test cases, worked out by hand. Each one explains its answer in `why`.
- `packages/updates`: the planner: `plan()`, `render()`, `deliver()` and `answer()`.
- `site/`: the page and its reading pages. `pnpm site:build` builds them, and the `/v1/` files, into `_site/`.
- `docs/`: the writing guide, the decisions log and notes on each source.

## Rules about updates

- **Never say the law requires something unless a source says so.** If you're not sure whether something is law, guidance or good practice, mark it as the weaker one and raise it in the pull request.
- **Never change a deadline here.** Deadlines come from Housing clocks. If one looks wrong, raise it there.
- **Good-practice timings are few,** and labelled Open Housing's suggestion unless the Housing Ombudsman or the government published them.
- **Never change what a published update version means.** A change in meaning is a new version with a future start date. See [How to add an update](docs/how-to-add-an-update.md).
- **Golden test answers are worked out by hand,** not by running the planner, and explained in `why`.
- **Advice on keeping safe** comes only from published health or government guidance, with the source recorded, and is marked `needs_review: health`.
- **Reviews stay empty** until a named reviewer has done one.
- **Update ids, situation ids and `/v1/` fields are permanent.** Add to them; never rename or remove one.

## Rules about wording

Follow [the writing guide](docs/writing-guide.md): plain English, "we" and "you", no blame, no jargon, no legal threats, and dates in full. `pnpm templates:check` checks that every template uses only listed placeholders, says everything its update must, fits a text message, and is easy to read.

## Rules about code

- **Plans and wording are data, not code.** No wording, timing, date or duration in package code. The dependency check enforces this.
- **The planner is pure:** no network, no files and no reading the clock inside a calculation. Time and events are passed in.
- **London time, always.** Use the helpers from `@openhousing/clocks`, never the machine's time zone.
- **The page gets its answer only from `answer()`,** so a hosted API built later would return exactly what the page shows.

## Plain English and accessibility

Everything people read is written plainly: short sentences, no jargon, British spelling. The page meets WCAG 2.2 AA. It must pass the axe checks in light and dark mode at 320 and 390px wide, and work with a keyboard alone. Automated checks catch some problems, not all: if you change how the page works, try it with a keyboard and on a phone too.

## Checks

Every pull request runs these. To run them yourself:

```bash
pnpm install
pnpm check                              # schemas, template checks, types, lint, unit and golden tests, purity
pnpm build                              # the package builds
pnpm pack:check                         # the package as npm would publish it, installed and run through every golden test
pnpm exec playwright install chromium
pnpm check:site                         # builds the site and /v1/, then accessibility, phone widths and browser tests
```

## Licence of contributions

By contributing, you agree that your contribution is published under the project's licences: CC BY 4.0 for the plans, templates, content, golden tests, schemas and text, and the Apache License 2.0 for code.
