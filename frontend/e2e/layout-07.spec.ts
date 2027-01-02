import {test,expect} from '@playwright/test';
for(const width of [320,390,521,1440]) test(`0.7 pages fit a ${width}px viewport`,async({page},testInfo)=>{
  await page.setViewportSize({width,height:900});
  await page.route(/^https?:\/\/(?!127\.0\.0\.1(?::|\/)).*/,route=>route.abort());
  await page.addInitScript(()=>localStorage.setItem('odp_locale','en'));
  for(const name of ['index','verify-07','profile-07','issue-07','release-07','passports-07']){
    await page.goto('/'+name+'.html');await expect(page.locator('h1').first()).toBeVisible();
    const sizes=await page.evaluate(()=>({page:document.documentElement.scrollWidth,viewport:document.documentElement.clientWidth}));
    expect(sizes.page,`${name} horizontal overflow`).toBeLessThanOrEqual(sizes.viewport);
    const overflowingFiles=await page.locator('input[type="file"]:visible').evaluateAll(elements=>elements.filter(el=>el.getBoundingClientRect().right>document.documentElement.clientWidth).map(el=>el.id));
    expect(overflowingFiles,`${name} file fields outside viewport`).toEqual([]);
    const visibleHidden=await page.locator('[hidden]').evaluateAll(elements=>elements.filter(el=>getComputedStyle(el).display!=='none').map(el=>el.id||el.tagName));
    expect(visibleHidden,`${name} hidden elements`).toEqual([]);
    if(width===390 && ['index','issue-07','verify-07'].includes(name))await page.screenshot({path:testInfo.outputPath('odp-'+name+'-mobile.png'),fullPage:true,animations:'disabled'});
  }
});

for (const width of [768, 1440, 1920]) {
  for (const locale of ['en', 'ru']) {
    test(`0.7 pages share one desktop column at ${width}px in ${locale}`, async ({ page }, testInfo) => {
      await page.setViewportSize({ width, height: 1000 });
      await page.route(/^https?:\/\/(?!127\.0\.0\.1(?::|\/)).*/, route => route.abort());
      await page.addInitScript(locale => localStorage.setItem('odp_locale', locale), locale);

      for (const route of ['verify', 'profile', 'issue', 'release', 'passports']) {
        await page.goto(`/${route}-07.html`);
        await expect(page.locator('#language')).toHaveValue(locale);
        if (width === 1440 && locale === 'ru') {
          await page.screenshot({ path: testInfo.outputPath(`${route}-desktop.png`), animations: 'disabled' });
        }

        const layout = await page.evaluate(() => {
          const box = (selector: string) => document.querySelector(selector)!.getBoundingClientRect();
          const header = box('.page > header');
          const nav = box('.page > .nav');
          const cards = Array.from(document.querySelectorAll('.page > .card'), card => card.getBoundingClientRect());
          const language = document.querySelector<HTMLSelectElement>('#language')!;
          // every visible block in a card sits on the card's centre axis; buttons fill the column
          const items = Array.from(document.querySelectorAll<HTMLElement>('.card-body > *'))
            .map(item => ({ item, r: item.getBoundingClientRect(), c: item.parentElement!.getBoundingClientRect() }))
            .filter(({ r }) => r.width > 0 && r.height > 0);
          return {
            centered: Math.abs((header.left + header.right) / 2 - document.documentElement.clientWidth / 2),
            edgeMismatch: Math.max(...[nav, ...cards].flatMap(item =>
              [Math.abs(item.left - header.left), Math.abs(item.right - header.right)])),
            // the header is an inset surface: 24px padding + 1px border on each side
            languageRight: Math.abs(header.right - language.parentElement!.getBoundingClientRect().right - 25),
            languageBackground: getComputedStyle(language).backgroundColor,
            offAxis: items.filter(({ r, c }) => Math.abs((r.left + r.right) - (c.left + c.right)) > 2).map(({ item }) => item.id || item.tagName),
            buttonWidths: [...new Set(items.filter(({ item }) => item.matches('.btn')).map(({ r }) => Math.round(r.width)))].filter(w => w !== 440),
            overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          };
        });

        expect.soft(layout.centered, route + ' centered column').toBeLessThanOrEqual(1);
        expect.soft(layout.edgeMismatch, route + ' shared edges').toBeLessThanOrEqual(1);
        expect.soft(layout.languageRight, route + ' aligned language picker').toBeLessThanOrEqual(1);
        expect.soft(layout.languageBackground, route + ' language picker background').toBe('rgba(0, 0, 0, 0)');
        expect.soft(layout.offAxis, route + ' off the centre axis').toEqual([]);
        expect.soft(layout.buttonWidths, route + ' button widths other than the column').toEqual([]);
        expect.soft(layout.overflow, route + ' horizontal overflow').toBeLessThanOrEqual(0);
      }
    });
  }
}

test('Russian headings stay clear of the language picker at 320px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await page.route(/^https?:\/\/(?!127\.0\.0\.1(?::|\/)).*/, route => route.abort());
  await page.addInitScript(() => localStorage.setItem('odp_locale', 'ru'));
  for (const name of ['verify-07', 'profile-07', 'issue-07', 'release-07']) {
    await page.goto('/' + name + '.html');
    await expect(page.locator('#language')).toHaveValue('ru');
    const r = await page.evaluate(() => {
      const h = document.querySelector('.page > header h1')!;
      const range = document.createRange(); range.selectNodeContents(h);
      const t = range.getBoundingClientRect(), l = document.querySelector('.odp-lang-wrap')!.getBoundingClientRect();
      return { clear: t.right <= l.left + 1 || t.bottom <= l.top + 1 || t.top >= l.bottom - 1 };
    });
    expect(r.clear, name + ' heading clear of language picker').toBe(true);
  }
});
