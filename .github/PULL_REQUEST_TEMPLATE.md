## What does this change?

<!-- e.g. Adds an update telling the tenant when supplementary work is booked -->

## Why?

<!-- Link to the issue: Closes #... -->

## If it changes a `law` or `guidance` update

- **Source checked:** <!-- title, link and paragraph -->
- **Checked against the source by:** <!-- name, and the date. Required before version 1.0 -->

## If it changes wording

- **Read from a resident's point of view by:** <!-- name, and the date. Required before version 1.0 -->

- [ ] Nothing is called a legal duty unless a source says so; anything unsure is marked as the weaker basis and raised in `docs/decisions.md`
- [ ] No deadline was changed here (deadlines come from Housing clocks)
- [ ] A change in meaning is a new update version with a future `effective_from`
- [ ] New or changed send-by times have golden tests worked out by hand, with the working in `why`
- [ ] Wording follows `docs/writing-guide.md`
- [ ] No update id, situation id or published field was renamed or removed
- [ ] No personal data anywhere, including in examples

## Checks

- [ ] `pnpm check` passes (or the automatic check on this pull request is green)
