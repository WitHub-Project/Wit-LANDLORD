// 名義ごとの助言（設計書7章「助言」の名義の表）。助言の並びの 17 のあとに加える
import type { JudgeResult, Norm } from '../types';
import { calc } from '../engine/calc';
import { asNewCorp, asSalary } from '../tax/compare';
import { bizTaxEstimate, realEstateIncome } from '../tax/indiv';
import { man, mon, plus } from './format';
import type { Tip } from './advice';

export function buyerTips(d: Norm, j: JudgeResult): Tip[] {
  const r = j.r;
  const a: Tip[] = [];
  if (d.buyer === 'corp' && d.corpNew) {
    a.push([
      '法人は、赤字の年も費用がかかる',
      `法人には、赤字でも年約7万円の住民税（均等割）と、税理士費用などの維持費（年${man(d.corpCost)}）がかかります。維持費を引いた手残りは月${mon(r.cfM)}です。`,
    ]);
    const indiv = calc(asSalary(d)).h.totalT;
    if (r.h.totalT < indiv)
      a.push([
        'この規模なら、個人で買うほうが残る',
        `税引後の通算は、法人をつくると${plus(r.h.totalT)}、個人で買うと${plus(indiv)}。法人をつくらないほうが${man(indiv - r.h.totalT)}多く残る計算です。`,
      ]);
  }
  if (d.buyer === 'corp' && r.loan > 0)
    a.push([
      '法人で借りても、個人の保証がつくことが多い',
      '法人で借りても、多くの場合は代表者が個人で連帯保証します。返せなくなれば、個人の財産にも及びます。',
    ]);
  if (d.buyer === 'corp')
    a.push([
      '法人に残ったお金を使うときにも税がかかる',
      '法人の手元に残るお金を、役員報酬や配当として個人が受け取るときにも税がかかります。この計算には入っていません。役員報酬の決め方は、税理士に相談してください。',
    ]);
  if (d.buyer === 'sole' && d.blue === 0)
    a.push([
      '青色申告にすると、控除と赤字の繰越しが使える',
      '青色申告にすると、特別控除と、赤字の3年の繰越しが使えます。届出には期限があるので、税務署か税理士に確かめてください。',
    ]);
  if (d.buyer === 'sole' && d.bizScale) {
    const y1 = r.Y[0]!;
    const est = bizTaxEstimate(
      d,
      realEstateIncome(d, {
        t: 1,
        noi: y1.noi,
        it: y1.it,
        dep: y1.dep,
        land: d.owned ? 0 : d.landPct / 100,
        extraCost: 0,
      }),
    );
    a.push([
      '個人事業税がかかる場合がある',
      `5棟10室以上の貸付は、個人事業税（5%）の対象になることがあります。この条件では、1年目に年${man(est)}ほどの見こみです。`,
    ]);
  }
  if (d.buyer === 'salary' && d.bg === 'tax') {
    const corp = calc(asNewCorp(d)).h.totalT;
    a.push([
      '「名義によるちがい」の表も見る',
      `判断の画面の「くわしい数字」に、法人をつくった場合との比較があります。法人の税引後の通算は${plus(corp)}（維持費を引いた後）、いまの名義では${plus(r.h.totalT)}です。法人は、個人が受け取るときの税をふくみません。`,
    ]);
  }
  return a;
}
