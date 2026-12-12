// 「名義によるちがい」（設計書5章「画面への出し方」）。同じ物件を、いまの名義と「新しく法人をつくった場合」で計算する
import type { Buyer, Norm } from '../types';
import { calc } from '../engine/calc';
import { CORP_COST_DEFAULT, CORP_SETUP_DEFAULT } from '../engine/norm';

export const BUYER_NAME: Record<Buyer, string> = {
  salary: '給与所得の個人',
  sole: '個人事業主',
  corp: '法人',
};

export interface BuyerRow {
  label: string;
  /** 1年目の税（マイナスは、ほかの所得の税が減る分） */
  firstTax: number;
  /** 売る年までの税の合計（売るときの税を含む） */
  totalTax: number;
  /** 税引後の通算（法人は法人の手元に残る額） */
  totalT: number;
}

function row(label: string, d: Norm): BuyerRow {
  const r = calc(d);
  const ys = r.Y.slice(0, d.hold);
  return {
    label,
    firstTax: r.Y[0]!.tax,
    totalTax: ys.reduce((s, y) => s + y.tax, 0) + r.h.saleTax,
    totalT: r.h.totalT,
  };
}

/** 新しく法人をつくって買った場合（費用が空欄なら目安） */
export function asNewCorp(d: Norm): Norm {
  return {
    ...d,
    buyer: 'corp',
    corpNew: true,
    corpIncome: d.buyer === 'corp' ? d.corpIncome : 0,
    corpSetup: d.buyer === 'corp' && d.corpNew ? d.corpSetup : CORP_SETUP_DEFAULT,
    corpCost: d.buyer === 'corp' && d.corpNew ? d.corpCost : CORP_COST_DEFAULT,
  };
}

/** 給与所得の個人として買った場合 */
export function asSalary(d: Norm): Norm {
  return { ...d, buyer: 'salary', corpNew: false, corpSetup: 0, corpCost: 0, bizScale: false };
}

export function buyerCompare(d: Norm): BuyerRow[] {
  const now = row(
    `いまの名義（${BUYER_NAME[d.buyer]}${d.buyer === 'corp' && d.corpNew ? '・新設' : ''}）`,
    d,
  );
  if (d.buyer === 'corp' && d.corpNew) return [now, row('給与所得の個人で買った場合', asSalary(d))];
  return [now, row('新しく法人をつくった場合', asNewCorp(d))];
}
