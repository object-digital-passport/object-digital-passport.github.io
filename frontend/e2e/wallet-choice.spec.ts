import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.route(/^https?:\/\/(?!127\.0\.0\.1(?::|\/)).*/, route => route.abort());
});

for (const route of ['profile', 'issue', 'release', 'document', 'affiliation', 'passports']) {
  test(`${route} only offers WalletConnect and can retry a failed connection`, async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('odp_locale', 'ru');
      let attempts = 0;
      const fake = {
        ethereum: { request: () => { throw new Error('Injected wallet must not be used'); } },
        odpWalletConnectConnect: async () => { attempts++; throw new Error('Wallet closed'); },
        odpTestAttempts: () => attempts,
      };
      Object.assign(window, fake);
    });
    await page.goto(`/${route}-07.html`);
    const connect = page.getByRole('button', { name: 'Подключить через WalletConnect' });
    await expect(connect).toBeVisible();
    await expect(page.getByRole('button', { name: /Safe App|^Подключить кошелёк$/ })).toHaveCount(0);
    expect(await page.evaluate(() => (window as any).odpTestAttempts())).toBe(0);
    await connect.click();
    await expect(page.getByRole('status')).toContainText('Не удалось подключиться');
    await expect(connect).toBeEnabled();
    await connect.click();
    await expect.poll(() => page.evaluate(() => (window as any).odpTestAttempts())).toBe(2);
  });
}
