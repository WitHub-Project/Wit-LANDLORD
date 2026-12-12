// 設計書9章「そのほかの確認項目」
import { expect, test } from '@playwright/test';
import { BG } from '../packages/core/src/index';
import { STEPS, expectNoBrokenText, go, openWith, sample } from './helpers';

test.describe('見本8件を7画面で開いても、計算の失敗が出ない', () => {
  for (const b of BG)
    test(`${b.id} @cross`, async ({ page }) => {
      await openWith(page, sample(b.id), 'why');
      for (const s of STEPS) {
        await go(page, s);
        await expectNoBrokenText(page);
      }
    });
});

test('幅390pxと1100pxで、横スクロールが出ない @cross', async ({ page }) => {
  for (const width of [390, 1100]) {
    await page.setViewportSize({ width, height: 800 });
    await openWith(page, sample('tax'), 'why');
    for (const s of [...STEPS, 'contact', 'external', 'privacy']) {
      await page.evaluate((h) => (location.hash = h), s);
      await page.waitForTimeout(50);
      const over = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(over, `${s} @ ${width}px`).toBeLessThanOrEqual(0);
    }
  }
});

test('値段・家賃・経費・空室を空欄にしても、判断・未来・助言が壊れない', async ({ page }) => {
  await openWith(page, { ...sample('old'), price: '', rent: '', opex: '', vac: '', market: '' }, 'result');
  for (const s of ['result', 'story', 'advice']) {
    await go(page, s);
    await expectNoBrokenText(page);
  }
  await go(page, 'result');
  await expect(page.locator('.stamp')).toContainText('見送り');
  await expect(page.locator('#verdict')).toContainText('物件の価格か家賃が入っていません');
});

test('全角数字（５０００）とカンマを入れても計算できる @cross', async ({ page }) => {
  await openWith(page, sample('old'), 'home');
  await page.locator('#i-price').fill('５，０００');
  await expect(page.locator('#i-price')).toHaveValue('5,000');
  await go(page, 'money');
  await expect(page.locator('#loan')).toContainText('5,350万円');
});

test('物件の種類を「持ち家」に変えると、値段欄の名前が変わり、諸費用欄が消える', async ({ page }) => {
  await openWith(page, sample('old'), 'home');
  await expect(page.locator('#i-fees')).toBeVisible();
  await page.locator('#i-type').selectOption('owned');
  await expect(page.getByLabel('もし売ったら、手元に残る額')).toBeVisible();
  await expect(page.locator('#i-fees')).toHaveCount(0);
});

test('つまみで値段を下げると判定が変わり、くらべる表に残る（最新5件）', async ({ page }) => {
  await openWith(page, sample('old'), 'result');
  await expect(page.locator('.stamp')).toContainText('条件つき');
  const slider = page.locator('#t-price');
  await slider.fill('600');
  await expect(page.locator('.stamp')).toContainText('適正');
  await expect(page.locator('#mini')).toContainText('適正');
  for (let i = 0; i < 6; i++) await page.locator('#t-save').click();
  await expect(page.locator('#cmp tbody tr')).toHaveCount(5);
  await expect(page.locator('#cmp tbody tr').first()).toContainText('案2');
  await page.locator('#t-reset').click();
  await expect(page.locator('.stamp')).toContainText('条件つき');
});

test('「きびしければ」で見出しの金額が変わり、再読み込みすると「ふつうなら」に戻る', async ({ page }) => {
  await openWith(page, sample('old'), 'story');
  const base = await page.locator('#s-story h2').innerText();
  await page.locator('#seg [data-s="bad"]').click();
  await expect(page.locator('#seg [data-s="bad"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#s-story h2')).not.toHaveText(base);
  await page.reload();
  await expect(page.locator('#seg [data-s="base"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#s-story h2')).toHaveText(base);
});

test('再読み込みしても、入力・くらべる表・チェックが残る @cross', async ({ page }) => {
  await openWith(page, sample('grow'), 'you');
  await page.locator('#i-age').fill('44');
  await go(page, 'result');
  await page.locator('#t-save').click();
  await go(page, 'advice');
  const first = page.locator('#adv label.chk input').first();
  await first.check();
  await page.reload();
  await expect(first).toBeChecked();
  await go(page, 'result');
  await expect(page.locator('#cmp tbody tr')).toHaveCount(1);
  await go(page, 'you');
  await expect(page.locator('#i-age')).toHaveValue('44');
});

test('自由記入に「営業」「節税」「妻が反対」「頭金なし」を入れると、対応する4つの助言が出る', async ({
  page,
}) => {
  await openWith(page, sample('old'), 'why');
  await page.locator('#memo').fill('営業の人に節税になると言われた。妻が反対している。頭金なしでいいらしい');
  await go(page, 'advice');
  const memo = page.locator('#adv .blk').filter({ hasText: '書いてくれた事情について' });
  for (const t of [
    '急がされているときこそ、持ち帰る',
    '節税を理由にする前に',
    '家族と同じ画面を見て決める',
    '「頭金なし」は、借金が多いという意味',
  ])
    await expect(memo).toContainText(t);
});

test('自由記入に <b> などのタグを入れても、文字のまま表示される', async ({ page }) => {
  const evil = '<b>太字</b><img src=x onerror="window.__xss=1">';
  await openWith(page, { ...sample('old'), memo: evil, eventName: '<script>window.__xss=1</script>' }, 'why');
  await expect(page.locator('#memo')).toHaveValue(evil);
  await go(page, 'advice');
  expect(await page.evaluate(() => (window as unknown as { __xss?: number }).__xss)).toBeUndefined();
  expect(await page.locator('main b:text("太字")').count()).toBe(0);
});

test('背景を選び直すと見本の数字に入れかわり、書きかえた欄は残る', async ({ page }) => {
  await openWith(page, sample('old'), 'you', { touched: {} });
  await page.locator('#i-savings').fill('999');
  await go(page, 'why');
  await page.locator('[data-bg="grow"]').click();
  await expect(page.locator('[data-bg="grow"]')).toHaveAttribute('aria-pressed', 'true');
  await go(page, 'you');
  await expect(page.locator('#i-savings')).toHaveValue('999');
  await expect(page.locator('#i-age')).toHaveValue('42');
});

test('手順バーで移動でき、現在の画面と通った画面が示される', async ({ page }) => {
  await openWith(page, sample('old'), 'why', { seen: 0 });
  await page.locator('#nav a', { hasText: 'お金' }).click();
  await expect(page.locator('#s-money')).toBeVisible();
  await expect(page.locator('#nav a[aria-current="step"]')).toHaveText('お金');
  await page.goBack();
  await expect(page.locator('#s-why')).toBeVisible();
  await expect(page.locator('#nav a.done')).toHaveText(['あなた', '物件', 'お金']);
});

test('名義を法人（新設）にすると欄が増え、名義によるちがいの表が出る', async ({ page }) => {
  await openWith(page, sample('tax'), 'money');
  await page.locator('#i-buyer').selectOption('corp');
  await page.locator('#i-corpNew').check();
  await expect(page.locator('#i-corpSetup')).toBeVisible();
  await expect(page.locator('#i-corpCost')).toBeVisible();
  await go(page, 'result');
  await expect(page.locator('#verdict')).toContainText('法人をつくる費用');
  await page.locator('summary', { hasText: 'くわしい数字' }).click();
  await expect(page.locator('#detail')).toContainText('名義によるちがい');
  await expect(page.locator('#detail')).toContainText('法人の手元に残る額');
  // 助言は上位5つだけ出るので、名義の助言が出るかは条件による（単体テストで確かめる）
  await go(page, 'advice');
  await expectNoBrokenText(page);
});

test('結果を文章でコピーできる', async ({ page, context, browserName }) => {
  test.skip(browserName !== 'chromium');
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await openWith(page, sample('grow'), 'advice');
  await page.locator('#cp').click();
  await expect(page.locator('#cpn')).toHaveText('コピーしました');
  const text = await page.evaluate(() => navigator.clipboard.readText());
  expect(text).toContain('【大家さんになる前に・判定結果】');
  expect(text).toContain('判定：適正（95点）');
});

test('ダークモードでも表示が崩れない', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await openWith(page, sample('old'), 'story');
  const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  expect(bg).toBe('rgb(20, 23, 28)');
  await expect(page.locator('#chart path').first()).toBeVisible();
  await expectNoBrokenText(page);
});
