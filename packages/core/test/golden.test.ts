// 試作版との数値の一致（設計書9章の回帰テスト）。ゴールデンは pnpm golden で作り直す
import { describe, expect, it } from 'vitest';
import {
  calc,
  irr,
  judge,
  legacyTax,
  legacyTaxRate,
  levers,
  margins,
  norm,
  pay,
  scen,
  type Form,
} from '../src/index';
import golden from './golden/numbers.json' with { type: 'json' };
import { expectClose } from './helpers';

const opt = { tax: legacyTax };
type G = (typeof golden.samples)[number];

function strip(r: Record<string, unknown>) {
  // 試作版にだけある項目（旧方式の限界税率 tr）は比べない
  const { tr: _tr, ...rest } = r;
  return rest;
}

function check(g: G | (typeof golden.synthetic)[number]) {
  const d = norm(g.input as Form);
  expectClose(d, g.norm, 'norm');
  const j = judge(d, opt);
  const { r, s, ...rest } = g.judge;
  expectClose(j, rest, 'judge');
  expectClose(j.r, strip(r), 'judge.r');
  expectClose(j.s, strip(s), 'judge.s');
  expectClose(calc(d, scen(d, 'good'), opt), strip(g.good), 'good');
  expectClose(levers(d, opt), g.levers, 'levers');
  expect(Object.keys(levers(d, opt)).sort()).toEqual(Object.keys(g.levers).sort());
  expectClose(margins(d, opt), g.margins, 'margins');
}

describe('見本8件（全項目・全年次）', () => {
  for (const g of golden.samples) it(g.id, () => check(g));
});

describe('設計書9章の表', () => {
  const table: [string, string, number, number, number | null, number, number, number][] = [
    ['old', 'fix', 77, 1.1, 1.29, -76, 311, -0.6],
    ['sales', 'stop', 15, -5.0, 0.59, -1408, -1791, -10.0],
    ['small', 'fix', 77, 0.8, 1.21, -66, 91, -1.0],
    ['grow', 'go', 95, 12.0, 1.52, 617, 1341, -1.1],
    ['tax', 'stop', 33, -4.8, 0.81, -1247, -1286, -14.5],
    ['move', 'go', 97, 7.3, null, 56, 791, 5.5],
    ['akiya', 'stop', 64, 3.2, 2.34, -503, -79, 1.5],
    ['heir', 'stop', 44, 1.6, 1.06, -1504, -677, -11.8],
  ];
  for (const [id, v, score, cfM, dscr, npv, total, stress] of table)
    it(id, () => {
      const g = golden.samples.find((x) => x.id === id)!;
      const j = judge(norm(g.input as Form), opt);
      expect(j.v).toBe(v);
      expect(j.score).toBe(score);
      expect(j.r.cfM.toFixed(1)).toBe(cfM.toFixed(1));
      expect(j.r.dscr === null ? null : j.r.dscr.toFixed(2)).toBe(dscr === null ? null : dscr.toFixed(2));
      // 設計書の表は、小数点以下を0の方向に切り捨てた値（計画 R-01）
      expect(Math.trunc(j.r.npv)).toBe(npv);
      expect(Math.trunc(j.r.h.total)).toBe(total);
      expect(j.s.cfM.toFixed(1)).toBe(stress.toFixed(1));
    });
});

/**
 * 売る年にお金を足す計画（売値よりローンの残りが多い）で、試作版が IRR を「計算できません」にしていた入力。
 * 見つけられるようにしたので（DEC-035）、IRR と、IRR で決まる採点・判定・逆算は試作版と違ってよい。
 */
const IRR_FIXED = new Set([5, 68, 125, 135, 155, 157]);

function checkIrrFixed(g: (typeof golden.synthetic)[number]) {
  const d = norm(g.input as Form);
  expectClose(d, g.norm, 'norm');
  const j = judge(d, opt);
  const { irr: _r, ...r } = strip(g.judge.r) as Record<string, unknown>;
  const { irr: _s, ...s } = strip(g.judge.s) as Record<string, unknown>;
  expectClose(j.r, r, 'judge.r');
  expectClose(j.s, s, 'judge.s');
  const { exit: _e, ...sc } = g.judge.sc;
  expectClose(j.sc, sc, 'judge.sc');
  expectClose(margins(d, opt), g.margins, 'margins');
}

describe('合成入力200件', () => {
  it('すべて試作版と一致する（IRR の探し方を直した6件は、IRR にかかわる値を除く）', () => {
    golden.synthetic.forEach((g, i) => (IRR_FIXED.has(i) ? checkIrrFixed(g) : check(g)));
  });
  it('IRR が出るようになり、判定が「条件つき」から「適正」に変わる例', () => {
    const g = golden.synthetic[68]!;
    const j = judge(norm(g.input as Form), opt);
    expect([g.judge.r.irr, g.judge.v]).toEqual([null, 'fix']);
    expect(j.r.irr).toBeCloseTo(56.8338, 3);
    expect(j.v).toBe('go');
  });
});

describe('下位の関数', () => {
  it('irr', () => golden.units.irr.forEach((u) => expectClose(irr(u.cf), u.irr)));
  it('pay', () => golden.units.pay.forEach((u) => expectClose(pay(u.L, u.rate, u.years), u.pay)));
  it('旧方式の税率', () => golden.units.taxRate.forEach((u) => expectClose(legacyTaxRate(u.income), u.rate)));
});
