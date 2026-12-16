import { expect, test, Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

const generation = require("../../backend/config/odp-0.7/generation.json");
const id = "ODP-2026-09-000000027";
const timestamp = 1790772000;
const word = (digit: string) => "0x" + digit.repeat(64);
const record = {
  chainId: Number(generation.chainId), registry: generation.registry,
  blockNumber: 94434930, blockHash: word("a"), blockTimestamp: timestamp + 60,
  header: { passportId: id, title: "Stoneware study", authorName: "Sample studio", creatorId: "C-123-456-789-012", objectType: "Ceramic" },
  classification: { revoked: false, editionModel: 1, timestamp },
  media: { dataHash: word("1"), anchorsHash: word("2") },
  release: { revocationDeadline: timestamp + 86400, printFinalizedAt: timestamp + 30 },
};
const event = (name: string, offset: number) =>
  ({ name, timestamp: timestamp + offset, blockNumber: record.blockNumber - 40 + offset, logIndex: 0, transactionHash: word("b") });

async function setup(page: Page, journalComplete = true) {
  await page.route(/^https?:\/\/(?!127\.0\.0\.1(?::|\/)).*/, route => route.abort());
  await page.addInitScript(() => {
    localStorage.setItem("odp_locale", "en");
    Object.defineProperty(window, "ethereum", { get() { throw new Error("Wallet access during public verification"); } });
    (window as any).ethers = { providers: { JsonRpcProvider: class {} } };
  });
  const history = {
    registry: { complete: true, events: [event("PassportMinted", 0), event("PassportFinalizedForPrint", 30)] },
    journal: {
      complete: journalComplete,
      events: journalComplete ? [
        { ...event("StatementPublished", 40), statementId: "7", status: 2, successorId: "0" },
        { ...event("StatementStatusChanged", 50), statementId: "7", status: 2, successorId: "0" },
      ] : [],
    },
  };
  await page.route("**/backend/js/odp-v07-reader.js", route => route.fulfill({
    contentType: "application/javascript",
    body: `window.ODPV07Reader = {open: async () => ({
      readPassport: async () => (${JSON.stringify(record)}),
      readPassportHistory: async () => (${JSON.stringify(history)})
    })};`,
  }));
  await page.goto("/verify-07.html");
  await page.getByLabel("Passport ID").fill(id);
  await page.getByRole("button", { name: "Check registration" }).click();
  return page.getByRole("region", { name: "Passport history" });
}

for (const width of [1440, 375]) {
  test(`public history and JSON download at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 });
    const history = await setup(page);
    await expect(history.getByRole("listitem")).toHaveText([
      /Passport registered/, /Confirmed for print/, /Statement published.*Statement #7 · Retracted/s,
      /Statement status changed.*Statement #7 · Retracted/s,
    ]);
    await expect(page.getByText("did:odp is an ODP naming convention. There is no DID resolver.")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);

    const downloaded = page.waitForEvent("download");
    await page.getByRole("button", { name: "Download passport JSON" }).click();
    const download = await downloaded;
    expect(download.suggestedFilename()).toBe(id + ".json");
    const document = JSON.parse(await readFile((await download.path())!, "utf8"));
    expect(document.id).toBe("did:odp:passport:" + id);
    expect(document.odpPassport).toMatchObject({
      dataHash: record.media.dataHash, snapshot: { blockHash: record.blockHash, registry: generation.registry },
    });
    expect(document).not.toHaveProperty("verificationMethod");

    const screenshotDir = process.env.ODP_HISTORY_SCREENSHOTS;
    if (screenshotDir) {
      await page.screenshot({
        fullPage: true,
        path: join(screenshotDir, width === 375 ? "passport-history-mobile-375.png" : "passport-history-desktop.png"),
        animations: "disabled",
      });
    }
    await page.getByLabel("Passport ID").fill("");
    await expect(history).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Download passport JSON" })).toHaveCount(0);
  });
}

test("journal failure preserves registry events and the public export", async ({ page }) => {
  const history = await setup(page, false);
  await expect(history).toContainText("Passport registered");
  await expect(history).toContainText("Not all records loaded.");
  await expect(history).not.toContainText("No events recorded.");
  await expect(page.getByRole("button", { name: "Download passport JSON" })).toBeEnabled();
});
