// 給与所得の個人と個人事業主の税（taxIndiv。設計書5章）。
// 「物件を買った場合の税」−「買わない場合の税」を、その物件の税とする（差分方式）。
import type { Norm } from '../types';
import type { TaxFactory, TaxModel, TaxYearInput } from './model';
import { DEFAULT_START_YEAR, personalTax, taxParams, type TaxParams } from './params';

/** 繰越し中の損失 [金額, 使える最後の年] */
type Pool = [amount: number, until: number][];

/** 青色申告の特別控除（その年に使える額） */
export function blueDeduction(d: Norm, p: TaxParams): number {
  if (d.buyer !== 'sole') return 0;
  let b = p.blueOptions.includes(d.blue) ? d.blue : Math.max(...p.blueOptions.filter((x) => x <= d.blue));
  // 65万円以上は事業的規模のときだけ。事業所得がなく5棟10室未満なら10万円まで
  if (d.bizIncome <= 0 && !d.bizScale) b = Math.min(b, p.blueSmallCap);
  return b;
}

interface IndivYear {
  tax: number;
  pool: Pool;
  bizTax: number;
}

/** 1年分の税。re は物件のもうけ（なければ null） */
export function indivYear(d: Norm, p: TaxParams, year: number, re: number | null, pool: Pool): IndivYear {
  const salary = d.income > 0 ? Math.max(0, d.income - p.salaryDeduction(d.income)) : 0;
  const biz = d.buyer === 'sole' ? d.bizIncome : 0;
  const business = biz + (re ?? 0);
  const blue = blueDeduction(d, p);
  const blueUsed = Math.min(blue, Math.max(0, business));
  let total = salary + business - blueUsed;
  // 基礎控除の段は、繰り越した損失を引く前の合計所得で決まる
  const basic = p.basic(Math.max(0, total));
  const next: Pool = pool.filter(([, until]) => until >= year).map(([a, u]) => [a, u]);
  if (total < 0) {
    // 通算しきれない赤字: 青色申告の個人事業主は3年繰り越す。それ以外は切り捨てる
    if (d.buyer === 'sole' && d.blue > 0) next.push([-total, year + p.indivLossYears]);
    total = 0;
  } else {
    for (const item of next) {
      const use = Math.min(item[0], total);
      item[0] -= use;
      total -= use;
      if (total <= 0) break;
    }
  }
  const social = (Math.max(0, d.income) + Math.max(0, biz - Math.min(blue, Math.max(0, biz)))) * p.socialRate;
  const taxable = Math.max(0, total - social - basic);
  const residentTaxable = Math.max(0, total - social - p.basicResident);
  // 個人事業税（5棟10室以上のとき）: 5% ×（事業所得 ＋ RE − 事業主控除）
  const bizTax =
    d.buyer === 'sole' && d.bizScale ? Math.max(0, business - p.bizOwnerDeduction) * p.bizTaxRate : 0;
  return {
    tax: personalTax(p, taxable, residentTaxable) + bizTax,
    pool: next.filter(([a]) => a > 1e-9),
    bizTax,
  };
}

/**
 * 1年目に経費にした諸費用（半分と見る）。売るときの帳簿上の価額（取得費）には入れられないので、
 * calc が渡す「売ったもうけ」に足しもどす（国税庁 No.3252。DEC-035）
 */
export const expensedFees = (d: Pick<Norm, 'fees'>) => d.fees * 0.5;

/** 物件の税務上のもうけ（RE）。赤字のうち土地を買うための利息にあたる分は通算しない */
export function realEstateIncome(d: Norm, y: TaxYearInput): number {
  let re = y.noi - y.it - y.dep - (y.t === 1 ? expensedFees(d) : 0) - y.extraCost;
  if (re < 0) re = -Math.max(0, -re - y.it * y.land);
  return re;
}

export const taxIndiv: TaxFactory = (d: Norm): TaxModel => {
  const start = d.startYear ?? DEFAULT_START_YEAR;
  let withPool: Pool = [];
  let basePool: Pool = [];
  return {
    annual(y) {
      const year = start + y.t - 1;
      const p = taxParams(year);
      const w = indivYear(d, p, year, realEstateIncome(d, y), withPool);
      const b = indivYear(d, p, year, null, basePool);
      withPool = w.pool;
      basePool = b.pool;
      return w.tax - b.tax;
    },
    sale(t, gain) {
      // 分離課税。6年目以降の売却を長期とする。売った損はほかの所得と相殺しない。持ち家の特例は計算しない（B-01）
      if (d.owned) return 0;
      const p = taxParams(start + t - 1);
      return Math.max(0, gain + expensedFees(d)) * (t > 5 ? p.saleLong : p.saleShort);
    },
  };
};

/** 個人事業税の1年目の見こみ（物件がある場合とない場合の差） */
export function bizTaxEstimate(d: Norm, re1: number): number {
  if (d.buyer !== 'sole' || !d.bizScale) return 0;
  const year = d.startYear ?? DEFAULT_START_YEAR;
  const p = taxParams(year);
  return indivYear(d, p, year, re1, []).bizTax - indivYear(d, p, year, null, []).bizTax;
}
