import { expect, type Page } from '@playwright/test';
import { BASE, BG, type Form } from '../packages/core/src/index';

export const STEPS = ['why', 'you', 'home', 'money', 'result', 'story', 'advice'] as const;

export const sample = (id: string): Form => {
  const b = BG.find((x) => x.id === id)!;
  return { ...BASE, ...b.f, bg: b.id };
};

/** 端末内の保存に入力を入れてから開く */
export async function openWith(page: Page, f: Form, hash = 'result', extra: Record<string, unknown> = {}) {
  // 画面を開く前に保存を入れる（画面が開いていると、画面の状態で上書きされる）
  await page.goto('/favicon.png');
  await page.evaluate(
    ([f, extra]) =>
      localStorage.setItem(
        'ooya-v1',
        JSON.stringify({ f, touched: { age: 1 }, saved: [], checks: {}, seen: 6, ...extra }),
      ),
    [f, extra] as const,
  );
  await page.goto(`/#${hash}`);
  await expect(page.locator('main section.st')).toBeVisible();
}

export async function go(page: Page, hash: string) {
  await page.evaluate((h) => (location.hash = h), hash);
  await expect(page.locator(`#s-${hash}`)).toBeVisible();
}

/** 背景の画面の自由記入欄を開いて書く（折りたたみの中にある。DEC-034） */
export async function fillMemo(page: Page, text: string) {
  const memo = page.locator('#memo');
  if (!(await memo.isVisible())) await page.locator('details.memo summary').click();
  await memo.fill(text);
}

/** 画面の文字に、計算の失敗が出ていないか */
export async function expectNoBrokenText(page: Page) {
  const text = await page.locator('main').innerText();
  expect(text).not.toMatch(/NaN|undefined|null|Infinity/);
}
