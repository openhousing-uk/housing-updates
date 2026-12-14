# Governance

Housing updates is a small, open project. Landlords may copy its wording and residents may rely on what it says they should hear, so these rules aim to keep it accurate, fair and trustworthy as more people contribute.

## Roles

- **Stewards** set the project's direction, review changes, merge them and publish releases. They're the `stewards` team in the [Open Housing organisation](https://github.com/openhousing-uk) on GitHub. Where this document says "maintainers", it means the stewards.
- **Contributors** are anyone who suggests, checks, discusses or edits.
- **Legal reviewers** are qualified people (solicitors, barristers or others with the right expertise) who check updates against their sources. A review is recorded in the update version's `review.legal` field: who (name, qualification and organisation) and when.
- **Residents' panels** read the wording from a resident's point of view. A review is recorded in `review.residents`: the panel's name and when.
- **Health reviewers** are qualified people, such as environmental health officers, who check the advice on keeping safe. Until one has, that advice stays marked `needs_review: health`.
- **Organisation owners** manage the GitHub organisation. There should always be at least two.

The project was started by Richard Sage, who is its first steward.

## Stewards

Stewards should come from across the sector: landlords, residents and advocates, suppliers, and people with legal, data or accessibility knowledge. No single organisation should make up most of the stewards. To become one, contribute for a while, then ask or be invited. The stewards agree new stewards between them. Stewards who are inactive for six months are thanked and moved to an emeritus list, and can come back at any time.

## How decisions are made

| Change | How it's decided |
|---|---|
| Typos, code tidying, accessibility fixes | Any steward can merge after review |
| A source's link or paragraph, with no change of meaning | Any steward can merge after review |
| **A change to a `law` or `guidance` update:** a new update, a new version, its basis, timing, trigger or what it must say | Approved by a steward, open for comment for at least 7 days (less only if the law starts sooner), with a note of who checked it against the source |
| **A change to wording:** a template, shared content or a resident label | Approved by a steward. Before version 1.0, with a note of who read it from a resident's point of view |
| A change to a `good_practice` update or a good-practice timing | Approved by a steward, open for comment for at least 7 days |
| Advice on keeping safe | Approved by a steward, from published health or government guidance only, and marked `needs_review: health` until a health reviewer has checked it |
| A change to the `/v1/` format, or anything breaking it | Proposed in an issue first, open for at least 30 days, then decided by the stewards. A breaking change means a new `/v2/` |

**Before version 1.0, every change to a `law` or `guidance` update needs a note of who checked it against the source, and every change to wording a note of who read it from a resident's point of view,** in the pull request, even when that's the author. Version 1.0 should mark the point where every `law` update has had a legal review and the wording has been reviewed by a residents' panel.

Stewards aim for consensus. When views differ, the deciding questions are: *is this what the law or guidance actually asks, as a court or the Ombudsman would read it?* and *would a resident understand it, and be treated with respect?* Where the law is unclear, the project marks the item as the weaker basis, says so in plain words, and records the choice in `docs/decisions.md`.

## What the project won't do

- Send messages, store cases, or keep any record of residents or what people enter.
- Set or change deadlines. Those come from Housing clocks.
- Add updates from drafts, consultations or announcements as `law` or `guidance`. They need published law, a final Code or final guidance, with a confirmed start date.
- Use wording that blames, threatens or talks down to residents.
- Give legal advice. Every timeline says so.
- Promote a product or supplier.

## Versions and releases

The project uses [semantic versioning](https://semver.org/). One version covers the plans, templates, the package and the `/v1/` files:

- **Patch** (0.1.**1**): wording that doesn't change what an update says, sources' links, and code fixes
- **Minor** (0.**2**.0): updates, versions, templates, placeholders or fields added, any change to a send-by time or basis, and moving to a new Housing clocks version
- **Major** (**1**.0.0): version 1.0, once every `law` update has been legally reviewed and the wording reviewed by a residents' panel; after that, only a breaking change to the package

The `/v1/` files keep their own promise whatever the version number: fields are added, never renamed, removed or changed in meaning. A breaking change to them is a new `/v2/`, with `/v1/` kept for at least 12 months and the change announced in the changelog.

### Publishing a release

1. Update `version` in `package.json` and `packages/updates/package.json`.
2. Move the "Unreleased" notes in `CHANGELOG.md` under the new version and date. Say which updates and send-by times changed, so people checking their own systems know to run the golden tests again.
3. Merge to `main`. The page and `/v1/` files are published automatically.
4. Create a GitHub release with a tag such as `v0.1.1`. Two workflows run:
   - **Attach the published files** checks the tag matches the version and attaches the `/v1/` files to the release.
   - **Publish the package to npm** checks everything again and stages `@openhousing/updates` on npm, with provenance. If the `npm` environment asks for approval, a steward approves it in the Actions tab.
5. A maintainer of the `openhousing` organisation on npm approves the staged version at npmjs.com under **Staged Packages**, with two-factor authentication. Only then is it published.

Nobody publishes to npm by hand. The workflow signs in to npm with trusted publishing, so no npm token is kept, and a person approves every version with two-factor authentication. To run the workflow again for a tag (for example after fixing it), use **Run workflow** in the Actions tab and give the tag: there's no need to delete the release.

A new version of Housing clocks arrives through its own pull request, which changes the exact version in `package.json` and `packages/updates/package.json`. If any send-by time changes, the changelog says so.

## Protecting the main branch

Every change reaches `main` through a pull request that:
- is approved by at least one steward who isn't its author
- passes the automatic checks (the **Checks** workflow: schemas, template checks, types, lint, unit and golden tests, purity, and the page's accessibility and browser tests)

Nobody can force-push to `main`. Organisation owners can bypass these rules in an emergency, such as to fix wrong advice that's live, and should say why in the pull request.

## Accounts and the domain

`updates.openhousing.org.uk` is part of the `openhousing.org.uk` domain, held for the Open Housing project as described in the operating model's governance.
