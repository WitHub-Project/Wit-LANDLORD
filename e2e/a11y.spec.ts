// アクセシビリティ（設計書8章「非機能要件」）: axe の検査、ボタンと入力欄の高さ、ライトとダーク
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { STEPS, openWith, sample } from './helpers';

for (const scheme of ['light', 'dark'] as const)
  test(`axe の検査に違反がない（${scheme}）`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await openWith(page, sample('old'), 'why');
    for (const s of [
      ...STEPS,
      'contact',
      'external',
      'privacy',
      'guide',
      'criteria',
      'monthly-deficit',
      'yield',
      'rate-rise',
      'faq',
      'about',
      'terms',
      'settings',
    ]) {
      await page.evaluate((h) => (location.hash = h), s);
      await page.waitForTimeout(80);
      // 折りたたみも開いて検査する
      await page.evaluate(() => document.querySelectorAll('details').forEach((d) => (d.open = true)));
      const r = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze();
      expect(
        r.violations.map(
          (v) =>
            `${s}: ${v.id} ${v.nodes
              .map((n) => n.target.join(' '))
              .slice(0, 3)
              .join(' | ')}`,
        ),
      ).toEqual([]);
    }
  });

test('ボタン・入力欄は高さ44px以上', async ({ page }) => {
  await openWith(page, sample('old'), 'why');
  for (const s of ['why', 'you', 'home', 'money', 'result', 'advice']) {
    await page.evaluate((h) => (location.hash = h), s);
    await page.waitForTimeout(50);
    const small = await page.evaluate(() =>
      [
        ...document.querySelectorAll(
          'main button, main input:not([type=checkbox]):not([type=range]), main select, main summary',
        ),
      ]
        .filter((e) => (e as HTMLElement).offsetParent !== null && !e.closest('.hp'))
        .map(
          (e) => [e.id || e.textContent?.slice(0, 12), Math.round(e.getBoundingClientRect().height)] as const,
        )
        .filter(([, h]) => h < 44),
    );
    expect(small, s).toEqual([]);
  }
});
