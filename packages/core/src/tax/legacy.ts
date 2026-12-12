import type { Norm } from '../types';
import type { TaxFactory, TaxModel } from './model';

/**
 * 試作版の taxRate（年収から限界税率を1つ決める旧方式）。
 * 設計書5章で廃止が決まったもの。試作版との比較テストのためだけに残す。
 */
export function legacyTaxRate(inc: number): number {
  const ded =
    inc <= 190
      ? 74
      : Math.min(195, inc <= 360 ? inc * 0.3 + 8 + 9 : inc <= 660 ? inc * 0.2 + 44 + 9 : inc * 0.1 + 110);
  const t = inc - ded - inc * 0.15 - 58;
  const steps: [number, number][] = [
    [4000, 45],
    [1800, 40],
    [900, 33],
    [695, 23],
    [330, 20],
    [195, 10],
    [0, 5],
  ];
  const b = steps.find((s) => t >= s[0] || s[0] === 0)!;
  return b[1] * 1.021 + (t > 0 ? 10 : 0);
}

/** 旧方式の税（試作版と同じ値になる） */
export const legacyTax: TaxFactory = (d: Norm): TaxModel => {
  const tr = legacyTaxRate(d.income) / 100;
  return {
    annual({ t, noi, it, dep, land }) {
      let inc = noi - it - dep - (t === 1 ? d.fees * 0.5 : 0);
      if (inc < 0) inc = -Math.max(0, -inc - it * land);
      return inc * tr;
    },
    sale(t, gain) {
      return d.owned ? 0 : Math.max(0, gain) * (t > 5 ? 0.20315 : 0.3963);
    },
  };
};
