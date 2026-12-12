// 入力チェック「ちょっと確認」と、お金の画面の表（設計書8章「入力チェック」。試作版の watch と同じ）
import type { CalcResult, Form, Norm } from '../types';
import { num } from '../engine/util';
import { man, mon } from './format';

export interface WatchResult {
  you: string[];
  home: string[];
  money: string[];
}

const YOU_KEYS = new Set(['age', 'income', 'savings', 'living']);

/** f は入力欄の値そのもの、d はそれを norm したもの、r は calc(d) */
export function watch(f: Form, d: Norm, r: CalcResult): WatchResult {
  const w: WatchResult = { you: [], home: [], money: [] };
  for (const k of [
    'age',
    'income',
    'savings',
    'living',
    'price',
    'rent',
    'equity',
    'rate',
    'years',
  ] as const) {
    const v = f[k];
    if (v !== '' && v != null && num(v) === null)
      w[YOU_KEYS.has(k) ? 'you' : k === 'price' || k === 'rent' ? 'home' : 'money'].push(
        '数字として読めない欄があります。半角の数字で入れてください。',
      );
  }
  if (d.living > d.income / 12)
    w.you.push('生活費が、年収を12で割った額より多くなっています。単位は「万円」です。');
  if (d.eventIn > 0 && !d.eventCost)
    w.you.push('大きな出費の金額が空欄です。入れると、その年にお金が足りるか確かめます。');
  if (d.price > 0 && d.price < 50) w.home.push(`値段が${man(d.price)}になっています。単位は「万円」です。`);
  if (d.price && (d.rent * 12) / d.price > 0.2)
    w.home.push('家賃が値段にくらべて高すぎます。年額ではなく「ひと月」の家賃か確かめてください。');
  if (d.price && d.rent > 0 && (d.rent * 12) / d.price < 0.015)
    w.home.push('家賃が値段にくらべて低すぎます。けた違いがないか確かめてください。');
  if (num(f.vac) === 0)
    w.home.push('空室0%は、家賃保証があっても続きません。少なくとも5%は見ておきましょう。');
  if (num(f.market) === null)
    w.home.push(`相場の家賃が空欄なので、資料より低い ${mon(d.market)} で計算します。`);
  if (d.builtAge >= 45 || (!d.isNew && d.builtAge >= 46))
    w.home.push(
      '古い耐震基準の建物かもしれません。1981年6月より前の建築確認かどうかを、書類で確かめてください。',
    );
  if (d.equity > d.savings) w.money.push(`頭金が貯金（${man(d.savings)}）を超えています。`);
  else if (d.savings - r.cash < d.living * 6)
    w.money.push(
      `買ったあとの貯金は${man(d.savings - r.cash)}。生活費の6か月分（${man(d.living * 6)}）は残したいところです。`,
    );
  if (d.age + d.years > 75 && r.loan > 0)
    w.money.push(`返し終わるのは${d.age + d.years}歳です。仕事をやめたあとも返済が続きます。`);
  if (r.loan > 0 && d.rate < 1.5)
    w.money.push(
      '投資用としては、とても低い金利です。住宅ローンの金利ではありませんか。人に貸す目的で住宅ローンを使うのは契約違反です。',
    );
  if (r.loan > 0 && d.years > 50 - d.builtAge * 0.5 && d.struct === 'wood')
    w.money.push('建物の古さにくらべて返済期間が長めです。この条件で借りられるか、銀行に確かめてください。');
  return { you: [...new Set(w.you)], home: [...new Set(w.home)], money: [...new Set(w.money)] };
}

/** お金の画面の表（総額・自分で出すお金・借入額・毎月の返済） */
export function loanRows(d: Norm, r: CalcResult): { label: string; value: string; strong?: boolean }[] {
  return [
    {
      label: d.owned ? 'これから必要なお金（工事費など）' : 'ぜんぶでかかるお金（値段＋諸費用＋リフォーム）',
      value: man(r.need),
    },
    { label: '自分で出すお金', value: man(r.cash) },
    { label: 'ローンで借りるお金', value: man(r.loan), strong: true },
    { label: '毎月の返済', value: mon(r.ads / 12) },
  ];
}
