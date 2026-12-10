import { test, expect } from "@playwright/test";

test("0.7 lookup renders registry facts and separates unchecked files", async ({ page }) => {
  await page.route("**/ethers@5.7.2/**", route => route.abort());
  await page.addInitScript(() => {
    localStorage.setItem("odp_locale", "en");
    (window as any).ethers = { providers: { JsonRpcProvider: class {} } };
  });
  await page.route("**/backend/js/odp-v07-reader.js", route => route.fulfill({ contentType: "application/javascript", body: `window.ODPV07Reader={open:async()=>({readPassport:async(id)=>({header:{passportId:id,title:'<img src=x onerror=alert(1)>',authorName:'Artist',creatorId:'C-123'},classification:{revoked:false,editionModel:2},media:{anchorTypesMask:4096},release:{revocationDeadline:1700000000,printFinalizedAt:0},blockNumber:123}),readEdition:async()=>{throw new Error('offline')}})};` }));
  await page.goto("/verify-07.html");
  await page.getByLabel("Passport ID").fill("ODP-2026-09-000000027");
  await page.getByRole("button", { name: "Check registration" }).click();
  await expect(page.getByText("Registration found on the ODP 0.7 registry")).toBeVisible();
  await expect(page.getByText("Files: not checked")).toBeVisible();
  await expect(page.getByText("Individual edition item: not checked")).toBeVisible();
  await expect(page.locator("#result img")).toHaveCount(0);
  await page.locator('#language').selectOption('ru');
  await expect(page.getByText("Файлы: не проверены")).toBeVisible();
  await page.getByLabel("Номер паспорта").fill("ODP-2026-09-000000028");
  await expect(page.locator("#result")).toBeEmpty();
});

test('edition lookup displays activation without claiming possession', async ({ page }) => {
  await page.route('**/ethers@5.7.2/**', route => route.abort());
  await page.addInitScript(() => { localStorage.setItem('odp_locale','en'); (window as any).ethers={providers:{JsonRpcProvider:class {}}}; });
  await page.route('**/backend/js/odp-v07-reader.js', route => route.fulfill({contentType:'application/javascript',body:`
    const record={header:{passportId:'ODP-2026-09-000000027',title:'Edition',authorName:'Artist',creatorId:'B-123'},classification:{revoked:false,editionModel:2},media:{anchorTypesMask:4096},release:{revocationDeadline:1700000000,printFinalizedAt:0},blockNumber:123,blockTimestamp:1699996400};
    window.ODPV07Reader={open:async()=>({readPassport:async()=>record,readEdition:async(id,abi,unit)=>{window.requestedUnit=unit;return {passport:record,edition:{open:true,unitCount:12},activation:{timestamp:42,unitAddress:'0x'+'1'.repeat(40)},unitIndex:unit};},readActivationBlock:async()=>({blockNumber:120,timestamp:'42',unitAddress:'0x'+'1'.repeat(40)})})};
  `}));
  await page.goto('/verify-07.html');
  await page.getByLabel('Passport ID').fill('ODP-2026-09-000000027');
  await page.getByLabel('Unit index, if known (starts at 0)').fill('3');
  await page.getByRole('button',{name:'Check registration'}).click();
  await expect(page.getByText('Edition size: 12')).toBeVisible();
  await expect(page.getByText('Withdrawal time remaining at this block: 1 h 0 min')).toBeVisible();
  await expect(page.getByText('Recently issued')).toBeVisible();
  await expect(page.getByText(/The issuer may still withdraw this passport until/)).toBeVisible();
  await expect(page.getByText('Author name declared by issuer: Artist')).toBeVisible();
  await expect(page.getByText(/First proof of access to the unit key is recorded/)).toBeVisible();
  await expect(page.getByText('Activation block: 120')).toBeVisible();
  await expect(page.getByText('Individual edition item: not checked')).toBeVisible();
  expect(await page.evaluate(()=>(window as any).requestedUnit)).toBe(3);
  await page.locator('#language').selectOption('ru');
  await expect(page.getByText(/Издатель может отозвать этот паспорт до/)).toBeVisible();
});

test('odpass local check distinguishes valid files from confirmed registration', async ({ page }) => {
  const canonical = require('../../backend/js/odp-v07-canonical.js');
  const zip = require('../../backend/js/odp-v07-zip.js');
  const generation = require('../../backend/config/odp-0.7/generation.json');
  const passport = structuredClone(require('../../backend/test/vectors/passport-0.7/physical.json'));
  const bytes = Buffer.from('synthetic original'), hash='sha256:'+(await canonical.sha256(bytes)).slice(2), path='files/'+hash.slice(7);
  passport.anchors.find((a:any)=>a.type==='photo').hash=hash;
  const docs:any={passport,generation,receipt:{format:'odp-bundle-receipt-0.7',generationId:generation.generationId,chainId:generation.chainId,registry:generation.registry,passportId:'ODP-2026-09-000000001',transactionHash:'0x'+'1'.repeat(64),blockNumber:'1',blockHash:'0x'+'2'.repeat(64),operationId:'0x'+'3'.repeat(64)},manifest:{format:'odp-bundle-manifest-0.7',passportFile:'passport.json',generationFile:'generation.json',receiptFile:'receipt.json',files:[{path,sha256:hash,byteLength:String(bytes.length)}]}};
  const entries=Object.entries(docs).map(([name,value])=>({name:name+'.json',bytes:new TextEncoder().encode(canonical.canonicalize(value))})); entries.push({name:path,bytes});
  const archive=Buffer.from(zip.create(entries));
  await page.route('**/ethers@5.7.2/**', route => route.abort());
  let releaseGeneration: (() => void) | undefined;
  await page.route('**/backend/config/odp-0.7/generation.json', async route => {
    await new Promise<void>(resolve => { releaseGeneration = resolve; });
    await route.continue();
  });
  await page.addInitScript(()=>localStorage.setItem('odp_locale','en'));
  await page.goto('/verify-07.html');
  const passportId = page.getByLabel('Passport ID'), unitIndex = page.getByLabel('Unit index, if known (starts at 0)');
  await passportId.fill('ODP-2026-09-000000002');
  await unitIndex.fill('1');
  await page.getByLabel('Or select an .odpass file').setInputFiles({name:'sample.odpass',mimeType:'application/zip',buffer:archive});
  await expect.poll(() => typeof releaseGeneration).toBe('function');
  await expect(passportId).toBeDisabled(); await expect(unitIndex).toBeDisabled();
  await expect(passportId).toBeEmpty(); await expect(unitIndex).toBeEmpty();
  releaseGeneration!();
  await expect(page.getByText('Archive files match their manifest. The passport schema and deployment details match.')).toBeVisible();
  await expect(page.getByText(/Registration is not confirmed/)).toBeVisible();
  await expect(page.getByText('The passport content and mint receipt match the ODP 0.7 registry.')).toHaveCount(0);
  await expect(passportId).toBeEnabled(); await expect(unitIndex).toBeEnabled();
  await page.getByLabel('Or select an .odpass file').setInputFiles({name:'broken.odpass',mimeType:'application/zip',buffer:Buffer.from('not a zip')});
  await expect(page.getByText(/This file could not be checked/)).toBeVisible();
});

test('legacy public locator is preserved without forwarding unrelated parameters',async({page})=>{
  await page.route(/^https?:\/\/(?!127\.0\.0\.1(?::|\/)).*/,route=>route.abort());
  await page.addInitScript(()=>localStorage.setItem('odp_locale','en'));
  await page.goto('/verify.html?id=odp%3A%2F%2FODP-2026-09-000000027&secret=do-not-forward');
  await page.getByRole('button',{name:'Got it'}).click();
  await page.getByRole('link',{name:'Check an ODP 0.7 passport'}).click();
  await expect(page).toHaveURL(/verify-07\.html\?id=ODP-2026-09-000000027$/);
  await expect(page.getByLabel('Passport ID')).toHaveValue('ODP-2026-09-000000027');
  await expect(page.locator('#result')).toBeEmpty();
});

test('a direct public locator opens 0.7 verification without forwarding extras', async ({page}) => {
  await page.route(/^https?:\/\/(?!127\.0\.0\.1(?::|\/)).*/,route=>route.abort());
  await page.addInitScript(()=>localStorage.setItem('odp_locale','en'));
  const id='ODP-2026-09-000000027';
  await page.goto('/?odp='+id);
  await expect(page).toHaveURL(/verify-07\.html\?id=ODP-2026-09-000000027$/);
  await expect(page.getByLabel('Passport ID')).toHaveValue(id);
  await expect(page.locator('#result')).toBeEmpty();
  await page.goto('/verify-07.html?odp='+id);
  await expect(page.getByLabel('Passport ID')).toHaveValue(id);
  await page.goto('/?odp='+id+'&secret=private');
  await expect(page).toHaveURL(/\/?\?odp=.*&secret=private$/);
  await expect(page.getByRole('link',{name:'Verify — no wallet needed'})).toHaveAttribute('href','verify-07.html');
});

test('ODP locator is accepted while extra URI data is rejected',async({page})=>{
  await page.route('**/ethers@5.7.2/**',route=>route.abort());
  await page.addInitScript(()=>{localStorage.setItem('odp_locale','en');(window as any).ethers={providers:{JsonRpcProvider:class{}}};});
  await page.route('**/backend/js/odp-v07-reader.js',route=>route.fulfill({contentType:'application/javascript',body:`window.ODPV07Reader={open:async()=>({readPassport:async id=>({header:{passportId:id,title:'Object',authorName:'Artist',creatorId:'C-123'},classification:{revoked:false,editionModel:1},media:{anchorTypesMask:15},release:{revocationDeadline:1700000000,printFinalizedAt:0},blockNumber:123})})};`}));
  await page.goto('/verify-07.html');await page.getByLabel('Passport ID').fill('odp://ODP-2026-09-000000027');
  await page.getByRole('button',{name:'Check registration'}).click();await expect(page.getByText('Registration found on the ODP 0.7 registry')).toBeVisible();
  await page.getByLabel('Passport ID').fill('odp://ODP-2026-09-000000027?code=secret');await page.getByRole('button',{name:'Check registration'}).click();
  await expect(page.getByText(/Enter a passport ID in the format/)).toBeVisible();
});

test("scanning an iPhone passport QR checks registration and stops the camera", async ({ page }) => {
  await page.route("**/ethers@5.7.2/**", route => route.abort());
  await page.route("**/jsqr@1.4.0/**", route => route.abort());
  await page.route("**/backend/js/odp-v07-reader.js", route => route.fulfill({
    contentType: "application/javascript",
    body: `window.ODPV07Reader = {open: async () => ({readPassport: async id => ({
      header: {title: id, authorName: "Author", creatorId: "B-123"},
      classification: {revoked: false, editionModel: 1}, media: {anchorTypesMask: 0},
      release: {revocationDeadline: 1700000000, printFinalizedAt: 0}, blockNumber: 123
    })})};`,
  }));
  await page.addInitScript(() => {
    localStorage.setItem("odp_locale", "en");
    Object.assign(window, {
      ethers: { providers: { JsonRpcProvider: class {} } },
      jsQR: () => ({ data: "odp://ODP-2026-09-000000027" }),
    });
    // Patch the prototype: in WebKit an override on the navigator.mediaDevices instance is lost after the click, and the real (denied) camera is used.
    Object.defineProperty(MediaDevices.prototype, "getUserMedia", {
      configurable: true,
      value: async () => {
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d")!;
        const stream = canvas.captureStream(15);
        const track = stream.getVideoTracks()[0];
        const timer = setInterval(() => ctx.fillRect(0, 0, 2, 2), 50);
        const stop = track.stop.bind(track);
        track.stop = () => { clearInterval(timer); stop(); document.body.dataset.cameraStopped = "true"; };
        return stream;
      },
    });
  });
  await page.goto("/verify-07.html");
  await page.getByRole("button", { name: "Scan passport QR code" }).click();
  await expect(page.getByText("Registration found on the ODP 0.7 registry")).toBeVisible();
  await expect(page.getByLabel("Passport ID")).toHaveValue("ODP-2026-09-000000027");
  await expect(page.locator("body")).toHaveAttribute("data-camera-stopped", "true");
});

test('profile lookup checks a B profile and displays the registered wallet', async ({page}) => {
  await page.route('**/ethers@5.7.2/**', route => route.abort());
  await page.addInitScript(() => {
    localStorage.setItem('odp_locale', 'en');
    (window as any).ethers = {providers:{JsonRpcProvider:class {}}};
  });
  await page.route('**/backend/js/odp-v07-reader.js', route => route.fulfill({
    contentType:'application/javascript',
    body:`window.ODPV07Reader={open:async()=>({readProfileById:async id=>({profile:{creatorId:id,wallet:'0x1234567890123456789012345678901234567890',timestamp:1700000000},blockNumber:123})})};`,
  }));
  await page.goto('/verify-07.html');
  await page.getByLabel('Profile ID').fill('b-123-456-789-012');
  await page.getByRole('button',{name:'Check profile'}).click();
  await expect(page.getByText('Profile found in the ODP 0.7 registry')).toBeVisible();
  await expect(page.locator('#profile-result')).toContainText('B-123-456-789-012');
  await expect(page.locator('#profile-result')).toContainText('0x1234567890123456789012345678901234567890');
});

test('profile lookup handles invalid IDs, offline endpoints and retry', async ({page}) => {
  await page.route('**/ethers@5.7.2/**', route => route.abort());
  await page.addInitScript(() => {
    localStorage.setItem('odp_locale', 'en');
    (window as any).ethers = {providers:{JsonRpcProvider:class {}}};
    (window as any).profileAttempts = 0;
    (window as any).registryAvailable = false;
  });
  await page.route('**/backend/js/odp-v07-reader.js', route => route.fulfill({
    contentType:'application/javascript',
    body:`window.ODPV07Reader={open:async()=>({readProfileById:async id=>{
      window.profileAttempts++;
      if(!window.registryAvailable) throw Error('offline');
      return {profile:{creatorId:id,wallet:'0x1234567890123456789012345678901234567890',timestamp:1700000000},blockNumber:123};
    }})};`,
  }));
  await page.goto('/verify-07.html');
  const input = page.getByLabel('Profile ID');
  const check = page.getByRole('button',{name:'Check profile'});
  await input.fill('B-invalid');
  await check.click();
  await expect(page.locator('#profile-result')).toContainText('Enter a C, B, P or M profile ID');
  expect(await page.evaluate(() => (window as any).profileAttempts)).toBe(0);
  await input.fill('M-123-456-789-012');
  await check.click();
  await expect(page.locator('#profile-result')).toContainText('could not be read');
  expect(await page.evaluate(() => (window as any).profileAttempts)).toBe(2);
  await expect(check).toBeEnabled();
  await page.evaluate(() => { (window as any).registryAvailable = true; });
  await check.click();
  await expect(page.locator('#profile-result')).toContainText('M-123-456-789-012');
  await expect(page.locator('#profile-result')).not.toContainText('could not be read');
});

test('editing a profile ID clears the previous profile result', async ({page}) => {
  await page.route('**/ethers@5.7.2/**', route => route.abort());
  await page.addInitScript(() => {
    localStorage.setItem('odp_locale', 'en');
    (window as any).ethers = {providers:{JsonRpcProvider:class {}}};
  });
  await page.route('**/backend/js/odp-v07-reader.js', route => route.fulfill({
    contentType:'application/javascript',
    body:`window.ODPV07Reader={open:async()=>({readProfileById:async id=>({profile:{creatorId:id,wallet:'0x1234567890123456789012345678901234567890',timestamp:1700000000},blockNumber:123})})};`,
  }));
  await page.goto('/verify-07.html');
  const input = page.getByLabel('Profile ID');
  await input.fill('B-123-456-789-012');
  await page.getByRole('button',{name:'Check profile'}).click();
  await expect(page.locator('#profile-result')).toContainText('B-123-456-789-012');
  await input.fill('M-123-456-789-012');
  await expect(page.locator('#profile-result')).toBeEmpty();
});

test('validation state clears across related fields and title follows language', async ({page}) => {
  await page.route(/^https?:\/\/(?!127\.0\.0\.1(?::|\/)).*/, route => route.abort());
  await page.addInitScript(() => localStorage.setItem('odp_locale', 'en'));
  await page.goto('/verify-07.html');
  await page.locator('#passport-id').fill('wrong');
  await page.locator('#submit').click();
  await expect(page.locator('#passport-id')).toHaveAttribute('aria-invalid', 'true');
  await page.locator('#unit-index').fill('1');
  await expect(page.locator('#passport-id')).not.toHaveAttribute('aria-invalid');
  await expect(page).toHaveTitle('Verify a passport — ODP 0.7');
  await page.locator('#language').selectOption('ru');
  await expect(page).toHaveTitle('Проверить паспорт — ODP 0.7');
});
