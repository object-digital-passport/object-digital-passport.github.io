import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';

test('downloads only confirmed profile fields and clears the action when the wallet changes', async ({ page }) => {
  const creatorId = 'P-000-000-000-001', wallet = '0x' + '1'.repeat(40);
  const profile = { creatorId, wallet, typePrefix: '0x50', note: 'private fixture' };
  await page.route('**/ethers@5.7.2/**', route => route.abort());
  await page.route('**/backend/js/odp-v07-reader.js', route => route.fulfill({
    contentType: 'application/javascript',
    body: 'window.ODPV07Reader = { open: async () => ({ readProfileByWallet: async () => ({ profile: ++window.profileReads === 1 ? window.mockProfile : null }) }) };'
  }));
  await page.addInitScript(([wallet, profile]: any) => {
    localStorage.setItem('odp_locale', 'en');
    const mock = window as any;
    mock.mockProfile = profile;
    mock.profileReads = 0;
    mock.ethers = { utils: { isAddress: () => true }, providers: { Web3Provider: class {} } };
    mock.odpWalletConnectConnect = async () => ({
      on(event: string, callback: () => void) {
        if (event === 'accountsChanged') mock.changeAccount = callback;
      },
      async request({ method }: { method: string }) {
        if (method === 'eth_accounts') return [wallet];
        if (method === 'eth_chainId') return '0x89';
        throw new Error('Unexpected wallet request: ' + method);
      }
    });
    const fillText = CanvasRenderingContext2D.prototype.fillText;
    mock.cardText = [];
    CanvasRenderingContext2D.prototype.fillText = function (...args) {
      mock.cardText.push(args[0]);
      fillText.apply(this, args);
    };
  }, [wallet, profile] as const);
  await page.goto('/profile-07.html');
  const connect = page.getByRole('button', { name: 'Connect with WalletConnect' });
  const downloadCard = page.getByRole('button', { name: 'Download profile card' });
  await expect(downloadCard).toBeHidden();
  await connect.click();
  await expect(page.getByText('Registered profile: ' + creatorId)).toBeVisible();
  const downloaded = page.waitForEvent('download');
  await downloadCard.click();
  const file = await downloaded;
  expect(file.suggestedFilename()).toBe('odp-profile-' + creatorId + '.png');
  const png = await readFile((await file.path())!);
  expect(png.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
  expect(await page.evaluate(() => (window as any).cardText)).toEqual([
    'ODP 0.7 · Polygon · Profile', creatorId, 'P — expert or institution', 'Wallet address', wallet
  ]);

  await page.evaluate(() => (window as any).changeAccount());
  await expect(downloadCard).toBeHidden();
  await connect.click();
  await expect(page.getByText('Wallet ready. Choose a profile type.')).toBeVisible();
  await expect(downloadCard).toBeHidden();
});

for (const locale of ['en', 'ru']) test(`registered profile ID stays whole and clear of the download button (${locale})`, async ({ page }) => {
  const creatorId = 'P-000-000-000-001', wallet = '0x' + '1'.repeat(40);
  await page.route('**/ethers@5.7.2/**', route => route.abort());
  await page.route('**/backend/js/odp-v07-reader.js', route => route.fulfill({
    contentType: 'application/javascript',
    body: 'window.ODPV07Reader = { open: async () => ({ readProfileByWallet: async () => ({ profile: window.mockProfile }) }) };'
  }));
  await page.addInitScript(([creatorId, wallet, locale]) => {
    localStorage.setItem('odp_locale', locale);
    const mock = window as any;
    mock.mockProfile = { creatorId, wallet, typePrefix: '0x50' };
    mock.ethers = { utils: { isAddress: () => true }, providers: { Web3Provider: class {} } };
    mock.odpWalletConnectConnect = async () => ({
      on() {},
      async request({ method }: { method: string }) { return method === 'eth_accounts' ? [wallet] : '0x89'; }
    });
  }, [creatorId, wallet, locale]);
  await page.goto('/profile-07.html');
  await page.locator('#connect').click();
  await expect(page.locator('#downloadProfileCard')).toBeVisible();
  for (const width of [320, 375, 575]) {
    await page.setViewportSize({ width, height: 700 });
    expect(await page.evaluate(() => {
      const id = document.querySelector('#status span')!;
      return {
        id: id.textContent,
        idLines: id.getClientRects().length,
        gap: Math.round(document.getElementById('downloadProfileCard')!.getBoundingClientRect().top - document.getElementById('status')!.getBoundingClientRect().bottom),
        overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
        offAxis: Array.from(document.querySelectorAll<HTMLElement>('.card-body > *'), item => [item.id, item.getBoundingClientRect(), item.parentElement!.getBoundingClientRect()] as const)
          .filter(([, r, c]) => r.width > 0 && Math.abs((r.left + r.right) - (c.left + c.right)) > 2).map(([id]) => id)
      };
    }), `${width}px`).toEqual({ id: creatorId, idLines: 1, gap: 16, overflow: false, offAxis: [] });
  }
});

test('profile registration asks once and retains an uncertain submission', async ({ page }) => {
  await page.route('**/ethers@5.7.2/**', route => route.abort());
  await page.route('**/backend/js/odp-v07-reader.js', route => route.fulfill({ contentType:'application/javascript', body:`window.ODPV07Reader={open:async()=>({readProfileByWallet:async()=>({profile:null})})};` }));
  await page.addInitScript(() => {
    localStorage.setItem('odp_locale', 'en');
    const wallet = '0x' + '1'.repeat(40);
    (window as any).sent = 0;
    (window as any).ethers = { utils: { isAddress: () => true, Interface: class { encodeFunctionData() { return '0x1234'; } } }, providers: { Web3Provider: class {} } };
    (window as any).odpWalletConnectConnect = async () => ({ on() {}, request: async ({method}: {method:string}) => {
      if (method === 'eth_requestAccounts' || method === 'eth_accounts') return [wallet];
      if (method === 'eth_chainId') return '0x89';
      if (method === 'eth_getCode') return '0x';
      if (method === 'eth_estimateGas') return '0x10000';
      if (method === 'eth_sendTransaction') { (window as any).sent++; throw new Error('uncertain'); }
      throw new Error('unexpected request');
    } });
  });
  await page.goto('/profile-07.html');
  await page.getByRole('button', { name:'Connect with WalletConnect' }).click();
  await expect(page.getByText('Wallet ready. Choose a profile type.')).toBeVisible();
  await page.getByRole('button', { name:'Review registration' }).click();
  await page.getByLabel('I understand and want to register this profile.').check();
  await page.getByRole('button', { name:'Register profile' }).click();
  await expect(page.getByText(/previous registration may still be pending/)).toBeVisible();
  await page.getByRole('button', { name:'Disconnect wallet' }).click();
  await page.getByRole('button', { name:'Connect with WalletConnect' }).click();
  await page.getByRole('button', { name:'Review registration' }).click();
  await page.getByLabel('I understand and want to register this profile.').check();
  await page.getByRole('button', { name:'Register profile' }).click();
  await expect.poll(() => page.evaluate(() => (window as any).sent)).toBe(1);
});

test('mobile wallet is selected explicitly and account changes invalidate the session', async ({page}) => {
  await page.route('**/ethers@5.7.2/**', route=>route.abort());
  await page.route('**/backend/js/odp-wallet-wc-loader.js', route=>route.fulfill({contentType:'application/javascript',body:'window.odpEnsureWalletConnectBundle=async()=>{};'}));
  await page.route('**/backend/js/odp-v07-reader.js', route=>route.fulfill({contentType:'application/javascript',body:'window.ODPV07Reader={open:async()=>({readProfileByWallet:async()=>({profile:null})})};'}));
  await page.addInitScript(()=>{
    localStorage.setItem('odp_locale','en');
    const wallet='0x'+'1'.repeat(40), handlers:any={};
    (window as any).ethers={utils:{isAddress:()=>true},providers:{Web3Provider:class {}}};
    const mobile={on:(name:string,fn:Function)=>{handlers[name]=fn;},request:async({method}:{method:string})=>{if(method==='eth_accounts')return [wallet];if(method==='eth_chainId')return '0x89';throw Error('unexpected');}};
    (window as any).odpWalletConnectConnect=async()=>mobile;
    (window as any).changeMobileAccount=()=>handlers.accountsChanged([]);
  });
  await page.goto('/profile-07.html');
  await page.getByRole('button',{name:'Connect with WalletConnect'}).click();
  await expect(page.getByText('Wallet ready. Choose a profile type.')).toBeVisible();
  await page.evaluate(()=>(window as any).changeMobileAccount());
  await expect(page.getByText('Wallet changed. Connect again.')).toBeVisible();
  await expect(page.getByLabel('Profile type')).toBeHidden();
});

test('each profile type is reviewed and changing it clears confirmation', async ({page}) => {
  await page.route('**/ethers@5.7.2/**', route => route.abort());
  await page.route('**/backend/js/odp-v07-reader.js', route => route.fulfill({contentType:'application/javascript',body:'window.ODPV07Reader={open:async()=>({readProfileByWallet:async()=>({profile:null})})};'}));
  await page.addInitScript(() => {
    localStorage.setItem('odp_locale','en'); const wallet='0x'+'1'.repeat(40);
    (window as any).ethers={utils:{isAddress:()=>true},providers:{Web3Provider:class {}}};
    (window as any).odpWalletConnectConnect=async()=>({on(){},request:async({method}:{method:string})=>{if(method==='eth_requestAccounts'||method==='eth_accounts')return [wallet];if(method==='eth_chainId')return '0x89';throw Error('unexpected');}});
  });
  await page.goto('/profile-07.html');
  await page.getByRole('button',{name:'Connect with WalletConnect'}).click();
  for(const [role,label] of [['C','individual creator'],['B','brand'],['P','expert or institution'],['M','museum']]) {
    await page.getByLabel('Profile type').selectOption(role);
    await expect(page.locator('#confirmation')).toBeHidden();
    await page.getByRole('button',{name:'Review registration'}).click();
    await expect(page.locator('#selection')).toContainText(`${role} — ${label}`);
    await expect(page.getByLabel('I understand and want to register this profile.')).not.toBeChecked();
    await page.getByLabel('I understand and want to register this profile.').check();
  }
});
