# @openhousing/updates

What a social landlord in England should tell a resident, when, and in what words, while a repair, hazard, complaint or information request is under way. It covers Awaab's Law, the Housing Ombudsman's Complaint Handling Code and STAIRs.

It's part of [Housing updates](https://github.com/openhousing-uk/housing-updates), an Open Housing project. The [page at updates.openhousing.org.uk](https://updates.openhousing.org.uk/) uses this package to get every answer it shows. Deadlines come from [`@openhousing/clocks`](https://www.npmjs.com/package/@openhousing/clocks), so the two never disagree.

**This isn't legal advice, and no update or template has yet been reviewed.** Each answer says which updates the law requires, and which are guidance or good practice.

## Install

```bash
npm install @openhousing/updates
```

You need Node 22 or later. It depends only on `@openhousing/clocks` and `@openhousing/legal-rules`, at exact versions.

## Use

```ts
import { answer } from "@openhousing/updates";

const result = answer("damp-and-mould", new Date("2027-01-11T10:15:00Z"));
console.log(result.updates[0].label);   // Acknowledge the report, and explain how to keep safe
console.log(result.updates[0].send_by); // 2027-01-11T17:00:00.000Z (5pm that day, London time)
```

`answer()` returns everything the page shows, as plain JSON. For lower-level use:

- `plan()` gives the updates due and their send-by times
- `render()` fills in a template
- `deliver()` says when and how to send an update, given a resident's preferences and quiet hours

The package never sends or stores anything, and it's pure: it reads no clock, files or network. You pass in the time and what's happened. `render()` gives back the filled-in text, and your own system sends it.

## Check your own system

The [golden test cases](https://github.com/openhousing-uk/housing-updates/tree/main/tests/golden) were worked out by hand, each with its working. Run them against your own system as well as this package.

## Licence

Code: Apache License 2.0. The plans, templates and other data in `data/` are under [Creative Commons Attribution 4.0](https://creativecommons.org/licenses/by/4.0/) (CC BY 4.0): credit "Housing updates, Open Housing". Some wording is adapted from GOV.UK guidance under the Open Government Licence v3.0, and each template that does so says so. Both licences are included.
