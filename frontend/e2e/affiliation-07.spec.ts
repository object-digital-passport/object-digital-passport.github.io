import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.route(/^https?:\/\/(?!127\.0\.0\.1(?::|\/)).*/, route => route.abort());
});

test("the manage form stays hidden until a wallet is connected, and the note denies endorsement", async ({ page }) => {
  await page.goto("/affiliation-07.html");
  await expect(page.locator("#manage")).toBeHidden();
  await expect(page.getByText("It is not an endorsement")).toBeVisible();
});

test("lookup rejects personal and malformed IDs without reading the chain", async ({ page }) => {
  await page.goto("/affiliation-07.html");
  for (const bad of ["C-123-456-789-012", "nonsense"]) {
    await page.locator("#profileId").fill(bad);
    await page.getByRole("button", { name: "Show affiliation" }).click();
    await expect(page.locator("#lookupResult")).toContainText("Enter a brand, expert or museum profile ID");
  }
});

test("an unreadable registry is reported plainly and editing the ID clears it", async ({ page }) => {
  await page.goto("/affiliation-07.html");
  await page.locator("#profileId").fill("B-123-456-789-012");
  await page.getByRole("button", { name: "Show affiliation" }).click();
  await expect(page.locator("#lookupResult")).toContainText("Could not read the registry");
  await page.locator("#profileId").fill("B-123-456-789-013");
  await expect(page.locator("#lookupResult")).toBeEmpty();
});
