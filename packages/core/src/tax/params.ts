// 税の設定表 TAXP（設計書5章「税の概算」）。税制改正のときは、ここだけを書きかえる。
// 数字はすべて「概算のための仮の値」。税理士の確認（計画 D-07）のあとに確定する。
// 金額の単位は万円、率は小数（0.05 = 5%）。

export interface TaxParams {
  /** この設定を使う最初の年（暦年） */
  from: number;
  /** 給与所得控除（給与収入 → 控除額） */
  salaryDeduction: (income: number) => number;
  /** 所得税の基礎控除（合計所得金額 → 控除額） */
  basic: (total: number) => number;
  /** 住民税の基礎控除 */
  basicResident: number;
  /** 社会保険料の目安（給与収入・事業所得に対する割合） */
  socialRate: number;
  /** 所得税の速算表 [課税所得の上限, 税率, 控除額] */
  incomeTax: readonly [number, number, number][];
  /** 復興特別所得税（所得税 × この値） */
  reconstruction: number;
  /** 住民税（所得割） */
  resident: number;
  /** 使える青色申告の特別控除 */
  blueOptions: readonly number[];
  /** 事業的規模でないときの青色申告の特別控除の上限 */
  blueSmallCap: number;
  /** 青色申告の純損失の繰越し年数 */
  indivLossYears: number;
  /** 個人事業税 */
  bizTaxRate: number;
  bizOwnerDeduction: number;
  /** 売るときの税（分離課税）。持っていた期間が5年を超えると長期 */
  saleLong: number;
  saleShort: number;
  /** 法人の所得の段ごとの実効税率 [所得の上限, 実効税率]（法人税・地方法人税・住民税・事業税をまとめた仮の値） */
  corpTiers: readonly [number, number][];
  /** 法人住民税の均等割（年） */
  corpPerCapita: number;
  /** 法人の繰越欠損金の年数 */
  corpLossYears: number;
}

/** 給与所得控除（国税庁 No.1410）。min は最低額（2026・2027年分は74万円、2028年分からは69万円） */
const salaryDeduction = (min: number) => (inc: number) =>
  inc <= 0
    ? 0
    : Math.min(
        195,
        inc <= 360 ? Math.max(min, inc * 0.3 + 8) : inc <= 660 ? inc * 0.2 + 44 : inc * 0.1 + 110,
      );

/** 所得税の基礎控除（国税庁 No.1199）。low は所得の低い段の [合計所得の上限, 控除額] */
const basicDeduction = (low: readonly (readonly [number, number])[]) => (total: number) => {
  for (const [hi, v] of [...low, [2350, 62], [2400, 48], [2450, 32], [2500, 16]] as const)
    if (total <= hi) return v;
  return 0;
};

const INCOME_TAX: readonly [number, number, number][] = [
  [195, 0.05, 0],
  [330, 0.1, 9.75],
  [695, 0.2, 42.75],
  [900, 0.23, 63.6],
  [1800, 0.33, 153.6],
  [4000, 0.4, 279.6],
  [Infinity, 0.45, 479.6],
];

const Y2026: TaxParams = {
  from: 2026,
  salaryDeduction: salaryDeduction(74),
  basic: basicDeduction([
    [489, 104],
    [655, 67],
  ]),
  basicResident: 43,
  socialRate: 0.15,
  incomeTax: INCOME_TAX,
  reconstruction: 1.021,
  resident: 0.1,
  blueOptions: [0, 10, 65],
  blueSmallCap: 10,
  indivLossYears: 3,
  bizTaxRate: 0.05,
  bizOwnerDeduction: 290,
  saleLong: 0.20315,
  saleShort: 0.3963,
  // 中小法人の軽減税率（所得800万円以下は法人税15%）がある前提の目安
  corpTiers: [
    [400, 0.2137],
    [800, 0.2317],
    [Infinity, 0.3358],
  ],
  corpPerCapita: 7,
  corpLossYears: 10,
};

/** 年ごとの設定。新しい年を足すときは、変わる項目だけ上書きする */
export const TAXP: readonly TaxParams[] = [
  Y2026,
  // 2027年分から、青色申告の特別控除が 75万円・65万円・10万円の3区分になる（令和8年度改正）。
  // 中小法人の軽減税率は 2027年3月31日までに始まる事業年度が対象の時限措置。延長される前提の仮の値のまま（D-07）。
  { ...Y2026, from: 2027, blueOptions: [0, 10, 65, 75] },
  // 2028年分から、給与所得控除の最低額と基礎控除の上乗せが変わる（令和8年度改正の2年間の特例が終わる）
  {
    ...Y2026,
    from: 2028,
    blueOptions: [0, 10, 65, 75],
    salaryDeduction: salaryDeduction(69),
    basic: basicDeduction([[132, 99]]),
  },
];

export const DEFAULT_START_YEAR = 2026;

/** 暦年 y の設定 */
export function taxParams(y: number): TaxParams {
  let p = TAXP[0]!;
  for (const x of TAXP) if (x.from <= y) p = x;
  return p;
}

/** 所得税（復興特別所得税を含む）＋住民税（所得割）。基礎控除の額がちがうので、課税所得は別々に受け取る */
export function personalTax(p: TaxParams, taxable: number, residentTaxable = taxable): number {
  const resident = Math.max(0, residentTaxable) * p.resident;
  if (taxable <= 0) return resident;
  const b = p.incomeTax.find((x) => taxable <= x[0]) ?? p.incomeTax[p.incomeTax.length - 1]!;
  return Math.max(0, taxable * b[1] - b[2]) * p.reconstruction + resident;
}

/** 法人の所得に対する税（段ごとの実効税率。均等割は含めない） */
export function corpTax(p: TaxParams, income: number): number {
  if (income <= 0) return 0;
  let tax = 0;
  let lo = 0;
  for (const [hi, r] of p.corpTiers) {
    if (income <= lo) break;
    tax += (Math.min(income, hi) - lo) * r;
    lo = hi;
  }
  return tax;
}
