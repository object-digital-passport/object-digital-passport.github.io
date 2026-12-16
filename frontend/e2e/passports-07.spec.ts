import { expect, test, type Page } from '@playwright/test';

const WALLET = '0x' + '1'.repeat(40), HASH = '0x' + 'c'.repeat(64);
const id = (n: number) => 'ODP-2026-09-' + String(n).padStart(9, '0');

// The chain client is replaced; the real page code, validation and send logic run against it.
async function setup(page: Page, { who = WALLET } = {}) {
  await page.route(/^https?:\/\/(?!127\.0\.0\.1(?::|\/)).*/, route => route.abort());
  await page.route('**/backend/js/odp-v07-passports.js', async route => {
    const real = await (await route.fetch()).text();
    await route.fulfill({ contentType: 'application/javascript', body: real + `
      (function(){ const zero='0x'+'0'.repeat(40), ids=Array.from({length:30},(_,i)=>'ODP-2026-09-'+String(i+1).padStart(9,'0'));
      window.__reads=[];
      const client={
        list: async (owner, offset) => { window.__reads.push(['list',owner,offset]); if (offset===25 && window.__failMore) throw new Error('rpc'); if (owner==='B-999-999-999-999') return {registered:false};
          if (owner==='B-000-000-000-000') throw new Error('rpc'); if (owner==='B-111-111-111-111') return {registered:true,passports:[],total:0,offset,blockNumber:32};
          return {registered:true,wallet:'${WALLET}',passports:ids.slice(offset,offset+25),total:30,offset,blockNumber:32}; },
        locations: async (passportId, tag) => { if (tag === 'latest') await window.__beforeLatest?.();
          if (passportId.endsWith('999')) return {exists:false};
          if (passportId.endsWith('002')) return {exists:true,passportId,issuer:'0x'+'9'.repeat(40),dataUrl:'',imageUrl:'',updatedAt:0,agent:zero,agentExpiresAt:0,blockTime:1,blockNumber:32};
          return {exists:true,passportId,issuer:'${WALLET}',dataUrl:'https://files.example.org/p.json ipfs://bafy',imageUrl:window.__drift?'ar://agent':'',updatedAt:0,agent:zero,agentExpiresAt:0,blockTime:1,blockNumber:32}; } };
      window.ODPV07Passports = Object.freeze({...window.ODPV07Passports, open: async () => client}); })();` });
  });
  await page.addInitScript(({ who, hash }) => {
    localStorage.setItem('odp_locale', 'en');
    const w = window as any;
    w.copied = null; w.sent = []; w.encoded = []; w.who = who; w.events = {};
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (t: string) => { w.copied = t; } } });
    w.ethers = { utils: { isAddress: (a: string) => /^0x[0-9a-fA-F]{40}$/.test(a), Interface: class { encodeFunctionData(m: string, a: string[]) { w.encoded.push([m, ...a]); return '0x1234'; } } },
      providers: { Web3Provider: class {}, JsonRpcProvider: class {} } };
    w.odpWalletConnectConnect = async () => ({ on(event: string, fn: () => void) { w.events[event] = fn; }, request: async ({ method, params }: any) => {
      if (method === 'eth_accounts') { await w.__beforeAccounts?.(); return [w.who]; }
      if (method === 'eth_requestAccounts') return [w.who];
      if (method === 'eth_chainId') return '0x89';
      if (method === 'eth_getCode') return '0x';
      if (method === 'eth_estimateGas') return '0x10000';
      if (method === 'eth_sendTransaction') { if (w.hold) await w.hold; w.sent.push(params[0]); return hash; }
      throw new Error('unexpected request ' + method);
    } });
  }, { who, hash: HASH });
}

test('a bad owner is rejected before any read', async ({ page }) => {
  await setup(page);
  await page.goto('/passports-07.html');
  for (const bad of ['nonsense', 'C-12', '0x123']) {
    await page.locator('#owner').fill(bad);
    await page.getByRole('button', { name: 'Show passports' }).click();
    await expect(page.locator('#listResult')).toContainText('Enter a profile ID');
  }
  expect(await page.evaluate(() => (window as any).__reads)).toEqual([]);
});

for (const emitEvent of [false, true]) {
  test(`an account switch during the final links read stops the send (${emitEvent ? 'wallet event' : 'account read'})`, async ({ page }) => {
    await setup(page);
    await page.goto('/passports-07.html');
    await page.locator('#passportId').fill(id(1));
    await page.getByRole('button', { name: 'Show links' }).click();
    await page.getByRole('button', { name: 'Connect with WalletConnect' }).click();
    await page.locator('#dataUrl').fill('https://new.example.net/p.json');
    await page.getByRole('button', { name: 'Review' }).click();
    await page.evaluate(({ emitEvent, wallet }) => {
      const w = window as any;
      w.__beforeLatest = async () => {
        if (emitEvent) await Promise.resolve(); // Let the concurrent account read start before changing away and back.
        w.who = '0x' + '9'.repeat(40);
        if (emitEvent) {
          w.events.accountsChanged([w.who]);
          // Switching back must not revive the invalidated confirmation.
          w.who = wallet;
          w.events.accountsChanged([wallet]);
        }
      };
    }, { emitEvent, wallet: WALLET });
    await page.getByLabel('I understand that this public record is written to the registry.').check();
    await page.getByRole('button', { name: 'Confirm in wallet' }).click();
    await expect(page.locator('#passportId')).toBeEnabled();
    expect(await page.evaluate(() => (window as any).sent)).toEqual([]);
    expect(await page.evaluate(() => Object.keys(localStorage).filter(key => key.startsWith('odp-v07-hosting:')))).toEqual([]);
  });
}

test('a link change during the final wallet check stops the send', async ({ page }) => {
  await setup(page);
  await page.goto('/passports-07.html');
  await page.locator('#passportId').fill(id(1));
  await page.getByRole('button', { name: 'Show links' }).click();
  await page.getByRole('button', { name: 'Connect with WalletConnect' }).click();
  await page.locator('#dataUrl').fill('https://new.example.net/p.json');
  await page.getByRole('button', { name: 'Review' }).click();
  await page.evaluate(() => {
    const w = window as any;
    let accountReads = 0;
    w.__beforeAccounts = () => {
      if (++accountReads !== 2) return;
      w.__drift = true;
      return new Promise<void>(resolve => { w.__releaseAccounts = resolve; });
    };
  });
  await page.getByLabel('I understand that this public record is written to the registry.').check();
  await page.getByRole('button', { name: 'Confirm in wallet' }).click();
  await page.waitForFunction(() => typeof (window as any).__releaseAccounts === 'function');
  await page.evaluate(() => (window as any).__releaseAccounts());
  await expect(page.locator('#passportId')).toBeEnabled();
  expect(await page.evaluate(() => (window as any).sent)).toEqual([]);
  expect(await page.evaluate(() => Object.keys(localStorage).filter(key => key.startsWith('odp-v07-hosting:')))).toEqual([]);
});

test('a wallet change during an uncertain send cannot expose or clear its recovery', async ({ page }) => {
  await setup(page);
  await page.goto('/passports-07.html');
  await page.locator('#passportId').fill(id(1));
  await page.getByRole('button', { name: 'Show links' }).click();
  await page.getByRole('button', { name: 'Connect with WalletConnect' }).click();
  await page.evaluate(() => { const w = window as any; w.hold = new Promise((_, reject) => { w.fail = () => reject(new Error('relay lost')); }); });
  await page.locator('#dataUrl').fill('https://new.example.net/p.json');
  await page.getByRole('button', { name: 'Review' }).click();
  await page.getByLabel('I understand that this public record is written to the registry.').check();
  await page.getByRole('button', { name: 'Confirm in wallet' }).click();
  await expect(page.locator('#passportId')).toBeDisabled();
  await page.evaluate(() => { const w = window as any; w.who = '0x' + '9'.repeat(40); w.events.accountsChanged(); w.fail(); });
  await expect(page.locator('#passportId')).toBeEnabled();
  const journal = await page.evaluate(() => ({ ...localStorage }));
  await page.getByRole('button', { name: 'Connect with WalletConnect' }).click();
  await expect(page.locator('#forget')).toBeHidden();
  await page.locator('#forget').dispatchEvent('click');
  expect(await page.evaluate(() => ({ ...localStorage }))).toEqual(journal);
});

test('lists passports page by page and copies a verifier link', async ({ page }) => {
  await setup(page);
  await page.goto('/passports-07.html');
  await page.locator('#owner').fill('b-123-456-789-012');
  await page.getByRole('button', { name: 'Show passports' }).click();
  await expect(page.locator('#listResult li')).toHaveCount(25);
  await expect(page.locator('#listResult')).toContainText('30 passports');
  await page.getByRole('button', { name: 'Show more' }).click();
  await expect(page.locator('#listResult li')).toHaveCount(30);
  await expect(page.getByRole('button', { name: 'Show more' })).toBeHidden();
  expect((await page.evaluate(() => (window as any).__reads)).map((r: any[]) => [r[1], r[2]])).toEqual([['B-123-456-789-012', 0], ['B-123-456-789-012', 25]]);
  await page.locator('#listResult li').nth(1).getByRole('button', { name: 'Copy link' }).click();
  await expect(page.locator('#copyNote')).toHaveText('Link copied.');
  expect(await page.evaluate(() => (window as any).copied)).toBe(new URL('/verify-07.html?odp=' + id(2), page.url()).href);
  await expect(page.locator('#listResult li a').first()).toHaveAttribute('href', /verify-07\.html\?odp=ODP-2026-09-000000001$/);
});

test('empty, unregistered and unreadable owners have their own messages; editing clears them', async ({ page }) => {
  await setup(page);
  await page.goto('/passports-07.html');
  for (const [owner, text] of [['B-111-111-111-111', 'No passports.'], ['B-999-999-999-999', 'That profile is not registered.'], ['B-000-000-000-000', 'Could not read the registry']]) {
    await page.locator('#owner').fill(owner);
    await page.getByRole('button', { name: 'Show passports' }).click();
    await expect(page.locator('#listResult')).toContainText(text);
  }
  await page.locator('#owner').fill('B-111-111-111-112');
  await expect(page.locator('#listResult')).toBeEmpty();
});

test('hosting links show exact hosts; the editor stays hidden without the right wallet', async ({ page }) => {
  await setup(page);
  await page.goto('/passports-07.html');
  await expect(page.locator('#editor')).toBeHidden();
  await page.locator('#passportId').fill('nope');
  await page.getByRole('button', { name: 'Show links' }).click();
  await expect(page.locator('#locResult')).toContainText('Enter a passport ID');
  await page.locator('#passportId').fill(id(999));
  await page.getByRole('button', { name: 'Show links' }).click();
  await expect(page.locator('#locResult')).toContainText('That passport does not exist.');
  await page.locator('#passportId').fill(id(2));
  await page.getByRole('button', { name: 'Show links' }).click();
  await expect(page.locator('#locResult')).toContainText('File: none');
  await page.getByRole('button', { name: 'Connect with WalletConnect' }).click();
  await expect(page.locator('#status')).toContainText('not the issuer');
  await expect(page.locator('#editor')).toBeHidden();
  await page.locator('#passportId').fill(id(1));
  await page.getByRole('button', { name: 'Show links' }).click();
  await expect(page.locator('#locResult')).toContainText('Hosts: files.example.org');
  await expect(page.locator('#locResult a')).toHaveCount(0); // links are shown as text, never opened automatically
});

test('the issuer reviews, confirms and sends changed links; bad addresses never reach the wallet', async ({ page }) => {
  await setup(page);
  await page.goto('/passports-07.html');
  await page.locator('#passportId').fill(id(1));
  await page.getByRole('button', { name: 'Show links' }).click();
  await page.getByRole('button', { name: 'Connect with WalletConnect' }).click();
  await expect(page.locator('#editor')).toBeVisible();
  await expect(page.locator('#dataUrl')).toHaveValue('https://files.example.org/p.json ipfs://bafy');
  for (const [value, text] of [['http://x.org/p.json', 'Each address must start'], ['https://u:p@x.org/', 'Each address must start'], ['https://x.org/' + 'a'.repeat(500), 'longer than 512 bytes']]) {
    await page.locator('#dataUrl').fill(value);
    await page.getByRole('button', { name: 'Review' }).click();
    await expect(page.locator('#status')).toContainText(text);
    await expect(page.locator('#confirmation')).toBeHidden();
  }
  await page.locator('#dataUrl').fill('https://files.example.org/p.json ipfs://bafy');
  await page.getByRole('button', { name: 'Review' }).click();
  await expect(page.locator('#status')).toContainText('Nothing to change');
  await page.locator('#dataUrl').fill('https://new.example.net/p.json');
  await page.locator('#imageUrl').fill('ar://img');
  await page.getByRole('button', { name: 'Review' }).click();
  await expect(page.locator('#summary')).toContainText('Hosts: new.example.net');
  await page.getByRole('button', { name: 'Confirm in wallet' }).click(); // not agreed yet
  expect(await page.evaluate(() => (window as any).sent.length)).toBe(0);
  await page.getByLabel('I understand that this public record is written to the registry.').check();
  await page.getByRole('button', { name: 'Confirm in wallet' }).click();
  await expect(page.locator('#status')).toContainText('Request submitted');
  expect(await page.evaluate(() => (window as any).encoded)).toEqual([['updateLocations', id(1), 'https://new.example.net/p.json', 'ar://img']]);
  expect(await page.evaluate(() => (window as any).sent.length)).toBe(1);
  // a second attempt while the first is not finalized is blocked, not sent
  await page.getByRole('button', { name: 'Review' }).click();
  await page.getByLabel('I understand that this public record is written to the registry.').check();
  await page.getByRole('button', { name: 'Confirm in wallet' }).click();
  await expect(page.locator('#status')).toContainText('outcome is unknown or still pending');
  expect(await page.evaluate(() => (window as any).sent.length)).toBe(1);
});

test('Edit links on a listed passport loads its hosting links', async ({ page }) => {
  await setup(page);
  await page.goto('/passports-07.html');
  await page.locator('#owner').fill(WALLET);
  await page.getByRole('button', { name: 'Show passports' }).click();
  await page.locator('#listResult li').first().getByRole('button', { name: 'Edit links' }).click();
  await expect(page.locator('#passportId')).toHaveValue(id(1));
  await expect(page.locator('#locResult')).toContainText('Hosts: files.example.org');
});

test('an edit is refused when the links changed on chain after they were loaded', async ({ page }) => {
  await setup(page);
  await page.goto('/passports-07.html');
  await page.locator('#passportId').fill(id(1));
  await page.getByRole('button', { name: 'Show links' }).click();
  await page.getByRole('button', { name: 'Connect with WalletConnect' }).click();
  await page.locator('#dataUrl').fill('https://new.example.net/p.json');
  await page.getByRole('button', { name: 'Review' }).click();
  await page.evaluate(() => { (window as any).__drift = true; }); // an agent changes the image link meanwhile
  await page.getByLabel('I understand that this public record is written to the registry.').check();
  await page.getByRole('button', { name: 'Confirm in wallet' }).click();
  await expect(page.locator('#status')).toContainText('changed on chain after you loaded them');
  expect(await page.evaluate(() => (window as any).sent.length)).toBe(0);
});

test('a failed next page keeps the rows already shown and a retry resumes at the same offset', async ({ page }) => {
  await setup(page);
  await page.goto('/passports-07.html');
  await page.locator('#owner').fill(WALLET);
  await page.getByRole('button', { name: 'Show passports' }).click();
  await expect(page.locator('#listResult li')).toHaveCount(25);
  await page.evaluate(() => { (window as any).__failMore = true; });
  await page.getByRole('button', { name: 'Show more' }).click();
  await expect(page.locator('#copyNote')).toContainText('Could not read the registry');
  await expect(page.locator('#listResult li')).toHaveCount(25);
  await expect(page.getByRole('button', { name: 'Show more' })).toBeVisible();
  await page.evaluate(() => { (window as any).__failMore = false; });
  await page.getByRole('button', { name: 'Show more' }).click();
  await expect(page.locator('#listResult li')).toHaveCount(30);
  await expect(page.locator('#copyNote')).toBeEmpty();
  await expect(page.getByRole('button', { name: 'Show more' })).toBeHidden();
});

test('the passport field is locked while a request is in flight, so the outcome stays with that passport', async ({ page }) => {
  await setup(page);
  await page.goto('/passports-07.html');
  await page.evaluate(() => { const w = window as any; w.hold = new Promise(r => { w.release = r; }); });
  await page.locator('#passportId').fill(id(1));
  await page.getByRole('button', { name: 'Show links' }).click();
  await page.getByRole('button', { name: 'Connect with WalletConnect' }).click();
  await page.locator('#dataUrl').fill('https://new.example.net/p.json');
  await page.getByRole('button', { name: 'Review' }).click();
  await page.getByLabel('I understand that this public record is written to the registry.').check();
  await page.getByRole('button', { name: 'Confirm in wallet' }).click();
  await expect(page.locator('#passportId')).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Show links' })).toBeDisabled();
  await page.evaluate(() => (window as any).release());
  await expect(page.locator('#status')).toContainText('Request submitted');
  await expect(page.locator('#passportId')).toBeEnabled();
});

test('row actions are locked while sending and recovery shows only for the passport and wallet it belongs to', async ({ page }) => {
  await setup(page);
  await page.goto('/passports-07.html');
  await page.locator('#owner').fill(WALLET);
  await page.getByRole('button', { name: 'Show passports' }).click();
  await page.locator('#listResult li').first().getByRole('button', { name: 'Edit links' }).click();
  await page.getByRole('button', { name: 'Connect with WalletConnect' }).click();
  await page.evaluate(() => { const w = window as any; w.hold = new Promise((_, reject) => { w.fail = () => reject(new Error('relay lost')); }); });
  await page.locator('#dataUrl').fill('https://new.example.net/p.json');
  await page.getByRole('button', { name: 'Review' }).click();
  await page.getByLabel('I understand that this public record is written to the registry.').check();
  await page.getByRole('button', { name: 'Confirm in wallet' }).click();
  await expect(page.locator('#listResult li').nth(2).getByRole('button', { name: 'Edit links' })).toBeDisabled();
  await page.locator('#listResult li').nth(2).getByRole('button', { name: 'Edit links' }).dispatchEvent('click');
  await expect(page.locator('#passportId')).toHaveValue(id(1));
  await page.evaluate(() => (window as any).fail());
  await expect(page.locator('#status')).toContainText('outcome is unknown');
  await expect(page.getByRole('button', { name: 'I checked my wallet' })).toBeVisible();
  await page.locator('#listResult li').nth(2).getByRole('button', { name: 'Edit links' }).click(); // another passport
  await expect(page.locator('#passportId')).toHaveValue(id(3));
  await expect(page.locator('#locResult')).toContainText('Hosts:');
  await expect(page.getByRole('button', { name: 'I checked my wallet' })).toBeHidden();
  const journal = await page.evaluate(() => ({ ...localStorage }));
  await page.locator('#forget').dispatchEvent('click');
  expect(await page.evaluate(() => ({ ...localStorage }))).toEqual(journal);
  await page.locator('#listResult li').first().getByRole('button', { name: 'Edit links' }).click(); // back to the first
  await expect(page.locator('#passportId')).toHaveValue(id(1));
  await expect(page.getByRole('button', { name: 'I checked my wallet' })).toBeVisible();
  await page.getByRole('button', { name: 'I checked my wallet' }).click();
  await expect(page.locator('#status')).toContainText('unknown attempt was cleared');
});
