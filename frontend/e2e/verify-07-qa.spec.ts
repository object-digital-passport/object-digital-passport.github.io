import { test, expect, Page } from "@playwright/test";
const ID = "ODP-2026-09-000000027";
const offline = (page: Page) => page.route(/^https?:\/\/(?!127\.0\.0\.1(?::|\/)).*/, r => r.abort());
async function prepare(page: Page, reader?: string) {
  await page.route("**/ethers@5.7.2/**", r => r.abort());
  await page.addInitScript(() => { localStorage.setItem("odp_locale", "en"); (window as any).ethers = { providers: { JsonRpcProvider: class {} } }; });
  if (reader) await page.route("**/backend/js/odp-v07-reader.js", r => r.fulfill({ contentType: "application/javascript", body: `window.ODPV07Reader={open:async()=>(${reader})};` }));
}
const revert = (code: number | null) => `async()=>{const e=new Error('revert');e.code='CALL_EXCEPTION';${code === null ? "e.data='0x';" : `e.errorName='EC';e.errorArgs=[${code}];`}throw e;}`;

test("D2: a missing profile is its own state, a failed read is an error (EN+RU)", async ({ page }) => {
  await prepare(page, `{readProfileById:${revert(2)}}`);
  await page.goto("/verify-07.html");
  await page.getByLabel("Profile ID").fill("B-123-456-789-012");
  await page.getByRole("button", { name: "Check profile" }).click();
  await expect(page.locator("#profile-result")).toHaveText("No ODP 0.7 profile with this ID was found in the approved registry.");
  await page.locator("#language").selectOption("ru");
  await expect(page.locator("#profile-result")).toHaveText("Профиль с таким номером не найден в утверждённом реестре ODP 0.7.");
});

test("D2: an undecodable profile revert stays an error", async ({ page }) => {
  await prepare(page, `{readProfileById:${revert(null)}}`);
  await page.goto("/verify-07.html");
  await page.getByLabel("Profile ID").fill("B-123-456-789-012");
  await page.getByRole("button", { name: "Check profile" }).click();
  await expect(page.locator("#profile-result")).toContainText("could not be read");
});

test("D3: language options are named by their visible text", async ({ page }) => {
  await offline(page); await page.addInitScript(() => localStorage.setItem("odp_locale", "en"));
  await page.goto("/verify-07.html");
  const bad = await page.locator("#language option").evaluateAll(os => os.filter(o => o.getAttribute("aria-label") !== null && o.getAttribute("aria-label") !== o.textContent).map(o => o.textContent));
  expect(bad).toEqual([]);
  expect(await page.locator("#language option").count()).toBeGreaterThan(1);
});

test("D4: the text field border has at least 3:1 contrast with its surroundings", async ({ page }) => {
  await offline(page); await page.goto("/verify-07.html");
  const ratio = await page.evaluate(() => {
    const lum = (css: string) => { const [r, g, b] = (css.match(/[\d.]+/g) || []).slice(0, 3).map(Number).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
    const input = getComputedStyle(document.getElementById("passport-id")!), card = getComputedStyle(document.querySelector(".card")!);
    const [a, b] = [lum(input.borderTopColor), lum(card.backgroundColor)].sort((x, y) => y - x);
    return (a + .05) / (b + .05);
  });
  expect(ratio).toBeGreaterThanOrEqual(3);
});

test("D5: a unit index above the maximum shows the page message", async ({ page }) => {
  await offline(page); await page.addInitScript(() => localStorage.setItem("odp_locale", "en"));
  await page.goto("/verify-07.html");
  await page.getByLabel("Passport ID").fill(ID);
  await page.getByLabel(/Unit index/).fill("2000000");
  await page.getByRole("button", { name: "Check registration" }).click();
  await expect(page.locator("#result")).toHaveText("Enter a unit index from 0 to 1048575.");
  await expect(page.getByLabel(/Unit index/)).toHaveAttribute("aria-invalid", "true");
});

test("D5: an incomplete number such as 1e is rejected, not treated as an omitted unit", async ({ page }) => {
  await offline(page); await page.addInitScript(() => localStorage.setItem("odp_locale", "en"));
  await page.goto("/verify-07.html");
  await page.getByLabel("Passport ID").fill(ID);
  await page.getByLabel(/Unit index/).pressSequentially("1e");
  await page.getByRole("button", { name: "Check registration" }).click();
  await expect(page.locator("#result")).toHaveText("Enter a unit index from 0 to 1048575.");
});

test("D7: the copy status follows a language change", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]).catch(() => {});
  await offline(page); await page.addInitScript(() => { localStorage.setItem("odp_locale", "en"); Object.defineProperty(navigator, "clipboard", { value: { writeText: async () => {} }, configurable: true }); });
  await page.goto("/verify-07.html");
  await page.getByRole("button", { name: "Copy" }).click();
  await expect(page.locator("#copy-status")).toHaveText("Copied");
  await page.locator("#language").selectOption("ru");
  await expect(page.locator("#copy-status")).toHaveText("Скопировано");
});

test.describe("D8 dates name their time zone", () => {
  test.use({ timezoneId: "UTC", locale: "en-US" });
  test("withdrawal deadline", async ({ page }) => {
    await prepare(page, `{readPassport:async id=>({header:{passportId:id,title:'T',authorName:'A',creatorId:'C-1'},classification:{revoked:false,editionModel:1},media:{anchorTypesMask:0},release:{revocationDeadline:1700000000,printFinalizedAt:0},blockNumber:1,registry:'x',chainId:137})}`);
    await page.goto("/verify-07.html");
    await page.getByLabel("Passport ID").fill(ID);
    await page.getByRole("button", { name: "Check registration" }).click();
    await expect(page.locator("#result")).toContainText(/Withdrawal deadline: .*UTC/);
  });
});

test("D8: the file-check label is separated from the hint above", async ({ page }) => {
  await offline(page); await page.goto("/verify-07.html");
  const gap = await page.evaluate(() => { const l = document.querySelector('label[for="check-file"]')!.getBoundingClientRect(), h = document.getElementById("file-check-hint")!.getBoundingClientRect(); return l.top - h.bottom; });
  expect(gap).toBeGreaterThanOrEqual(8);
});

for (const [locale, needle, label] of [["en", /Only the ODP 0\.6 registry was searched/, "Check this ID as an ODP 0.7 passport"], ["ru", /Искали только в реестре ODP 0\.6/, "Проверить этот ID как паспорт ODP 0.7"]] as const)
  test(`D1: the legacy not-found card names the ODP 0.6 registry and links back (${locale})`, async ({ page }) => {
    await offline(page); await page.addInitScript(l => localStorage.setItem("odp_locale", l), locale);
    await page.goto("/verify.html");
    await page.evaluate(() => sessionStorage.setItem("odp_site_trust_disclosure_ok", "1")).catch(() => {});
    await page.waitForFunction(() => (window as any).odpT && (window as any).odpT("verify.result.notRegisteredLabel") !== "verify.result.notRegisteredLabel");
    await page.evaluate(id => (window as any).renderInvalid(id), ID);
    const card = page.locator("#result");
    await expect(card).toContainText(needle);
    await expect(card).not.toContainText(/does not exist in the registry|Этого ID нет в реестре/);
    await expect(card.getByRole("link", { name: label })).toHaveAttribute("href", "verify-07.html?id=" + ID);
    await expect(card.locator(".status-bar")).toHaveClass(/unverif/);
  });

test("D1: the legacy not-found card stays registry-neutral when another registry is configured", async ({ page }) => {
  await offline(page); await page.addInitScript(() => { localStorage.setItem("odp_locale", "en"); sessionStorage.setItem("odp_site_trust_disclosure_ok", "1"); });
  await page.goto("/verify.html");
  await page.waitForFunction(() => (window as any).odpT && (window as any).odpT("verify.result.notRegisteredLabelNeutral") !== "verify.result.notRegisteredLabelNeutral");
  await page.evaluate(id => { (0, eval)("NET").contract = "0x0000000000000000000000000000000000000001"; (window as any).renderInvalid(id); }, ID);
  await expect(page.locator("#result")).toContainText("Only the registry configured for this page was searched");
  await expect(page.locator("#result")).not.toContainText("ODP 0.6 registry");
  await expect(page.locator("#result").getByRole("link", { name: "Check this ID as an ODP 0.7 passport" })).toBeVisible();
});
