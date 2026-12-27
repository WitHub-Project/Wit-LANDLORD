// 設計書9章「そのほかの確認項目」
import { expect, test } from '@playwright/test';
import { BG } from '../packages/core/src/index';
import { STEPS, expectNoBrokenText, fillMemo, go, openWith, sample } from './helpers';

const INFO_PAGES = [
  'monthly-deficit',
  'yield',
  'rate-rise',
  'contact',
  'external',
  'privacy',
  'guide',
  'criteria',
  'faq',
  'about',
  'terms',
  'settings',
];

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

test('幅360px・390px・1100pxで、横スクロールが出ない @cross', async ({ page }) => {
  for (const width of [360, 390, 1100]) {
    await page.setViewportSize({ width, height: 800 });
    await openWith(page, sample('tax'), 'why');
    for (const s of [...STEPS, ...INFO_PAGES]) {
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
  await expect(page.getByLabel('もし売ったら、手元に残る額', { exact: true })).toBeVisible();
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
  await fillMemo(page, '営業の人に節税になると言われた。妻が反対している。頭金なしでいいらしい');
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
  // 夜の配色は、目が疲れにくいよう真っ黒より少し明るい色（Issue #8）
  expect(bg).toBe('rgb(31, 35, 41)');
  await expect(page.locator('#chart path').first()).toBeVisible();
  await expectNoBrokenText(page);
});

test('ヘッダー: 左にサイト名、右に Wit LANDLORD のロゴ。ロゴを押すとホーム（背景）へ。右上のお問い合わせはない @cross', async ({
  page,
}) => {
  await openWith(page, sample('old'), 'money');
  const name = await page.locator('.brand .home-link').boundingBox();
  const logo = page.locator('.brand-logo');
  const box = await logo.boundingBox();
  expect(name!.x).toBeLessThan(box!.x);
  await expect(page.locator('header a', { hasText: 'お問い合わせ' })).toHaveCount(0);
  await logo.click();
  await expect(page.locator('#s-why')).toBeVisible();
});

test('スクロールしても、PCはヘッダーと手順バーが、スマホは手順バーが上に残る（DEC-034）', async ({
  page,
}) => {
  await openWith(page, sample('old'), 'why');
  for (const width of [390, 1100])
    for (const s of [...STEPS, ...INFO_PAGES]) {
      await page.setViewportSize({ width, height: 700 });
      await page.evaluate((h) => (location.hash = h), s);
      await page.waitForTimeout(50);
      await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
      await page.waitForTimeout(30);
      const top = await page.evaluate(() => [
        Math.round(document.querySelector('.brand-logo')!.getBoundingClientRect().top),
        Math.round(document.querySelector('#nav')!.getBoundingClientRect().top),
      ]);
      if (width < 600) {
        // スマホ: 下へ進むあいだは、サイト名の行が上に隠れて、手順バーだけが残る（DEC-034）
        expect(top[0], s).toBeLessThan(0);
        expect(top[1], s).toBe(0);
      } else {
        expect(top[0], s).toBeGreaterThanOrEqual(0);
        expect(top[1], s).toBeLessThan(100);
      }
    }
});

test('上部のヘッダーは以前の1.5倍の高さ。幅360pxでも横にはみ出さない（Issue #10）', async ({ page }) => {
  for (const [width, height, font] of [
    [1200, 147, 30],
    [390, 134, 20],
    [360, 134, 18],
  ]) {
    await page.setViewportSize({ width, height: 800 });
    await openWith(page, sample('old'), 'money');
    const r = await page.evaluate(() => ({
      h: document.querySelector('header.top')!.getBoundingClientRect().height,
      font: parseFloat(getComputedStyle(document.querySelector('.brand-l b')!).fontSize),
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    }));
    expect(Math.round(r.h), `${width}`).toBe(height);
    expect(r.font, `${width}`).toBeGreaterThanOrEqual(font);
    expect(r.overflow, `${width}`).toBe(0);
  }
});

test('ホーム画面の下に、使い方〜外部送信と設定への案内があり、それぞれ開ける', async ({ page }) => {
  await openWith(page, sample('old'), 'why');
  const menu = page.locator('footer .foot-menu a');
  await expect(menu).toHaveText([
    '使い方',
    'よくある質問',
    'このサイトについて',
    '設定',
    'プライバシーポリシー',
    'サイト利用について',
    'お問い合わせ',
    '外部送信について',
  ]);
  for (const [label, id] of [
    ['使い方', 'guide'],
    ['よくある質問', 'faq'],
    ['このサイトについて', 'about'],
    ['設定', 'settings'],
    ['プライバシーポリシー', 'privacy'],
    ['サイト利用について', 'terms'],
    ['お問い合わせ', 'contact'],
    ['外部送信について', 'external'],
  ]) {
    await go(page, 'why');
    await page.locator('footer .foot-menu a', { hasText: label }).click();
    await expect(page.locator(`#s-${id}`)).toBeVisible();
    await page.locator(`#s-${id} button`, { hasText: '戻る' }).last().click();
    await expect(page.locator('#s-why')).toBeVisible();
  }
});

test('設定で画面の色を夜・昼に変えられ、再読み込みしても残る', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await openWith(page, sample('old'), 'settings');
  await expect(page.locator('[data-theme-choice="auto"]')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('[data-theme-choice="dark"]').click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect
    .poll(() => page.evaluate(() => getComputedStyle(document.body).backgroundColor))
    .toBe('rgb(31, 35, 41)');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.locator('[data-theme-choice="dark"]')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('[data-theme-choice="light"]').click();
  await expect
    .poll(() => page.evaluate(() => getComputedStyle(document.body).backgroundColor))
    .toBe('rgb(247, 246, 242)'); // 昼のページの地はホームページ Wit-Hub と同じうすい生成り色（DEC-023）
  await page.locator('[data-theme-choice="auto"]').click();
  await expect(page.locator('html')).not.toHaveAttribute('data-theme', /./);
});

test('「次へ」のボタンは太字（900）、ローンの金利の説明は金融機関の金利を入れる案内', async ({ page }) => {
  await openWith(page, sample('old'), 'money');
  expect(
    await page
      .locator('button.next')
      .first()
      .evaluate((e) => getComputedStyle(e).fontWeight),
  ).toBe('900');
  expect(
    await page
      .locator('#s-money p')
      .first()
      .evaluate((e) => getComputedStyle(e).fontWeight),
  ).toBe('500');
  await expect(page.locator('#s-money')).toContainText(
    '投資用ローンは住宅ローンよりも高めです。予定している金融機関の金利を入れてください。',
  );
});

test('大きな出費の最後に「その他」があり、選ぶと再読み込みしても残り、未来の年表に出る（Issue #10）', async ({
  page,
}) => {
  await openWith(page, { ...sample('old'), eventIn: 5, eventCost: 300 }, 'you');
  const opts = await page.locator('#i-eventName option').allTextContents();
  expect(opts.at(-1)).toBe('その他');
  await page.locator('#i-eventName').selectOption('その他');
  await page.reload();
  await expect(page.locator('#i-eventName')).toHaveValue('その他');
  await go(page, 'story');
  await expect(page.locator('#s-story')).toContainText('「その他」の年がくる');
});

test('フッターに初期値の出典の段落はなく、よくある質問の税金の答えは新しい文言（Issue #10）', async ({
  page,
}) => {
  await openWith(page, sample('old'), 'faq');
  await expect(page.locator('footer')).not.toContainText('金利の初期値と地域別の利回り');
  await expect(page.locator('#s-faq')).toContainText(
    'どの名義でも概算です。2026年分・2027年分の制度をもとにした仮の値です。',
  );
  await expect(page.locator('#s-faq')).not.toContainText('税理士の確認前');
});

test('はじめて来たときは部屋が選ばれていない。選ぶと、スマホでは「次へ」が画面の下に出る（DEC-034） @cross', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 700 });
  await page.goto('/');
  await expect(page.locator('.room[aria-pressed="true"]')).toHaveCount(0);
  await page.locator('[data-bg="sales"]').click();
  await expect(page.locator('[data-bg="sales"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#s-why .next')).toBeInViewport();
  await page.locator('#s-why .next').click();
  await expect(page.locator('#s-you')).toBeVisible();
});

test('見本のままの欄に印がつき、書きかえるか印を押すと消え、判断の画面に残りの数が出る（DEC-034）', async ({
  page,
}) => {
  await openWith(page, sample('sales'), 'you', { touched: {} });
  const mark = (k: string) => page.locator('.f', { has: page.locator(`#i-${k}`) }).locator('.smp-b');
  const total = async () => {
    await go(page, 'result');
    return Number(/が、(\d+)か所/.exec(await page.locator('.smp-sum').innerText())![1]);
  };
  const before = await total();
  await go(page, 'you');
  await expect(mark('age')).toHaveCount(1);
  await page.locator('#i-age').fill('35');
  await expect(mark('age')).toHaveCount(0);
  const savings = await page.locator('#i-savings').inputValue();
  await mark('savings').click();
  await expect(mark('savings')).toHaveCount(0);
  await expect(page.locator('#i-savings')).toHaveValue(savings);
  expect(await total()).toBe(before - 2);
  await page.reload();
  expect(await total()).toBe(before - 2);
});

test('判断の画面に3つの数字が出て、つまみを動かすあいだ判定が見える（DEC-034） @cross', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 600 });
  for (const b of BG) {
    await openWith(page, sample(b.id), 'result');
    await expect(page.locator('.keys > div')).toHaveCount(3);
    await expect(page.locator('.keys')).toContainText('毎月の手残り');
  }
  await page.locator('#t-price').evaluate((e) => {
    scrollTo(0, scrollY + e.getBoundingClientRect().top - 300);
  });
  await expect(page.locator('#t-price')).toBeInViewport();
  await expect(page.locator('#mini')).toBeInViewport({ ratio: 0.99 });
});

test('助言の終わりから別の物件に移ると、家計は残り、物件は見本に戻り、結果はくらべる表に残る（DEC-034）', async ({
  page,
}) => {
  await openWith(page, sample('sales'), 'you', { touched: {} });
  await page.locator('#i-savings').fill('999');
  await go(page, 'home');
  const price = await page.locator('#i-price').inputValue();
  await page.locator('#i-price').fill('2000');
  await go(page, 'advice');
  await page.locator('#next-home').click();
  await expect(page.locator('#s-home')).toBeVisible();
  await expect(page.locator('#i-price')).toHaveValue(price);
  await go(page, 'you');
  await expect(page.locator('#i-savings')).toHaveValue('999');
  await go(page, 'result');
  await expect(page.locator('#cmp tbody tr')).toHaveCount(1);
  await expect(page.locator('#cmp tbody tr')).toContainText('2,000万円');
});
