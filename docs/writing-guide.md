# Writing guide

How we write the templates in `templates/` and the shared wording in `content/`. Every template follows this guide, and `pnpm templates:check` checks the parts a computer can.

The person reading may be worried, unwell, angry, tired or reading in their second language. They may have waited a long time already. Write so they can understand it in one read, on a phone screen, and know what to do next.

## Every update says four things

1. **What's happening.** "We've looked into the damp and mould you told us about."
2. **What happens next.** "We'll fix the cause of the damp."
3. **When.** "We'll start on Monday 25 January 2027."
4. **Who to contact.** "Call us on {{contact_phone}} or go to {{contact_url}}."

If one of these doesn't apply, leave it out on purpose, not by accident.

## Voice

- **Use "we" and "you".** "We will visit", not "the landlord will attend". "You", not "the tenant" or "the customer".
- **Be kind and specific.** Say sorry when we're late or got something wrong. Don't say sorry for things that aren't our fault, and don't apologise for the law.
- **No blame.** Never suggest damp and mould is caused by how someone lives. The government's health guidance says blaming "lifestyle" is unreasonable. Advice on ventilation and heating is offered as help while we fix the cause, never instead of fixing it.
- **No legal threats.** Don't mention tenancy breaches, court, costs or injunctions. If access is a problem, explain why we need to get in and make it easy to rebook.
- **No jargon.** Not "HHSRS", "Category 1", "void", "decant", "stock", "remediation", "works order", "operative", "escalate", "per", "via", "in due course". Say "hazard", "move you somewhere else for now", "the work", "the repair worker", "ask us to look at it again".
- **Name the law only when it helps.** "Awaab's Law means we must…" is helpful. Regulation numbers are not: they belong in the plan's sources, not in a letter.

## Sentences and layout

- **One idea per sentence.** Aim for 15 words or fewer. 25 is the most.
- **Short paragraphs.** One to three sentences.
- **Headings in long letters.** Use the questions a resident would ask: "What we found", "What happens next", "How to keep safe until then".
- **Lists for things to do.** Start each item with a verb: "Open a window…", "Wipe away…".
- **Active voice.** "We'll fix it", not "it will be fixed".
- **Plain numbers.** "3 working days", not "three (3) working days".

## Dates and times

- Write dates out in full, with the day: **Monday 25 January 2027**. Placeholders such as `{{due_date}}` expect this form.
- Times in the 12-hour clock, with "am" and "pm" and no ":00": **9am**, **5:30pm**. Use "midday" and "midnight".
- Time windows: **between 8am and 1pm**.
- Never "within 3 working days" on its own when we know the date. Give the date.

## Short form (text message)

- At most 300 characters with the placeholders filled in at their usual length. The check uses the examples in `content/placeholders.yaml`.
- Start with who it's from: "{{landlord_name}}:".
- Include the reference, so the resident can tell it's real: "Ref {{reference}}".
- **No links except `{{contact_url}}`,** the landlord's own named web address. Never a shortened link. Never ask for a password, bank details or a payment by text.
- Don't put details of someone's health, or the findings of an investigation, in a text. Say a letter or email is on its way.

## Full form (letter or email)

- A subject line that says what it's about and gives the reference: "Your damp and mould report: what we found (ref {{reference}})".
- Start with what's happened. Don't start with "We are writing to inform you".
- End with who to contact, and how to complain if they're unhappy.
- Shared wording (how to keep safe, how to complain, how to contact the Housing Ombudsman) is included from `content/` with `{{> name}}`, so it's written once.

## Resident explainer

One or two sentences, for the resident view of the page, in the form "Your landlord should…". It says what they should get and when, so they can tell if something's missing.

## Placeholders

- Use only the placeholders listed in `content/placeholders.yaml`. Each one says what goes in it and gives a typical example.
- A placeholder holds a fact (a date, a name, a description), not a sentence of policy. If the wording is the same for everyone, write it in the template.
- Never invent a value. If a landlord doesn't fill one in, the renderer (milestone 2) reports it as missing.

## Marking what the law or guidance requires

A plan's `must_include` lists what each update has to say. In the full form, put a marker just before the sentence that says it:

```
{# must: new_timescale #}We now expect to reply by {{due_date}}.
```

Markers are removed when a template is filled in. `pnpm templates:check` fails if a `must_include` item has no marker.

## Health and safety wording

How-to-keep-safe wording comes only from published health or government guidance, with the source recorded in `content/`. It's marked `needs_review: health` until someone qualified has checked it. Don't add tips of your own.

## Reading level

Every form of every template, filled in with the example values, must score at least **60** on the Flesch reading ease scale (see `docs/decisions.md`). If a template fails, shorten sentences and use shorter words. Don't game the score.
