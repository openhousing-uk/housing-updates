# Housing updates: notes for Claude Code

Read `SPEC.md` first, then `docs/decisions.md`, `docs/writing-guide.md` and `docs/sources.md`.

## What this is

An Open Housing project (github.com/openhousing-uk). It sets out what a social landlord in England should tell a resident, when, and in what words, while a repair, hazard, complaint or information request is under way. It's the companion to Housing clocks (github.com/openhousing-uk/housing-clocks), which says when something is due. It has update plans and templates as data, a pure TypeScript planner, and (from milestone 3) a static page at updates.openhousing.org.uk.

## Rules you must follow

- **Never state that the law requires something unless a source says so.** If you're not sure whether something is law, guidance or good practice, mark it as the weaker one and add it to "Questions for Richard" in `docs/decisions.md`.
- **Never change a deadline here.** Deadlines come from Housing clocks (`@openhousing/clocks`, pinned at a tag in `vendor/housing-clocks`). If one looks wrong, raise it there.
- **Plans and wording are data, not code.** No wording, timing, date or duration in package code.
- **Good-practice timings** are few, and labelled Open Housing's suggestion unless the Housing Ombudsman or the government published them.
- **Golden test answers are worked out by hand, not by running the planner.** Explain each one in its `why` field.
- **The planner is pure:** no network, file access or `Date.now()` inside calculations. Time, events and bank holidays are passed in.
- **London time.** Use the helpers from `@openhousing/clocks`. Never use the machine's time zone.
- **No personal data, ever.** Not in tests, examples, placeholders or issues.
- **Templates follow `docs/writing-guide.md`:** plain English, "we" and "you", no blame, no jargon, no legal threats, dates in full.
- **How-to-keep-safe wording** comes only from published health or government guidance, with the source recorded, and is marked `needs_review: health`.
- **Reviews stay empty** until a named reviewer has done one. Don't fill them in.
- **Don't use Lee Reevell's Agentic-Housing research** until Richard says so.
- **Work one milestone at a time,** and stop at the end of each one with a summary.
- **Don't push, publish to npm or change GitHub settings.** Richard does those.

## Checks

Before saying a milestone is done, run `pnpm check` (schemas and cross-checks, template checks, typecheck, lint, unit tests, golden tests, the dependency and purity check) and `pnpm build`. All must pass. After changing YAML, run `pnpm data:build`.
