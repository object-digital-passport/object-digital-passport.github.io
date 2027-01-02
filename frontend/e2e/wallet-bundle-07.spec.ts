import { test, expect } from '@playwright/test';

test('published WalletConnect bundle loads without requesting a wallet or a network', async ({ page }) => {
  const externalRequests: string[] = [];
  await page.route(/^https?:\/\/(?!127\.0\.0\.1(?::|\/)).*/, route => {
    externalRequests.push(route.request().url());
    return route.abort();
  });
  await page.route('**/wallet-bundle-test', route => route.fulfill({
    contentType: 'text/html', body: '<!doctype html><title>Wallet bundle test</title>',
  }));
  await page.goto('/wallet-bundle-test');
  await page.addScriptTag({ url: '/backend/js/odp-wallet-wc.bundle.js' });
  const result = await page.evaluate(async () => {
    const wallet = window as any;
    const restored = await wallet.odpWalletConnectTryRestoreSession();
    let error = '';
    try { await wallet.odpWalletConnectConnect(); }
    catch (e) { error = String((e as Error).message); }
    await wallet.odpWalletConnectDisconnect();
    return { restored, error, active: wallet.odpWalletConnectIsActive(), provider: wallet.odpWalletConnectGetEip1193() };
  });
  expect(result.restored).toBeNull();
  expect(result.error).toContain('WalletConnect is not configured');
  expect(result.active).toBe(false);
  expect(result.provider).toBeNull();
  expect(externalRequests).toEqual([]);
});

test('a relay that refuses this site ends the connection attempt and closes the dialog', async ({ page }) => {
  await page.route(/^https?:\/\/(?!127\.0\.0\.1(?::|\/)).*/, route => route.abort());
  await page.routeWebSocket(/relay\.walletconnect\./, ws => {
    setTimeout(() => ws.close({ code: 3000, reason: 'Unauthorized: origin not allowed' }), 500);
  });
  await page.route('**/wallet-bundle-test', route => route.fulfill({
    contentType: 'text/html', body: '<!doctype html><title>Wallet bundle test</title>',
  }));
  await page.goto('/wallet-bundle-test');
  await page.evaluate(() => { (window as any).ODP_WALLETCONNECT_PROJECT_ID = '0'.repeat(32); });
  await page.addScriptTag({ url: '/backend/js/odp-wallet-wc.bundle.js' });

  // Twice: a failed attempt must not break the next click.
  for (let attempt = 0; attempt < 2; attempt++) {
    const error = await page.evaluate(() => (window as any).odpWalletConnectConnect()
      .then(() => 'connected', (e: Error) => e.message));
    expect(error).toContain('code: 3000');
    await expect(page.locator('w3m-modal.open')).toHaveCount(0);
    expect(await page.evaluate(() => (window as any).odpWalletConnectGetEip1193())).toBeNull();
  }
});
