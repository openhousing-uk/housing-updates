# Housing updates

Housing updates sets out what a social landlord in England should tell a resident, when, and in what words, while something is being dealt with. It covers:

- **Awaab's Law:** emergency and significant hazards, from the first report to the work being done
- **The Housing Ombudsman's Complaint Handling Code:** stage 1 and stage 2 complaints
- **STAIRs** (Social Tenant Access to Information Requirements): information requests, reviews and complaints about a publication scheme

Each update says whether it's the **law**, **guidance** or **good practice**, and where that comes from. Timings that no law or guidance sets are marked as Open Housing's suggestion. It's the companion to [Housing clocks](https://clocks.openhousing.org.uk), which works out the deadlines themselves. It's an [Open Housing](https://openhousing.org.uk/) project.

**Nothing here is legal advice, and nothing has yet been reviewed by a lawyer or a residents' panel.** Every update says so until it has. [We're looking for reviewers.](#we-need-reviewers)

## I want to know what to tell a resident, or what I should hear

Use the page: **https://updates.openhousing.org.uk**

Pick what happened and when. You'll see a timeline: each update, when it should go, the deadlines from Housing clocks, and what's still to come. Add what's happened since, such as an inspection being booked, and the timeline fills in.

- **Staff** see the wording for each update, as a text message and as a letter or email, ready to copy and edit, with what it must say and why.
- **Residents** see the same timeline in their own words, and what to do if they haven't heard.

You can share a link that recreates the timeline. Nothing you enter leaves your device.

## I want to build it into a system

If you build or run a housing management system, a CRM, a repairs system or a Power Automate flow, you can use the plans and wording, and check your system against ours.

- **[Use the plans in your own system](https://updates.openhousing.org.uk/api.html)** explains everything below.
- **The plans and wording as files,** at fixed addresses, for any language or tool: [`/v1/plans.json`](https://updates.openhousing.org.uk/v1/plans.json), [`/v1/templates.json`](https://updates.openhousing.org.uk/v1/templates.json), [`/v1/templates.csv`](https://updates.openhousing.org.uk/v1/templates.csv) (for spreadsheets and low-code tools), [`/v1/delivery-rules.json`](https://updates.openhousing.org.uk/v1/delivery-rules.json) (the working day, quiet hours and channels) and [`/v1/index.json`](https://updates.openhousing.org.uk/v1/index.json). Each has a JSON Schema. Any website can fetch them.
- **The golden tests:** [`/v1/golden-tests.json`](https://updates.openhousing.org.uk/v1/golden-tests.json), or the readable versions in [`tests/golden/`](tests/golden/). Each case gives a situation, a start time and what happened next, and the updates that should be due, with their send-by times. Each was worked out by hand and says why. They cover bank holidays, Christmas, the clocks changing, quiet hours and the days the rules began.
- **Our promise:** we add to the `/v1/` files but never rename, remove or change the meaning of a field. A breaking change gets a new `/v2/`, and `/v1/` stays for at least 12 months.

Ship the templates as editable defaults, and keep your own copy of the files: don't fetch them at the moment you send something.

## I want to use the code

**`@openhousing/updates`** ([packages/updates](packages/updates)) is a TypeScript package. It plans updates and fills in templates. It never sends anything, and it's pure: you pass in the time and what's happened. It's on npm, and depends on exact versions of Housing clocks' two packages.

```bash
npm install @openhousing/updates
```

```ts
import { answer } from "@openhousing/updates";

const result = answer("damp-and-mould", new Date("2027-01-11T10:15:00Z"));
console.log(result.updates[0].label);   // Acknowledge the report, and explain how to keep safe
console.log(result.updates[0].send_by); // 2027-01-11T17:00:00.000Z (5pm that day, London time)
```

`answer()` returns everything the page shows, as plain JSON. For lower-level use:

- `plan()` gives the updates due and their send-by times;
- `render()` fills in a template;
- `deliver()` says when and how to send an update, given a resident's preferences and quiet hours.

### Working on it

You need Node 22 and pnpm.

```bash
pnpm install
pnpm check            # schemas, template checks, types, lint, unit and golden tests, purity
pnpm build            # the package builds
pnpm pack:check       # the package as npm would publish it, installed and run through every golden test
pnpm exec playwright install chromium
pnpm check:site       # builds the page and /v1/ files, then accessibility, phone widths and browser tests
pnpm site:serve       # serves _site/ at http://localhost:4173
```

`pnpm data:build` recompiles `packages/updates/data/` after you change any YAML.

- The plans are in [`plans/`](plans/), the wording in [`templates/`](templates/) and [`content/`](content/), and the delivery rules in [`delivery-rules.yaml`](delivery-rules.yaml), all checked against [`schema/`](schema/).
- [How to add an update](docs/how-to-add-an-update.md) explains how a change in the law, guidance or good practice becomes a reviewed update.
- [The writing guide](docs/writing-guide.md) explains how the wording is written.
- [CONTRIBUTING.md](CONTRIBUTING.md) explains how to take part, and [GOVERNANCE.md](GOVERNANCE.md) how decisions are made.
- [docs/decisions.md](docs/decisions.md) records the choices made where the law or the spec was silent, and [docs/sources.md](docs/sources.md) what each source says.

## We need reviewers

People will rely on these updates, so we want them checked by the people who know best.

- **A housing lawyer** to check the updates marked `law` against the Hazards in Social Housing regulations and the government's guidance: whether each one is really required, and whether the wording says what the law needs. There are 9.
- **A residents' panel,** such as a tenant panel at a willing housing association, to read the wording from a resident's point of view: is it clear, kind and useful, and does it say what you'd want to know?
- **Someone qualified in health,** such as an environmental health officer, to check the advice on keeping safe.

A review is recorded against each update, with who did it and when, and the page then says so. If you can help, [tell us in a GitHub issue](https://github.com/openhousing-uk/housing-updates/issues/new?template=review.yml).

## Licences

- **Code** (everything in `packages/*/src`, `scripts`, `site` and the tests' code) is under the [Apache License 2.0](LICENSE).
- **Plans, templates, content, delivery rules, golden tests, schemas and the page's text** (and the compiled data and `/v1/` files) are under [Creative Commons Attribution 4.0](LICENSE-DATA). Please credit *Housing updates, Open Housing*.

Some wording is adapted from GOV.UK guidance under the Open Government Licence v3.0; each template or content file that does so says so. The Open Housing style sheet (`site/openhousing.css`) comes from the Open Housing homepage under the MIT licence, the fonts under the SIL Open Font License, and the logo under CC BY 4.0.
