// The page: golden test cases through share links, adding events by hand,
// keyboard use, and that nothing leaves the browser.
import { expect, test } from "@playwright/test";
import { londonClock, londonDate } from "@openhousing/clocks";
import { loadAll, loadGoldenTests, type GoldenCase } from "../../scripts/lib/data.js";

const { plans } = loadAll();
const cases = loadGoldenTests(plans).files.flatMap((f) => f.doc.cases);
const local = (iso: string) => `${londonDate(new Date(iso))}T${londonClock(new Date(iso))}`;
const whole = (iso: string) => new Date(iso).getSeconds() === 0 && new Date(iso).getMilliseconds() === 0;
// Every case whose times are whole minutes (the page takes minutes).
const sample = cases.filter((c) => whole(c.started) && c.events.every((e) => whole(e.at) && (!e.appointment_at || whole(e.appointment_at))));

function link(c: GoldenCase): string {
  const p = new URLSearchParams({ situation: c.situation, reported: local(c.started) });
  if (c.hazard) p.set("hazard", c.hazard);
  if (c.landlord) p.set("landlord", c.landlord);
  for (const e of c.events) {
    const parts = [e.event, local(e.at)];
    if (e.appointment_at) parts.push(`visit=${local(e.appointment_at)}`);
    if (e.clock) parts.push(`clock=${e.clock}`);
    if (e.until) parts.push(`until=${e.until}`);
    if (e.all_work_done) parts.push("all=yes");
    p.append("event", parts.join(","));
  }
  return `./?${p.toString()}`;
}

test("most golden cases can be shown with a link", () => {
  expect(sample.length).toBeGreaterThan(cases.length * 0.8);
});

for (const c of sample) {
  test(`golden: ${c.name}`, async ({ page }) => {
    await page.goto(link(c));
    if (c.expect_not_covered) {
      await expect(page.locator("#result-h")).toHaveAttribute("data-covered", "false");
      return;
    }
    await expect(page.locator("#result-h")).toHaveAttribute("data-covered", "true");
    const got = await page.locator('#timeline li[data-kind="update"]').evaluateAll((els) => els.map((e) => `${e.getAttribute("data-update")} ${e.getAttribute("data-send-by")}`));
    expect(got, c.why).toEqual(c.expect!.map((x) => `${x.update} ${new Date(x.send_by).toISOString()}`));
    for (const id of c.expect_not_needed ?? []) await expect(page.locator(`[data-not-needed="${id}"]`)).toBeVisible();
  });
}

test("adding events by hand turns later updates into dates", async ({ page }) => {
  await page.goto("./?situation=damp-and-mould&reported=2027-02-01T10:00");
  await page.getByText("What’s happened since? (optional)").click();
  await page.getByRole("button", { name: "Add something that happened" }).click();
  const first = page.locator("fieldset.event").first();
  await expect(first.getByLabel("What happened?")).toBeFocused();
  await first.getByLabel("What happened?").selectOption("inspection_booked");
  await first.getByLabel("Date", { exact: true }).fill("2027-02-02");
  await first.getByLabel("Time", { exact: true }).fill("11:00");
  await first.getByLabel("Visit date").fill("2027-02-04");
  await first.getByLabel("Visit time").fill("09:00");
  await page.getByRole("button", { name: "Show the updates" }).click();
  await expect(page.locator('#timeline li[data-update="awaab.appointment.reminder"][data-kind="update"]')).toHaveAttribute("data-send-by", "2027-02-03T17:00:00.000Z");
  await expect(page.locator("#share-link")).toHaveValue(/event=inspection_booked%2C2027-02-02T11%3A00%2Cvisit%3D2027-02-04T09%3A00/);

  // A deadline at risk needs to say which deadline.
  await page.getByRole("button", { name: "Add something that happened" }).click();
  const second = page.locator("fieldset.event").nth(1);
  await second.getByLabel("What happened?").selectOption("clock_at_risk");
  await second.getByLabel("Date", { exact: true }).fill("2027-02-08");
  await second.getByLabel("Time", { exact: true }).fill("10:00");
  await page.getByRole("button", { name: "Show the updates" }).click();
  await expect(page.locator("#events-error")).toHaveText("Choose which deadline event 2 is about.");
  await expect(second.getByLabel("Which deadline?")).toBeFocused();
  await second.getByLabel("Which deadline?").selectOption("awaab.significant.investigate");
  await page.getByRole("button", { name: "Show the updates" }).click();
  await expect(page.locator('#timeline li[data-update="awaab.significant.running_late"][data-kind="update"]')).toHaveAttribute("data-send-by", "2027-02-08T17:00:00.000Z");

  await second.getByRole("button", { name: "Remove event 2" }).click();
  await expect(page.locator("fieldset.event")).toHaveCount(1);
});

test("says it isn't legal advice, and that nothing is reviewed yet", async ({ page }) => {
  await page.goto("./?situation=stage-1-complaint&reported=2027-03-01T11:00");
  await expect(page.locator("#result")).toContainText("This isn’t legal advice.");
  await expect(page.locator("#result")).toContainText("haven’t yet been reviewed by a lawyer or a residents’ panel");
  await expect(page.locator("#announce")).toHaveAttribute("aria-live", "polite");
  await expect(page.locator("#announce")).toContainText("First: Acknowledge");
});

test("basis labels are written out, not colour alone", async ({ page }) => {
  await page.goto("./?situation=damp-and-mould&reported=2027-01-11T10:15");
  const labels = await page.locator("#timeline .tag").allTextContents();
  expect(new Set(labels)).toEqual(new Set(["Law", "Guidance", "Good practice", "Housing clocks"]));
});

test("works with a keyboard alone", async ({ page }) => {
  await page.goto("./");
  await page.keyboard.press("Tab"); // skip link
  await page.keyboard.press("Tab"); // Open Housing
  for (let i = 0; i < 4; i++) await page.keyboard.press("Tab"); // site links
  await page.keyboard.press("Tab");
  await expect(page.getByLabel("I’m staff")).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByLabel("What happened?", { exact: true })).toBeFocused();
  // Tab on to the button. (Enter on a select opens it on some systems, so press Enter on the button.)
  const show = page.getByRole("button", { name: "Show the updates" });
  const tabToShow = async () => {
    for (let i = 0; i < 14 && !(await show.evaluate((b) => b === document.activeElement)); i++) await page.keyboard.press("Tab");
    await expect(show).toBeFocused();
  };
  await tabToShow();
  // Pressing it with nothing chosen says what's missing, and moves focus there.
  await page.keyboard.press("Enter");
  await expect(page.locator("#situation-error")).toHaveText("Choose what happened.");
  await expect(page.getByLabel("What happened?", { exact: true })).toBeFocused();
  await page.getByLabel("What happened?", { exact: true }).selectOption("stage-1-complaint");
  await page.keyboard.press("Tab");
  await expect(page.getByLabel("Date", { exact: true })).toBeFocused();
  await tabToShow();
  await page.keyboard.press("Enter");
  await expect(page.locator("#result-h")).toBeFocused();
  // Open an update's wording from the keyboard.
  const summary = page.locator('#timeline li[data-update="complaint.stage1.acknowledge"] summary');
  await summary.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator('#timeline li[data-update="complaint.stage1.acknowledge"] details')).toHaveAttribute("open", "");
});

test("asks for the type of hazard and landlord only when they matter", async ({ page }) => {
  await page.goto("./");
  await page.getByLabel("What happened?", { exact: true }).selectOption("stage-1-complaint");
  await expect(page.locator("#hazard-field")).toBeHidden();
  await page.getByLabel("What happened?", { exact: true }).selectOption("significant-hazard");
  await page.getByRole("button", { name: "Show the updates" }).click();
  await expect(page.locator("#hazard-error")).toHaveText("Choose the type of hazard.");
  await expect(page.getByLabel("What type of hazard is it?")).toBeFocused();
  await page.getByLabel("What happened?", { exact: true }).selectOption("stairs-information-request");
  await expect(page.locator("#landlord-field")).toBeVisible();
});

test("sends nothing anywhere: no requests after the page loads", async ({ page }) => {
  const requests: string[] = [];
  await page.goto("./");
  page.on("request", (r) => requests.push(r.url()));
  await page.getByLabel("What happened?", { exact: true }).selectOption("damp-and-mould");
  await page.getByRole("button", { name: "Show the updates" }).click();
  await expect(page.locator("#result-h")).toBeVisible();
  await page.locator("#timeline details summary").first().click();
  expect(requests).toEqual([]);
});
