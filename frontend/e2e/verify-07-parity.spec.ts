import { test, expect, Page } from "@playwright/test";
const generation = require("../../backend/config/odp-0.7/generation.json");
const offline = (page: Page) => page.route(/^https?:\/\/(?!127\.0\.0\.1(?::|\/)).*/, r => r.abort());
const stubReader = (page: Page, readPassport: string) => page.route("**/backend/js/odp-v07-reader.js", r => r.fulfill({ contentType: "application/javascript", body: `window.ODPV07Reader={open:async()=>({readPassport:${readPassport}})};` }));
const ID = "ODP-2026-09-000000027";
async function prepare(page: Page) {
  await page.route("**/ethers@5.7.2/**", r => r.abort());
  await page.addInitScript(() => { localStorage.setItem("odp_locale", "en"); (window as any).ethers = { providers: { JsonRpcProvider: class {} } }; });
}

test("the page states the exact pinned generation, network and registry", async ({ page }) => {
  await offline(page); await page.addInitScript(() => localStorage.setItem("odp_locale", "en"));
  await page.goto("/verify-07.html");
  const banner = page.getByRole("region", { name: "Verifying against" });
  await expect(banner).toContainText(generation.generationId);
  await expect(banner).toContainText("Polygon (" + generation.chainId + ")");
  await expect(banner).toContainText(generation.registry);
  await expect(banner).toContainText("never matched to a generation by its ID");
});

test("unsupported actions are listed as unavailable, never offered", async ({ page }) => {
  await offline(page); await page.addInitScript(() => localStorage.setItem("odp_locale", "en"));
  await page.goto("/verify-07.html");
  for (const name of ["Offline NFC payload check", "P affiliation audit", "Anchor a document hash (sends a transaction)"])
    await expect(page.getByRole("listitem").filter({ hasText: name })).toContainText("Not available in 0.7");
  await expect(page.getByRole("listitem").filter({ hasText: "Compare a file" })).toContainText("After an archive is verified");
  await expect(page.getByLabel("File to compare")).toBeDisabled();
  await expect(page.locator("#file-check-result")).toBeVisible();
  await expect(page.locator("#file-check-result")).toContainText("Not available yet");
});

test("a revert is reported as not found with a legacy handoff, never as success", async ({ page }) => {
  await prepare(page);
  await stubReader(page, "async()=>{const e=new Error('call revert');e.code='CALL_EXCEPTION';e.errorName='EC';e.errorArgs=[12];throw e;}");
  await page.goto("/verify-07.html");
  await page.getByLabel("Passport ID").fill(ID);
  await page.getByRole("button", { name: "Check registration" }).click();
  await expect(page.locator("#result")).toHaveAttribute("data-state", "notfound");
  await expect(page.getByText("No ODP 0.7 record with this ID")).toBeVisible();
  await expect(page.getByText("Registration found")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Open the ODP 0.6 verifier" }).first()).toHaveAttribute("href", "verify.html?id=" + ID);
});

test("an empty-result revert is an error, not not-found", async ({ page }) => {
  await prepare(page);
  await stubReader(page, "async()=>{const e=new Error('call revert exception');e.code='CALL_EXCEPTION';e.data='0x';throw e;}");
  await page.goto("/verify-07.html");
  await page.getByLabel("Passport ID").fill(ID);
  await page.getByRole("button", { name: "Check registration" }).click();
  await expect(page.locator("#result")).toHaveAttribute("data-state", "error");
  await expect(page.locator("#result a")).toHaveCount(0);
});

test("a connection failure is an error without a legacy suggestion", async ({ page }) => {
  await prepare(page);
  await stubReader(page, "async()=>{throw new Error('offline');}");
  await page.goto("/verify-07.html");
  await page.getByLabel("Passport ID").fill(ID);
  await page.getByRole("button", { name: "Check registration" }).click();
  await expect(page.locator("#result")).toHaveAttribute("data-state", "error");
  await expect(page.locator("#result a")).toHaveCount(0);
});

test("a pasted verification link is accepted, a foreign origin is rejected", async ({ page }) => {
  await prepare(page);
  await stubReader(page, "async id=>({header:{passportId:id,title:'T',authorName:'A',creatorId:'C-1'},classification:{revoked:false,editionModel:1},media:{anchorTypesMask:0},release:{revocationDeadline:1700000000,printFinalizedAt:0},blockNumber:1,registry:'0x3281492981dcd492cc2f7c17398134e1d3b5ca1f',chainId:137})");
  await page.goto("/verify-07.html");
  await page.getByLabel("Passport ID").fill("https://object-digital-passport.github.io/verify-07.html?id=" + ID);
  await page.getByRole("button", { name: "Check registration" }).click();
  await expect(page.getByText("Registration found on the ODP 0.7 registry")).toBeVisible();
  await expect(page.locator("#result")).toHaveAttribute("data-state", "ok");
  await expect(page.locator("#result")).toContainText("Registry: 0x3281492981dcd492cc2f7c17398134e1d3b5ca1f · 137");
  await page.getByLabel("Passport ID").fill("https://evil.example/verify-07.html?id=" + ID);
  await page.getByRole("button", { name: "Check registration" }).click();
  await expect(page.getByText(/Enter a passport ID in the format/)).toBeVisible();
});

test("a revoked passport is shown as revoked, not as plain success", async ({ page }) => {
  await prepare(page);
  await stubReader(page, "async id=>({header:{passportId:id,title:'T',authorName:'A',creatorId:'C-1'},classification:{revoked:true,editionModel:1},media:{anchorTypesMask:0},release:{revocationDeadline:1700000000,printFinalizedAt:0},blockNumber:1,registry:'x',chainId:137})");
  await page.goto("/verify-07.html");
  await page.getByLabel("Passport ID").fill(ID);
  await page.getByRole("button", { name: "Check registration" }).click();
  await expect(page.locator("#result")).toHaveAttribute("data-state", "revoked");
  await expect(page.getByText("This passport has been withdrawn.")).toBeVisible();
});

test("a verified digital archive shows its card and compares files by exact hash", async ({ page }) => {
  const canonical = require("../../backend/js/odp-v07-canonical.js"), zip = require("../../backend/js/odp-v07-zip.js");
  const passport = structuredClone(require("../../backend/test/vectors/passport-0.7/digital.json"));
  const bytes = Buffer.from("synthetic digital original"), hash = "sha256:" + (await canonical.sha256(bytes)).slice(2), path = "files/" + hash.slice(7);
  passport.anchors.find((a: any) => a.type === "file_hash").hash = hash; passport.digital.fileHash = hash;
  const docs: any = { passport, generation, receipt: { format: "odp-bundle-receipt-0.7", generationId: generation.generationId, chainId: generation.chainId, registry: generation.registry, passportId: ID, transactionHash: "0x" + "1".repeat(64), blockNumber: "1", blockHash: "0x" + "2".repeat(64), operationId: "0x" + "3".repeat(64) }, manifest: { format: "odp-bundle-manifest-0.7", passportFile: "passport.json", generationFile: "generation.json", receiptFile: "receipt.json", files: [{ path, sha256: hash, byteLength: String(bytes.length) }] } };
  const entries = Object.entries(docs).map(([name, value]) => ({ name: name + ".json", bytes: new TextEncoder().encode(canonical.canonicalize(value)) })); entries.push({ name: path, bytes });
  const archive = Buffer.from(zip.create(entries));
  await prepare(page);
  await stubReader(page, "async()=>{throw new Error('unused');}");
  await page.goto("/verify-07.html");
  // The registry read is simulated: only the on-chain half of verifyEntries is replaced; archive inspection is real.
  await page.evaluate(() => {
    const real = (window as any).ODPV07Bundle;
    (window as any).ODPV07Bundle = { inspectEntries: real.inspectEntries, verifyEntries: async (e: any, g: any) => ({ documents: (await real.inspectEntries(e, g)).documents, edition: null, editionAddressList: "not-applicable", record: { header: { title: "T", authorName: "A", creatorId: "C-1" }, classification: { revoked: false, editionModel: 1 }, media: { anchorsHash: "0x" + "ab".repeat(32) }, release: { revocationDeadline: 1700000000, printFinalizedAt: 0 }, blockNumber: 5, registry: "0x3281492981dcd492cc2f7c17398134e1d3b5ca1f", chainId: 137 } }) };
  });
  await page.getByLabel("Or select an .odpass file").setInputFiles({ name: "d.odpass", mimeType: "application/zip", buffer: archive });
  await expect(page.getByText("The passport content and mint receipt match the ODP 0.7 registry.")).toBeVisible();
  const card = page.getByRole("region", { name: "Passport card, from the verified archive" });
  await expect(card).toContainText("Anchors hash: matches the registry: 0x" + "ab".repeat(32));
  await expect(card).toContainText("perceptual_hash, c2pa");
  const input = page.getByLabel("File to compare");
  await expect(input).toBeEnabled();
  await input.setInputFiles({ name: "same.bin", mimeType: "application/octet-stream", buffer: bytes });
  await expect(page.locator("#file-check-result")).toHaveText("This file is identical to the digital original declared in the passport.");
  await input.setInputFiles({ name: "other.bin", mimeType: "application/octet-stream", buffer: Buffer.from("synthetic digital originaL") });
  await expect(page.locator("#file-check-result")).toHaveText("This file does not match any original declared in the passport.");
  await expect(page.locator("#file-check-result")).toHaveAttribute("data-state", "error");
  // A slow earlier file must not overwrite the verdict of the file selected after it.
  await page.evaluate(() => { const real = crypto.subtle.digest.bind(crypto.subtle); let first = true; crypto.subtle.digest = async (...args: any[]) => { const slow = first; first = false; if (slow) await new Promise(r => setTimeout(r, 700)); return (real as any)(...args); }; });
  await input.setInputFiles({ name: "slow-match.bin", mimeType: "application/octet-stream", buffer: bytes });
  await input.setInputFiles({ name: "fast-miss.bin", mimeType: "application/octet-stream", buffer: Buffer.from("different") });
  await expect(page.locator("#file-check-result")).toHaveText("This file does not match any original declared in the passport.");
  await page.waitForTimeout(1000);
  await expect(page.locator("#file-check-result")).toHaveText("This file does not match any original declared in the passport.");
  // Loading another archive invalidates the verified one and clears the picker.
  await page.getByLabel("Or select an .odpass file").setInputFiles({ name: "broken.odpass", mimeType: "application/zip", buffer: Buffer.from("not a zip") });
  await expect(page.getByText(/This file could not be checked/)).toBeVisible();
  await expect(input).toBeDisabled();
  await expect(input).toHaveValue("");
});

test("verify page is usable by keyboard and in Russian", async ({ page }) => {
  await offline(page); await page.addInitScript(() => localStorage.setItem("odp_locale", "ru"));
  await page.goto("/verify-07.html");
  await expect(page.getByRole("region", { name: "Проверка выполняется по" })).toContainText(generation.generationId);
  await expect(page.getByRole("listitem").filter({ hasText: "Аудит принадлежности P" })).toContainText("Недоступно в 0.7");
  await page.getByLabel("Номер паспорта").focus();
  await page.keyboard.type(ID); await page.keyboard.press("Enter");
  await expect(page.locator("#result")).toHaveAttribute("data-state", /error|loading/);
});

test("the result sits right under the lookup form and the registry address can be copied in full", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]).catch(() => {});
  await offline(page); await page.addInitScript(() => localStorage.setItem("odp_locale", "en"));
  await page.goto("/verify-07.html");
  const order = await page.evaluate(() => { const r = document.getElementById("result")!, f = document.getElementById("lookup")!, b = document.getElementById("bundle-file")!; return [f.compareDocumentPosition(r) & 4, r.compareDocumentPosition(b) & 4]; });
  expect(order).toEqual([4, 4]);
  await expect(page.locator("#registry-address")).toHaveText(generation.registry);
  await page.getByRole("button", { name: "Copy" }).click();
  await expect(page.locator("#copy-status")).toHaveText("Copied");
  await page.evaluate(() => { Object.defineProperty(navigator, "clipboard", { value: { writeText: () => Promise.reject(new Error("blocked")) }, configurable: true }); });
  await page.getByRole("button", { name: "Copy" }).click();
  await expect(page.locator("#copy-status")).toContainText("Not copied");
  await expect(page.getByLabel(/File to compare/)).toBeDisabled();
});
