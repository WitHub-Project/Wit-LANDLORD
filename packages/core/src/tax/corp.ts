// 法人の税（taxCorp。設計書5章）。
// 物件の税 ＝「物件ありの法人の税」−「物件なしの法人の税」。既存の法人の赤字と物件の黒字の相殺も、これで反映される。
import type { Norm } from '../types';
import type { TaxFactory, TaxModel } from './model';
import { expensedFees } from './indiv';
import { DEFAULT_START_YEAR, corpTax, taxParams, type TaxParams } from './params';

/** 繰越欠損金 [金額, 使える最後の年] */
type Pool = [amount: number, until: number][];

/** 1年分の法人の税（均等割を除く）と、次の年に持ちこす繰越欠損金 */
export function corpYear(
  p: TaxParams,
  year: number,
  income: number,
  pool: Pool,
): { tax: number; pool: Pool } {
  const next: Pool = pool.filter(([, until]) => until >= year).map(([a, u]) => [a, u]);
  let x = income;
  if (x < 0) {
    next.push([-x, year + p.corpLossYears]);
    x = 0;
  } else {
    for (const item of next) {
      const use = Math.min(item[0], x);
      item[0] -= use;
      x -= use;
      if (x <= 0) break;
    }
  }
  return { tax: corpTax(p, x), pool: next.filter(([a]) => a > 1e-9) };
}

export const taxCorp: TaxFactory = (d: Norm): TaxModel => {
  const start = d.startYear ?? DEFAULT_START_YEAR;
  let withPool: Pool = [];
  let basePool: Pool = [];
  // その年の、物件ありの所得と、年はじめの繰越欠損金（売った場合の計算に使う）
  let lastIncome = 0;
  let lastPool: Pool = [];
  return {
    annual(y) {
      const year = start + y.t - 1;
      const p = taxParams(year);
      // 法人では土地の利息の制限はない。維持費・設立費（extraCost）は経費になる
      const re = y.noi - y.it - y.dep - (y.t === 1 ? expensedFees(d) : 0) - y.extraCost;
      lastIncome = d.corpIncome + re;
      lastPool = withPool;
      const w = corpYear(p, year, lastIncome, withPool);
      const b = corpYear(p, year, d.corpIncome, basePool);
      withPool = w.pool;
      basePool = b.pool;
      // 住民税の均等割は赤字でもかかる。新しく法人をつくる場合だけ物件の税に入れる
      return w.tax - b.tax + (d.corpNew ? p.corpPerCapita : 0);
    },
    sale(t, gain) {
      // 売ったもうけは、その年の法人の所得に合算する。売った損もほかの所得と相殺できる
      const year = start + t - 1;
      const p = taxParams(year);
      const profit = gain + expensedFees(d);
      return (
        corpYear(p, year, lastIncome + profit, lastPool).tax - corpYear(p, year, lastIncome, lastPool).tax
      );
    },
  };
};
