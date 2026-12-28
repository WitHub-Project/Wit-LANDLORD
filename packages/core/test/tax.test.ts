// 名義別の税のテスト（設計書9章 T1〜T6）。期待値の確定は税理士の確認後（計画 T4-10・D-07）。
// ここでは「確かめること」の列にある性質を確かめる。
import { describe, expect, it } from 'vitest';
import {
  buyerCompare,
  buyerTips,
  judge,
  calc,
  corpTax,
  legacyTax,
  norm,
  personalTax,
  realEstateIncome,
  sampleForm,
  taxParams,
  type Form,
  type Norm,
} from '../src/index';

const taxSample = (extra: Form = {}): Norm => norm({ ...sampleForm('tax'), ...extra });
const p26 = taxParams(2026);

describe('税の設定表と基本の関数', () => {
  it('所得税の速算表は段の境目でつながっている', () => {
    for (const [hi] of p26.incomeTax.slice(0, -1)) {
      const a = personalTax(p26, hi);
      const b = personalTax(p26, hi + 1e-6);
      expect(Math.abs(a - b)).toBeLessThan(1e-4);
    }
    expect(personalTax(p26, 0)).toBe(0);
    expect(personalTax(p26, -10)).toBe(0);
  });
  it('法人の税は段ごとの実効税率', () => {
    expect(corpTax(p26, 400)).toBeCloseTo(400 * 0.2137, 9);
    expect(corpTax(p26, 1000)).toBeCloseTo(400 * 0.2137 + 400 * 0.2317 + 200 * 0.3358, 9);
    expect(corpTax(p26, -50)).toBe(0);
  });
  it('2027年分から青色申告の75万円が使える', () => {
    expect(taxParams(2026).blueOptions).not.toContain(75);
    expect(taxParams(2027).blueOptions).toContain(75);
    expect(taxParams(2040).blueOptions).toContain(75);
  });
});

describe('T1 給与所得の個人', () => {
  const d = taxSample();
  const r = calc(d);
  it('差分方式: 物件の税 ＝ 買った場合の税 − 買わない場合の税', () => {
    const y = r.Y[0]!;
    const re = realEstateIncome(d, {
      t: 1,
      noi: y.noi,
      it: y.it,
      dep: y.dep,
      land: d.landPct / 100,
      extraCost: 0,
    });
    const salary = d.income - p26.salaryDeduction(d.income);
    const social = d.income * p26.socialRate;
    const tax = (inc: number) =>
      personalTax(
        p26,
        Math.max(0, inc - social - p26.basic(inc)),
        Math.max(0, inc - social - p26.basicResident),
      );
    expect(y.tax).toBeCloseTo(tax(salary + re) - tax(salary), 9);
  });
  it('税にかかわらない値は旧方式と同じ。税の値だけが変わる', () => {
    const old = calc(d, {}, { tax: legacyTax });
    expect(r.cfM).toBe(old.cfM);
    expect(r.h.total).toBe(old.h.total);
    expect(r.irr).toBe(old.irr);
    expect(r.h.totalT).not.toBe(old.h.totalT);
    // 赤字の年は、どちらの方式でも税が減る（マイナス）
    expect(Math.sign(r.Y[0]!.tax)).toBe(Math.sign(old.Y[0]!.tax));
  });
});

describe('T2 個人事業主（事業所得400万円・青色65万円）', () => {
  const d = taxSample({ buyer: 'sole', bizIncome: 400, blue: 65 });
  const r = calc(d);
  it('物件の赤字が事業所得と通算され、税が減る', () => {
    expect(r.Y[0]!.tax).toBeLessThan(0);
  });
  it('土地の利息分は通算されない（土地の割合が大きいほど、減る税が小さい）', () => {
    const noLand = calc(taxSample({ buyer: 'sole', bizIncome: 400, blue: 65, landPct: 0 }));
    // 減価償却も変わるので、利息の制限だけを見るために RE を直接くらべる
    const y = r.Y[0]!;
    const base = { t: 1, noi: y.noi, it: y.it, dep: y.dep, extraCost: 0 };
    expect(realEstateIncome(d, { ...base, land: 0.45 })).toBeGreaterThan(
      realEstateIncome(d, { ...base, land: 0 }),
    );
    expect(noLand.Y[0]!.tax).toBeDefined();
  });
});

describe('T3 個人事業主（事業所得0・青色なし）', () => {
  it('通算しきれない赤字は切り捨てられる（青色なら繰り越されて、後の税が減る）', () => {
    // 給与も事業所得もなく、物件の赤字を通算できない人
    const base = { buyer: 'sole' as const, income: 0, bizIncome: 0, rent: 26 };
    const white = calc(taxSample({ ...base, blue: 0 }));
    const blue = calc(taxSample({ ...base, blue: 10 }));
    const lossYears = white.Y.filter((y) => y.tax === 0).length;
    expect(lossYears).toBeGreaterThan(0);
    const sumW = white.Y.slice(0, 8).reduce((s, y) => s + y.tax, 0);
    const sumB = blue.Y.slice(0, 8).reduce((s, y) => s + y.tax, 0);
    expect(sumB).toBeLessThanOrEqual(sumW);
    for (const y of white.Y) expect(y.tax).toBeGreaterThanOrEqual(0);
  });
});

describe('T4 法人（新設・つくる費用25万円・維持費30万円）', () => {
  const d = taxSample({ buyer: 'corp', corpNew: true, corpSetup: 25, corpCost: 30, corpIncome: 0 });
  const r = calc(d);
  const indiv = calc(taxSample());
  it('均等割が毎年かかる（赤字の年も7万円以上）', () => {
    for (const y of r.Y.slice(0, d.hold)) expect(y.tax).toBeGreaterThanOrEqual(7 - 1e-9);
  });
  it('手残りから維持費が引かれ、1年目はつくる費用も引かれる', () => {
    expect(r.Y[0]!.cf).toBeCloseTo(indiv.Y[0]!.cf - 30 - 25, 9);
    expect(r.Y[1]!.cf).toBeCloseTo(indiv.Y[1]!.cf - 30, 9);
    expect(r.corpYearly).toBe(30);
  });
  it('赤字は繰り越される（赤字の年のあと、黒字でも税が均等割だけの年がある）', () => {
    const profitYears = r.Y.slice(0, 20).filter((y) => y.noi - y.it - y.dep - 30 > 0);
    expect(profitYears.length).toBeGreaterThan(0);
    expect(profitYears.some((y) => Math.abs(y.tax - 7) < 1e-9)).toBe(true);
  });
  it('名義の助言: 費用・個人保証・受け取るときの税', () => {
    const heads = buyerTips(d, judge(d)).map(([h]) => h);
    expect(heads).toContain('法人は、赤字の年も費用がかかる');
    expect(heads).toContain('法人で借りても、個人の保証がつくことが多い');
    expect(heads).toContain('法人に残ったお金を使うときにも税がかかる');
    expect(
      buyerTips(taxSample({ buyer: 'sole', blue: 0 }), judge(taxSample({ buyer: 'sole', blue: 0 }))).map(
        ([h]) => h,
      ),
    ).toContain('青色申告にすると、控除と赤字の繰越しが使える');
  });
  it('名義によるちがいの表に、いまの名義と個人の2行が出る', () => {
    const rows = buyerCompare(d);
    expect(rows).toHaveLength(2);
    expect(rows[0]!.totalT).toBeCloseTo(r.h.totalT, 9);
  });
});

describe('T5・T6 既存の法人', () => {
  // 黒字になる物件（家賃を高めに）で、法人のほかのもうけの違いを見る
  const make = (corpIncome: number) =>
    calc(taxSample({ buyer: 'corp', corpNew: false, corpIncome, rent: 40, market: 40 }));
  it('T5 ほかのもうけ −50万円: 物件の黒字と法人の赤字が相殺される', () => {
    const minus = make(-50);
    const zero = make(0);
    const y = zero.Y.findIndex((x) => x.tax > 0);
    expect(y).toBeGreaterThanOrEqual(0);
    expect(minus.Y[y]!.tax).toBeLessThan(zero.Y[y]!.tax);
  });
  it('T6 ほかのもうけ 1,000万円: 800万円を超える部分の税率が使われる', () => {
    const big = make(1000);
    const d = taxSample({ buyer: 'corp', corpIncome: 1000, rent: 40, market: 40 });
    const y = big.Y.findIndex((x) => x.tax > 0);
    const row = big.Y[y]!;
    const re = row.noi - row.it - row.dep - (row.t === 1 ? d.fees * 0.5 : 0);
    expect(row.tax / re).toBeCloseTo(0.3358, 6);
  });
  it('均等割は既存の法人の物件の税には入れない', () => {
    const d = make(1000);
    expect(d.Y.find((x) => x.tax !== 0 && Math.abs(x.tax) < 7 && x.noi - x.it - x.dep > 0)).toBeUndefined();
  });
});

describe('売るときの税', () => {
  it('個人は5年以下で売ると短期の税率、6年目以降は長期', () => {
    const r = calc(taxSample({ exitPrice: 9000 }));
    const y5 = r.Y[4]!;
    const y6 = r.Y[5]!;
    expect(y5.saleTax).toBeGreaterThan(0);
    expect(y6.saleTax / y5.saleTax).toBeLessThan(1);
  });
  it('法人は売った損もほかの所得と相殺できる（売った年の税が減る）', () => {
    const r = calc(taxSample({ buyer: 'corp', corpIncome: 1000, exitPrice: 2500 }));
    expect(r.h.saleTax).toBeLessThan(0);
  });
  it('個人は売った損を相殺しない', () => {
    const r = calc(taxSample({ exitPrice: 2500 }));
    expect(r.h.saleTax).toBe(0);
  });
});
