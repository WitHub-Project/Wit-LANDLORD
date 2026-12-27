// 検索エンジン向け（DEC-019）: 案内のページは自分の URL を持ち、JavaScript なしでも本文が読める
import { expect, test } from '@playwright/test';

const PAGES: [string, string, string][] = [
  ['guide', '不動産投資の判定ツールの使い方', 'いちばん近い部屋'],
  ['criteria', '不動産投資の判定基準と計算式（DSCR・純利回り・IRR）', '返済のゆとりの合格ライン'],
  // 本文の数字は判断エンジンの計算。見本か計算ルールが変わったら、文章が合っているかも見直す（DEC-033）
  [
    'monthly-deficit',
    '新築ワンルームマンション投資は毎月いくら赤字？計算例と確かめ方',
    '毎月およそ5万円の赤字',
  ],
  ['yield', '不動産投資の利回りは何%必要？金利・返済年数ごとの早見表', '表面利回りで約'],
  ['rate-rise', '不動産投資ローンの金利が上がったら？返済額と手残りの早見表', '約4.2万円から約4.8万円'],
  ['faq', '不動産投資の判定ツールのよくある質問', '入力した内容は、どこかに送られますか。'],
  ['about', 'このサイトについて', '物件の販売や紹介はしていません'],
  ['terms', 'サイト利用について', '判定の位置づけ'],
  ['privacy', 'プライバシーポリシー', 'プライバシーポリシー'],
  ['external', '外部送信について', '外部送信について'],
  ['contact', 'お問い合わせ', 'お問い合わせ'],
  ['settings', '設定', '設定'],
];

test.describe('JavaScript なし', () => {
  test.use({ javaScriptEnabled: false });

  test('ホームには背景の画面の本文と、構造化データ（WebSite・WebApplication）がある', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle('大家さんになる前に｜不動産投資の無料シミュレーション・判定ツール');
    await expect(page.locator('#s-why')).toBeVisible();
    await expect(page.locator('#s-why')).toContainText('ブラウザ内のみで完結して計算します');
    // トップの写真入りの見出し（DEC-025）が、JavaScript なしでも出る
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('.hero h1')).toBeVisible();
    // 写真の先読み（DEC-029）: img と同じ値で、head に1つだけ
    const pre = page.locator('head link[rel="preload"][as="image"]');
    await expect(pre).toHaveCount(1);
    const img = page.locator('.hero-img');
    await expect(pre).toHaveAttribute('href', (await img.getAttribute('src'))!);
    await expect(pre).toHaveAttribute('imagesrcset', (await img.getAttribute('srcset'))!);
    await expect(pre).toHaveAttribute('imagesizes', (await img.getAttribute('sizes'))!);
    const ld = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!);
    expect(ld['@graph'].map((x: { '@type': string }) => x['@type'])).toEqual(['WebSite', 'WebApplication']);
    await expect(page.locator('footer .foot-menu a', { hasText: 'よくある質問' })).toHaveAttribute(
      'href',
      '/faq',
    );
    // 同じ運営のほかのサイトへのリンク（DEC-020）
    const sites = page.getByRole('navigation', { name: 'Wit-Hub のサイト' }).getByRole('link');
    await expect(sites).toHaveCount(2);
    await expect(sites.nth(0)).toHaveAttribute('href', 'https://withub.jp/');
    await expect(sites.nth(1)).toHaveAttribute('href', 'https://welfare.withub.jp/');
  });

  for (const [id, title, text] of PAGES)
    test(`/${id} に本文・題名・canonical がある`, async ({ page }) => {
      const res = await page.goto(`/${id}`);
      expect(res?.status()).toBe(200);
      await expect(page).toHaveTitle(`${title}｜大家さんになる前に`);
      await expect(page.locator(`#s-${id}`)).toContainText(text);
      // 題目は h1 で、1つだけ（DEC-033）
      await expect(page.locator('h1')).toHaveCount(1);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
        'href',
        `https://landlord.withub.jp/${id}`,
      );
      await expect(page.locator('meta[name="robots"]')).toHaveCount(id === 'settings' ? 1 : 0);
      // 写真のないページでは、写真を先読みしない（DEC-029）
      await expect(page.locator('link[rel="preload"]')).toHaveCount(0);
      const ld = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!);
      const dated = ['criteria', 'monthly-deficit', 'yield', 'rate-rise'];
      if (dated.includes(id)) {
        // 更新日のあるページは、ページの説明と更新日も書く。画面の更新日・sitemap と同じ日（DEC-032）
        expect(ld['@graph'].map((x: { '@type': string }) => x['@type'])).toEqual([
          id === 'criteria' ? 'WebPage' : 'Article',
          'BreadcrumbList',
        ]);
        const date = ld['@graph'][0].dateModified;
        await expect(page.locator(`#s-${id} time`)).toHaveAttribute('datetime', date);
        const map = await (await page.request.get('/sitemap.xml')).text();
        expect(map).toContain(`/${id}</loc>\n    <lastmod>${date}</lastmod>`);
      } else expect(ld['@type']).toBe('BreadcrumbList');
    });
});

test('/faq を開くと、よくある質問が出て、手順バーから判定ツールに移れる @cross', async ({ page }) => {
  await page.goto('/faq');
  await expect(page.locator('#s-faq')).toBeVisible();
  await page.locator('#nav a', { hasText: 'お金' }).click();
  await expect(page).toHaveURL(/\/#money$/);
  await expect(page.locator('#s-money')).toBeVisible();
});

test('以前の「/#faq」のリンクも、そのまま開ける', async ({ page }) => {
  await page.goto('/#faq');
  await expect(page.locator('#s-faq')).toBeVisible();
  await expect(page.locator('#s-why')).toHaveCount(0);
});

test('「/#money」を開いたとき、入れておいた背景の画面は出ない', async ({ page }) => {
  await page.goto('/#money');
  await expect(page.locator('#s-money')).toBeVisible();
  await expect(page.locator('#s-why')).toHaveCount(0);
  await expect(page.locator('html')).not.toHaveAttribute('data-pre', /.*/);
});

test('トップの写真入りの見出し: 写真が読めて、「判定をはじめる」で部屋を選ぶカードへ移る（DEC-025） @cross', async ({
  page,
}) => {
  await page.goto('/');
  const img = page.locator('.hero-img');
  await expect(img).toBeVisible();
  await expect.poll(() => img.evaluate((e) => (e as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  // 上部のヘッダーは写真に重なり（地が透ける）、下へ進むとふだんの地に戻る（DEC-026）
  await expect(page.locator('header.top')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await expect
    .poll(() => page.locator('.hero').evaluate((e) => Math.round(e.getBoundingClientRect().top)))
    .toBe(0);
  await page.getByRole('button', { name: '判定をはじめる' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-hero', 'scrolled');
  await expect(page.locator('header.top')).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await expect(page.locator('#s-why [data-screen-heading]')).toBeFocused();
  await expect(page.locator('#plan')).toBeInViewport();
  // 案内のページには出ない
  await page.goto('/faq');
  await expect(page.locator('.hero')).toHaveCount(0);
});
