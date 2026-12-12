// The five user journeys in SPEC.md, end to end. The people are made up. The
// browser runs in New York time, to prove the page works in London time
// whatever the device's own time zone.
import { expect, test, type Page } from "@playwright/test";

test.use({ permissions: ["clipboard-read", "clipboard-write"] });

async function choose(page: Page, situation: string, date: string, time: string) {
  await page.getByLabel("What happened?", { exact: true }).selectOption(situation);
  await page.getByLabel("Date", { exact: true }).fill(date);
  await page.getByLabel("Time", { exact: true }).fill(time);
  await page.getByRole("button", { name: "Show the updates" }).click();
}

const item = (page: Page, id: string) => page.locator(`#timeline li[data-update="${id}"]`);

test("1. A repairs manager rewrites the damp and mould letters", async ({ page }) => {
  await page.goto("./");
  await choose(page, "damp-and-mould", "2027-01-11", "10:15");
  await expect(page.locator("#result-h")).toBeFocused();

  // Today, by 5pm: the acknowledgement, good practice.
  const ack = item(page, "awaab.significant.acknowledge");
  await expect(ack).toHaveAttribute("data-send-by", "2027-01-11T17:00:00.000Z");
  await expect(ack).toContainText("Monday 11 January 2027 at 5:00pm");
  await expect(ack.locator(".tag").first()).toHaveText("Good practice");

  // When the inspection is booked.
  await expect(item(page, "awaab.significant.inspection_booked")).toContainText("When the inspection is booked");

  // The investigation deadline, from Housing clocks, with a link to the calculation.
  const deadline = page.locator('#timeline li[data-rule="awaab.significant.investigate"]');
  await expect(deadline).toHaveAttribute("data-send-by", "2027-01-25T23:59:59.999Z");
  await expect(deadline).toContainText("Monday 25 January 2027 at 11:59pm");
  await expect(deadline.getByRole("link", { name: "See how it’s worked out on Housing clocks" }))
    .toHaveAttribute("href", "https://clocks.openhousing.org.uk/?situation=damp-and-mould&reported=2027-01-11T10%3A15");

  // The written summary: within 3 working days, the law, in writing.
  const summary = item(page, "awaab.significant.written_summary");
  await expect(summary).toContainText("When the investigation is finished");
  await expect(summary).toContainText("Within 3 working days");
  await expect(summary.locator(".tag").first()).toHaveText("Law");
  await expect(summary).toContainText("It must be in writing");

  // Safety work booked and done, and running late.
  for (const id of ["awaab.significant.safety_work_booked", "awaab.significant.safety_work_done", "awaab.significant.running_late"]) await expect(item(page, id)).toBeVisible();
  await expect(item(page, "awaab.significant.running_late").locator(".tag").first()).toHaveText("Good practice");

  // She opens the written summary and finds it says when the work will start and how to keep safe.
  await summary.getByText("See the wording and what it must say").click();
  const letter = summary.locator('pre[id$="-full"]').first();
  await expect(letter).toContainText("We aim to start on {{start_date}}");
  await expect(letter).toContainText("{{keep_safe_advice}}");
  await expect(summary.locator(".must")).toContainText("How to keep safe until the work is done");

  // She copies the letter, and shares the link with her team.
  await summary.getByRole("button", { name: "Copy the letter or email" }).first().click();
  await expect(page.locator("#copied")).toHaveText("Letter or email copied.");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain("We aim to start on {{start_date}}");
  await page.getByRole("button", { name: "Copy the link" }).click();
  await expect(page.locator("#copied")).toHaveText("Link copied.");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(/\?situation=damp-and-mould&reported=2027-01-11T10%3A15$/);
});

test("2. A resident and their advocate check what they should hear", async ({ page }) => {
  await page.goto("./");
  await page.getByLabel("I’m a resident").check();
  await choose(page, "damp-and-mould", "2027-01-11", "10:15");
  await expect(page.locator("#result-h")).toHaveText("What you should hear, and when");

  // The wording is for residents.
  await expect(item(page, "awaab.significant.acknowledge").locator("h3")).toHaveText(/^Your landlord should/);
  const deadline = page.locator('#timeline li[data-rule="awaab.significant.investigate"]');
  await expect(deadline).toContainText("Your landlord’s deadline");
  await expect(deadline).toContainText("Monday 25 January 2027 at 11:59pm");
  const summary = item(page, "awaab.significant.written_summary");
  await expect(summary.locator("h3")).toHaveText(/^Your landlord must give you a written summary/);
  await expect(summary).toContainText("Within 3 working days");
  await expect(summary.getByText("See the wording and what it must say")).toHaveCount(0);

  // If you haven't heard: the landlord, then a complaint, then the Ombudsman.
  const box = page.locator(".haven-t");
  await expect(box.getByRole("heading", { name: "If you haven’t heard" })).toBeVisible();
  await expect(box.locator("li").nth(0)).toContainText("Contact your landlord");
  await expect(box.locator("li").nth(1)).toContainText("make a complaint");
  await expect(box.getByRole("link", { name: "Housing Ombudsman" })).toHaveAttribute("href", "https://www.housing-ombudsman.org.uk/");

  // The share link recreates the same view.
  const link = await page.locator("#share-link").inputValue();
  expect(link).toContain("view=resident");
  await page.goto(link);
  await expect(page.getByLabel("I’m a resident")).toBeChecked();
  await expect(page.locator("#result-h")).toHaveText("What you should hear, and when");
  await expect(item(page, "awaab.significant.written_summary")).toBeVisible();
});

test("3. A supplier's developer builds the updates into a system", async ({ page, request }) => {
  await page.goto("api.html");
  for (const f of ["plans.json", "templates.json", "golden-tests.json"]) {
    await expect(page.getByRole("link", { name: `/v1/${f}` })).toHaveAttribute("href", `v1/${f}`);
  }
  const plans = await (await request.get("v1/plans.json")).json() as { updates: { id: string; trigger: { code: string; clock?: string }; send_by: { type: string; clock?: string } }[] };
  const summary = plans.updates.find((u) => u.id === "awaab.significant.written_summary")!;
  // The written summary runs from the end of the investigation, not the booking of the inspection.
  expect(summary.send_by).toMatchObject({ type: "clock", clock: "awaab.significant.summary" });
  const templates = await (await request.get("v1/templates.json")).json() as { about: string; templates: { id: string }[] };
  expect(templates.about).toContain("CC BY 4.0");
  expect(templates.templates.length).toBeGreaterThan(30);
  const golden = await (await request.get("v1/golden-tests.json")).json() as { families: { cases: { events: { event: string }[]; why: string }[] }[] };
  const cases = golden.families.flatMap((f) => f.cases);
  expect(cases.some((c) => c.events.some((e) => e.event === "investigation_concluded"))).toBe(true);
  expect(cases.every((c) => c.why.length > 20)).toBe(true);
  const index = await (await request.get("v1/index.json")).json() as { version: string; housing_clocks: { version: string } };
  expect(index.version).toMatch(/^\d+\.\d+\.\d+/);
  expect(index.housing_clocks.version).toMatch(/^\d+\.\d+\.\d+/);
});

test("4. A complaints officer is running late on a stage 1 complaint", async ({ page }) => {
  await page.goto("./");
  await choose(page, "stage-1-complaint", "2027-03-01", "11:00");
  const extension = item(page, "complaint.stage1.extension");
  await expect(extension.locator("h3")).toHaveText("If you need more time, give the new date and the reason");
  await extension.getByText("See the wording and what it must say").click();
  const must = extension.locator(".must");
  await expect(must).toContainText("The expected new timescale");
  await expect(must).toContainText("The reason");
  await expect(must).toContainText("The Housing Ombudsman’s contact details");
  await expect(extension.getByRole("link", { name: /Complaint Handling Code/ })).toHaveAttribute("href", /housing-ombudsman\.org\.uk/);

  // The short form fits in a text message; the full form is for the email. Sam copies both.
  const count = await extension.locator(".count").first().textContent();
  expect(Number(count!.match(/\d+/)![0])).toBeLessThanOrEqual(300);
  await extension.getByRole("button", { name: "Copy the text message" }).click();
  await expect(page.locator("#copied")).toHaveText("Text message copied.");
  await extension.getByRole("button", { name: "Copy the letter or email" }).click();
  await expect(page.locator("#copied")).toHaveText("Letter or email copied.");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain("Housing Ombudsman");
});

test("5. A small association sets up automatic messages", async ({ page, request }) => {
  await page.goto("api.html");
  await expect(page.getByRole("link", { name: "/v1/templates.csv" }).first()).toBeVisible();
  await expect(page.locator("#automatic + p + ol")).toContainText("no texts or calls between 20:00 and 08:00");
  const csv = await (await request.get("v1/templates.csv")).text();
  const [header, ...rows] = csv.trim().split("\r\n");
  expect(header!.startsWith("template_id,update_id,family,language,form,channels")).toBe(true);
  expect(rows.some((r) => r.includes(",short,") && r.includes("text"))).toBe(true);
  const rules = await (await request.get("v1/delivery-rules.json")).json() as { quiet_hours: { from: string; to: string }; channels: { id: string; written: boolean }[] };
  expect(rules.quiet_hours).toMatchObject({ from: "20:00", to: "08:00" });
  expect(rules.channels.find((c) => c.id === "phone")!.written).toBe(false);
  // She checks a few dates against the page before going live.
  await page.goto("./?situation=damp-and-mould&reported=2027-02-01T10:00&event=inspection_booked,2027-02-02T11:00,visit=2027-02-04T09:00");
  await expect(item(page, "awaab.appointment.reminder")).toHaveAttribute("data-send-by", "2027-02-03T17:00:00.000Z");
});
