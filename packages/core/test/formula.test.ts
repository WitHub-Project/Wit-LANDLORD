// 計算式の見直し（DEC-035）のテスト。期待値は、国税庁の表と、手で確かめられる小さな例から決める
import { describe, expect, it } from 'vitest';
import {
  calc,
  detailRows,
  explain,
  irr,
  judge,
  leverView,
  norm,
  rentFlow,
  sampleForm,
  taxParams,
  type Form,
} from '../src/index';

const of = (id: 'old' | 'grow' | 'sales' | 'move' | 'small', extra: Form = {}) =>
  norm({ ...sampleForm(id), ...extra });

describe('IRR', () => {
  it('売る年にお金を足す計画でも、合計がプラスなら答えを出す', () => {
    // −100、+60、+60、−10 → 年 7.37% 前後（0% では +10、10% では −3.4）
    const x = irr([-100, 60, 60, -10])!;
    expect(x).toBeGreaterThan(0);
    const npv = [-100, 60, 60, -10].reduce((s, c, i) => s + c / (1 + x / 100) ** i, 0);
    expect(Math.abs(npv)).toBeLessThan(1e-6);
  });
  it('ふつうの流れの答えは変わらない', () => {
    expect(irr([-100, 10, 110])).toBeCloseTo(10, 9);
    expect(irr([-100, 0, 81])).toBeCloseTo(-10, 9);
  });
  it('合計がマイナスで、最後にお金を足す計画は「計算できません」のまま', () => {
    expect(irr([-100, 50, -10])).toBeNull();
  });
  it('頭金0円のときは「満たします」と書かない', () => {
    const d = of('grow', { equity: 0, rent: 70, market: 70 });
    const j = judge(d);
    expect(j.r.E).toBe(0);
    expect(j.r.h.total).toBeGreaterThan(0);
    expect(explain('exit', d, j)[1]).toBe(
      '10年後に売ったときの通算です。自分で出すお金が0円なので、年何%かは計算できません。',
    );
  });
});

describe('税の表（国税庁 No.1410・No.1199）', () => {
  it('給与所得控除', () => {
    const p = taxParams(2026).salaryDeduction;
    for (const [inc, ded] of [
      [100, 74],
      [220, 74],
      [300, 98],
      [360, 116],
      [500, 144],
      [640, 172],
      [660, 176],
      [700, 180],
      [850, 195],
      [2000, 195],
    ] as const)
      expect(p(inc)).toBeCloseTo(ded, 9);
    expect(taxParams(2028).salaryDeduction(200)).toBe(69);
  });
  it('基礎控除', () => {
    const b = (y: number, t: number) => taxParams(y).basic(t);
    for (const y of [2026, 2027])
      expect([100, 489, 490, 655, 656, 2350, 2351, 2401, 2451, 2501].map((t) => b(y, t))).toEqual([
        104, 104, 67, 67, 62, 62, 48, 32, 16, 0,
      ]);
    expect([132, 133, 2350].map((t) => b(2028, t))).toEqual([99, 62, 62]);
  });
});

describe('売るときの税', () => {
  it('1年目に経費にした諸費用は、取得費から外す', () => {
    const d = of('grow');
    const r = calc(d);
    const book = d.price + d.fees * 0.5 - r.Y.slice(0, d.hold).reduce((s, y) => s + y.dep, 0);
    expect(r.h.saleTax).toBeCloseTo((r.h.gross * 0.96 - book) * 0.20315, 6);
  });
});

describe('画面の限界の値', () => {
  it('「まで」と書いた値では、赤字にならない', () => {
    for (const id of ['grow', 'move'] as const) {
      const d = of(id);
      const v = leverView(d, judge(d));
      if (v.kind !== 'margins') throw new Error(id);
      const [rent, ...rest] = v.items;
      expect(calc(d, { rent: 1 - parseFloat(rent![1]) / 100 }).cf).toBeGreaterThanOrEqual(0);
      for (const [label, value] of rest)
        if (!value.includes('以上'))
          expect(
            calc(d, { [label === '金利の上昇' ? 'rate' : 'vac']: parseFloat(value) }).cf,
          ).toBeGreaterThanOrEqual(0);
    }
  });
  it('新しく法人をつくるときの「赤字になる空室の割合」に、維持費が入る', () => {
    const d = of('grow', { buyer: 'corp', corpNew: true, corpCost: 30, corpSetup: 0 });
    const r = calc(d);
    expect(calc({ ...d, vac: r.be }).cf).toBeCloseTo(0, 6);
    expect(detailRows(d, judge(d)).find((x) => x[0] === '赤字になる空室の割合')![2]).toMatch(/%$/);
  });
  it('家賃のゆくえの合計は、資料の家賃と同じになる', () => {
    const d = of('grow', { buyer: 'corp', corpNew: true });
    const j = judge(d);
    const f = rentFlow(d, j);
    const out = f.parts.slice(0, 3).reduce((s, p) => s + p.value, 0);
    expect(out + j.r.cf).toBeCloseTo(d.rent * 12, 6);
  });
});
