import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.route(/^https?:\/\/(?!127\.0\.0\.1(?::|\/)).*/, route => route.abort());
});

test("the record form stays hidden until a wallet is connected", async ({ page }) => {
  await page.goto("/document-07.html");
  await expect(page.getByRole("button", { name: "Connect with WalletConnect" })).toBeVisible();
  await expect(page.locator("#record")).toBeHidden();
  await expect(page.locator("#confirmation")).toBeHidden();
});

test("checking a file needs no wallet and reports an unreadable registry plainly", async ({ page }) => {
  await page.goto("/document-07.html");
  await page.locator("#checkFile").setInputFiles({ name: "a.txt", mimeType: "text/plain", buffer: Buffer.from("abc") });
  await page.getByRole("button", { name: "Check hash" }).click();
  await expect(page.locator("#checkResult")).toContainText("Could not read the registry");
});
