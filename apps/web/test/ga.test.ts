// Google アナリティクスへ送るものの確かめ（DEC-031）
import { describe, expect, it } from 'vitest';
import { buildCsp } from '../scripts/csp.mjs';
import { buildPageView, screenOf } from '../src/net/ga';
import { PAGES, STEPS } from '../src/routes';

const base = { path: '/you', title: 'あなた', clientId: 'c-1', sessionId: '1700000000' };

describe('Google アナリティクス', () => {
  it('送るのは、画面のパスと題名・番号・決まった印だけ', () => {
    const u = new URL(buildPageView('G-TEST1234', { ...base, firstVisit: false, sessionStart: false }));
    expect(u.origin + u.pathname).toBe('https://www.google-analytics.com/g/collect');
    expect(Object.fromEntries(u.searchParams)).toEqual({
      v: '2',
      tid: 'G-TEST1234',
      cid: 'c-1',
      sid: '1700000000',
      sct: '1',
      seg: '1',
      en: 'page_view',
      _et: '1',
      dl: 'https://landlord.withub.jp/you',
      dt: 'あなた',
      npa: '1',
    });
  });

  it('初めてのときの印と、参照元のドメインを付ける', () => {
    const v = { ...base, firstVisit: true, sessionStart: true, ref: 'example.com' };
    const p = new URL(buildPageView('G-TEST1234', v)).searchParams;
    expect([p.get('_fv'), p.get('_ss'), p.get('_nsi'), p.get('seg')]).toEqual(['1', '1', '1', '0']);
    expect(p.get('dr')).toBe('https://example.com/');
  });

  it('画面は、決まった一覧からだけ選ぶ', () => {
    expect(screenOf({ step: 0, page: null }).path).toBe('/');
    expect(STEPS.map((_, step) => screenOf({ step, page: null }).path)).toEqual([
      '/',
      ...STEPS.slice(1).map(([id]) => `/${id}`),
    ]);
    expect(PAGES.map((page) => screenOf({ step: -1, page }).path)).toEqual(PAGES.map((p) => `/${p}`));
    expect(screenOf({ step: 99, page: null }).path).toBe('/');
  });

  it('CSP は、測定 ID があるときだけ Google アナリティクスへの通信を許す（スクリプトは許さない）', () => {
    const o = { scriptHashes: ["'sha256-x'"], styleHashes: ["'sha256-y'"] };
    expect(buildCsp(o).header).toContain("connect-src 'none'");
    const csp = buildCsp({ ...o, gaId: 'G-TEST1234' }).header;
    expect(csp).toContain('connect-src https://www.google-analytics.com;');
    expect(csp).toContain("script-src 'sha256-x';");
  });
});
