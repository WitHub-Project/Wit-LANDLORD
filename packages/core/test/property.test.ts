// 性質テスト: どんな入力でも NaN・Infinity を出さない、点数は0〜100、同じ入力なら同じ出力（設計書9章・INV-2）
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  BG,
  SCORE_KEYS,
  adviceTips,
  buyerCompare,
  buyerTips,
  detailRows,
  explain,
  judge,
  leverView,
  norm,
  sampleForm,
  story,
  watch,
  calc,
  type Form,
} from '../src/index';

const numText = fc.oneof(
  fc.constant(''),
  fc.integer({ min: -100, max: 20000 }).map(String),
  fc.double({ min: -50, max: 15000, noNaN: true }).map((x) => x.toFixed(2)),
  fc.constantFrom('abc', '1,200', '0', '5e3', '-0', '１２'),
);

const form = fc.record({
  bg: fc.constantFrom(...BG.map((b) => b.id)),
  type: fc.constantFrom('newUnit', 'usedUnit', 'newApt', 'usedApt', 'owned'),
  area: fc.constantFrom('core', 'metro', 'city', 'local'),
  struct: fc.constantFrom('wood', 'steel', 'rc'),
  rateType: fc.constantFrom('var', 'fixed'),
  buyer: fc.constantFrom('salary', 'sole', 'corp'),
  blue: fc.constantFrom('0', '10', '65', '75'),
  bizScale: fc.boolean(),
  corpNew: fc.boolean(),
  sublease: fc.boolean(),
  age: numText,
  income: numText,
  savings: numText,
  living: numText,
  price: numText,
  rent: numText,
  market: numText,
  vac: numText,
  opex: numText,
  equity: numText,
  rate: numText,
  years: numText,
  hold: numText,
  builtAge: numText,
  eventIn: numText,
  eventCost: numText,
  bizIncome: numText,
  corpIncome: numText,
  exitPrice: numText,
}) as fc.Arbitrary<Form>;

const bad = (s: string) => /NaN|undefined|null|Infinity/.test(s);

describe('どんな入力でも壊れない', () => {
  it('数字と文章に NaN・Infinity・undefined が出ない', () => {
    fc.assert(
      fc.property(form, (f) => {
        const input = { ...sampleForm('old'), ...f };
        const d = norm(input);
        const j = judge(d);
        expect(Number.isFinite(j.score)).toBe(true);
        for (const k of SCORE_KEYS) {
          expect(j.sc[k]).toBeGreaterThanOrEqual(0);
          expect(j.sc[k]).toBeLessThanOrEqual(100);
          for (const t of explain(k, d, j)) expect(bad(t), t).toBe(false);
        }
        for (const row of detailRows(d, j)) for (const t of row) expect(bad(t), t).toBe(false);
        for (const sc of ['good', 'base', 'bad'] as const) {
          const st = story(d, sc, false);
          for (const e of st.events) expect(bad(e.title + e.body + e.num), e.body).toBe(false);
          expect(bad(st.headline.text + st.end.body + st.chart.note)).toBe(false);
        }
        for (const [h, b] of adviceTips(d, j, buyerTips(d, j))) expect(bad(h + b), b).toBe(false);
        const w = watch(input, d, calc(d));
        expect(bad([...w.you, ...w.home, ...w.money].join(''))).toBe(false);
        for (const r of buyerCompare(d)) expect(Number.isFinite(r.totalT)).toBe(true);
      }),
      { numRuns: 150 },
    );
  });

  it('同じ入力なら同じ出力（逆算も含む）', () => {
    fc.assert(
      fc.property(form, (f) => {
        const d = norm({ ...sampleForm('grow'), ...f });
        expect(JSON.stringify(judge(d))).toBe(JSON.stringify(judge(norm({ ...sampleForm('grow'), ...f }))));
        expect(JSON.stringify(leverView(d, judge(d)))).toBe(JSON.stringify(leverView(d, judge(d))));
      }),
      { numRuns: 25 },
    );
  });
});
