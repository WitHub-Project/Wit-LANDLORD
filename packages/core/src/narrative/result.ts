// 判断の画面の文章（試作版の verdict・explain・detail と同じ文言）
import type { JudgeResult, Norm, ScoreKey } from '../types';
import { SCORE_KEYS } from '../engine/judge';
import { bgOf } from '../samples';
import { man, mon, pct, plus } from './format';

export const NAME: Record<ScoreKey, string> = {
  safe: '返済のゆとり',
  cash: '毎月の手残り',
  lev: '借りてまで買う意味',
  price: '買値は高すぎないか',
  exit: '最後に得をするか',
  stress: '悪くなったときの耐久力',
  home: 'あなたの家計の体力',
};

export const TERM: Record<ScoreKey, string> = {
  safe: '安全率（DSCR）＝ 手取り家賃 ÷ 1年の返済。1なら、家賃が全部返済に消えます。',
  cash: 'キャッシュフロー＝ 家賃 − 空室 − 経費 − 返済。税金を引く前の額です。',
  lev: '純利回り（NOI利回り）＝ 手取り家賃 ÷ 総額。これがローンの金利より高いほど、借りる意味があります。',
  price: '収益還元法。手取り家賃を、その地域で求められる利回りで割ると、家賃から見た値段が出ます。',
  exit: '内部収益率（IRR）。途中の手残りと最後の売却をまとめて、年何%で増えたかを表します。ほしい利回りを上回れば正味現在価値（NPV）もプラスです。',
  stress:
    '家賃1割減・空室10ポイント増に加え、変動金利なら金利1.5ポイント上昇が、同時に起きた場合の手残りです。',
  home: '頭金を出したあとの貯金が、生活費の何か月分あるか。',
};

/** 項目名。持ち家では「買値」を「貸す価値と、売る価値」と言いかえる */
export const nameOf = (k: ScoreKey, d: Pick<Norm, 'owned'>) =>
  k === 'price' && d.owned ? '貸す価値と、売る価値' : NAME[k];

/** 各項目の [表示する値, 説明] */
export function explain(k: ScoreKey, d: Norm, j: JudgeResult): [string, string] {
  const r = j.r;
  switch (k) {
    case 'safe':
      return r.dscr === null
        ? ['借入なし', 'ローンがないので、返済に追われる心配はありません。']
        : [
            r.dscr.toFixed(2) + '倍',
            r.dscr < 1
              ? '家賃の手取りより返済のほうが多く、持っているだけでお金が減ります。'
              : r.dscr < j.bar
                ? `あなたの背景なら${j.bar}倍はほしいところ。空室や修理が重なると苦しくなります。`
                : `目安の${j.bar}倍を上回り、多少の空室なら返済を続けられます。`,
          ];
    case 'cash':
      return [
        '月 ' + mon(r.cfM),
        r.cfM < 0
          ? `毎月${mon(-r.cfM)}を、給料や貯金から足し続けることになります。`
          : d.goalCF > r.cfM
            ? `黒字ですが、希望の月${mon(d.goalCF)}には${mon(d.goalCF - r.cfM)}届きません。`
            : d.goalCF
              ? '希望の手残りに届いています。'
              : '毎月、手元にお金が残ります。',
      ];
    case 'lev':
      return [
        pct(r.fcr),
        r.loan
          ? r.fcr < r.rate
            ? `物件の実力（年${pct(r.fcr)}）がローンの金利（${pct(r.rate)}）に負けています。借りるほど不利です。`
            : r.fcr - r.rate < 1.5
              ? `物件の実力は金利より${(r.fcr - r.rate).toFixed(1)}ポイント上。差がうすく、金利が上がると逆転しかねません。`
              : `物件の実力が金利を${(r.fcr - r.rate).toFixed(1)}ポイント上回っています。`
          : `借入なしで、年${pct(r.fcr)}の実力です。ほしい利回り${pct(d.goalRate)}とくらべてください。`,
      ];
    case 'price':
      return [
        man(r.fair),
        d.owned
          ? j.ratio > 1.1
            ? `貸したときの価値より、売った手取りと工事費の合計（${man(d.price + d.extra)}）のほうが高い状態です。売る選択も比べてください。`
            : '貸したときの価値が、売るときの手取りと工事費に見合っています。'
          : j.ratio > 1.05
            ? `家賃から見た価値より${man(d.price - r.fair)}高い買値です。`
            : '家賃から見た価値と、買値がつり合っています。',
      ];
    case 'exit':
      return [
        plus(r.h.total),
        `${d.hold}年後に売ったときの通算です。` +
          (r.h.total < 0
            ? '入れたお金が戻りません。'
            : r.irr === null
              ? r.E > 0
                ? '年何%かは計算できませんでした。'
                : '自分で出すお金が0円なので、年何%かは計算できません。'
              : r.irr < d.goalRate
                ? `年にならすと${pct(r.irr)}で、ほしい利回り${pct(d.goalRate)}に届きません。`
                : `年にならすと${pct(r.irr)}。ほしい利回り${pct(d.goalRate)}を満たします。`),
      ];
    case 'stress':
      return [
        '月 ' + mon(j.s.cfM),
        j.s.cfM >= 0
          ? '悪いことが重なっても、手残りは赤字になりません。'
          : -j.s.cfM <= d.maxLoss
            ? `赤字になりますが、平気と答えた月${mon(d.maxLoss)}の範囲です。`
            : `平気と答えた月${mon(d.maxLoss)}を超える持ち出しになります。`,
      ];
    case 'home':
      return [
        j.left < 0 ? '不足' : Math.floor(j.months) + 'か月分',
        j.left < 0
          ? `貯金が${man(-j.left)}足りません。`
          : (j.months < 6
              ? '急な修理や空室にそなえるには心細い額です。'
              : '急な出費にそなえるお金が残ります。') +
            (j.ev !== null && j.ev < 0
              ? `ただし${d.eventIn}年後の「${d.eventName}」で${man(-j.ev)}足りなくなる計算です（これからの貯金は除く）。`
              : '') +
            (j.over ? `返し終わる年齢が${d.age + d.years}歳と高めです。` : ''),
      ];
  }
}

export type Stat = 'go' | 'fix' | 'stop';
/** 項目の表示: 70点以上「良い」、45〜69点「注意」、45点未満「危ない」 */
export const stat = (s: number): [Stat, string] =>
  s >= 70 ? ['go', '良い'] : s >= 45 ? ['fix', '注意'] : ['stop', '危ない'];

/** 判子の横の見出し */
export function lead(d: Norm, j: JudgeResult): string {
  const b = bgOf(d.bg);
  return j.v === 'go'
    ? `「${b.t}」という目的に合い、数字の面でも無理のない計画です。`
    : j.v === 'fix'
      ? `「${b.t}」という目的に近づけますが、このままでは足りない点があります。条件を直せば検討できます。`
      : d.owned
        ? '今の条件では、貸すより売るほうが向いているかもしれません。'
        : `今の条件では、「${b.t}」という目的から遠ざかるおそれがあります。`;
}

/** 目安で補った項目（「まだ仮の判定です」） */
export function unsure(d: Norm): string[] {
  const a: string[] = [];
  if (d.guess.market !== undefined) a.push('相場の家賃');
  if (d.guess.fees !== undefined && !d.owned) a.push('諸費用');
  if (d.guess.opex !== undefined) a.push('1年の経費');
  if (d.guess.vac !== undefined) a.push('空室の割合');
  if (d.buyer === 'corp' && d.corpNew) {
    if (d.guess.corpSetup !== undefined) a.push('法人をつくる費用');
    if (d.guess.corpCost !== undefined) a.push('法人を維持する費用');
  }
  return a;
}

export type FlowColor = 'line' | 'water' | 'floor' | 'tatami' | 'stop';
export interface FlowPart {
  label: string;
  /** 年額（万円） */
  value: number;
  color: FlowColor;
}

/** 家賃のゆくえの帯グラフ。parts は帯、key は凡例（4つ目は手残りか足りない分） */
export function rentFlow(d: Norm, j: JudgeResult) {
  const r = j.r;
  const rent = d.rent * 12;
  const cut = Math.max(0, rent - r.egi);
  const cf = r.cf;
  const parts: FlowPart[] = [
    { label: '空室・値下がり', value: cut, color: 'line' },
    { label: '経費', value: d.opex + r.corpYearly + r.corpFirst, color: 'water' },
    { label: 'ローン返済', value: r.ads, color: 'floor' },
    { label: '手残り', value: Math.max(0, cf), color: 'tatami' },
  ];
  const total = Math.max(
    1,
    parts.reduce((s, p) => s + p.value, 0),
  );
  const key = [
    ...parts.slice(0, 3).map((p) => ({ label: p.label, value: mon(p.value / 12), color: p.color })),
    {
      label: cf < 0 ? '足りない分' : '手残り',
      value: mon(cf / 12),
      color: (cf < 0 ? 'stop' : 'tatami') as FlowColor,
    },
  ];
  return { title: `資料の家賃、月${mon(d.rent)}のゆくえ`, parts, total, key };
}

/** 背景に合わせて重く見ている項目の文 */
export function heavyText(d: Norm, j: JudgeResult): string {
  return `背景に合わせて、${SCORE_KEYS.filter((k) => j.w[k] === 3)
    .map((k) => `「${nameOf(k, d)}」`)
    .join('')}を重く見ています。`;
}

/** くわしい数字（設計書5章「1年目の指標」） */
export function detailRows(d: Norm, j: JudgeResult): [string, string, string][] {
  const r = j.r;
  const corp = d.buyer === 'corp';
  return [
    ['広告の利回り', '家賃 ÷ 値段。空室も経費も入っていません', pct(r.adYield)],
    ['粗利回り', '空室を引いた収入 ÷ 総額', pct(r.gross)],
    ['純利回り（NOI利回り）', '経費も引いた収入 ÷ 総額', pct(r.fcr)],
    ['投下資本収益率', '建物の古くなる分（減価償却）も引いた利回り', pct(r.roi)],
    ['自己資金利回り（CCR）', '1年の手残り ÷ 自分で出したお金', pct(r.ccr)],
    ['総合収益率（1年目）', '家賃の利回り＋1年間の値上がり・値下がり', pct(r.tcr)],
    ['ローン定数（K%）', '1年の返済 ÷ 借りた額。元金の返済もふくむ', r.loan ? pct(r.K) : '—'],
    ['借入割合（LTV）', '借りた額 ÷ 値段', pct(r.ltv, 0)],
    ['安全率（DSCR）', '経費を引いた収入 ÷ 1年の返済', r.dscr === null ? '—' : r.dscr.toFixed(2) + '倍'],
    ['内部収益率（IRR）', '売却まで入れて、年何%で増えたか', r.irr === null ? '計算できません' : pct(r.irr)],
    [`正味現在価値（NPV）`, `ほしい利回り${pct(d.goalRate)}で割り引いた損得。0以上なら合格`, plus(r.npv)],
    ['赤字になる空室の割合', 'これを超えると持ち出しになります', r.be > 0 ? pct(r.be, 0) : 'いまも赤字'],
    [
      corp ? '法人の手元に残る額（税引後の通算・概算）' : '税金を引いた後の通算（概算）',
      d.owned
        ? '売るときの税金はふくみません'
        : corp
          ? '法人税などをざっくり計算。個人が受け取るときの税はふくみません'
          : '所得税・住民税・売却の税金をざっくり計算',
      plus(r.h.totalT),
    ],
  ];
}

/** 年ごとの動き（1・3・5・10・15・20年目と売る年） */
export function yearRows(d: Norm, j: JudgeResult): [string, string, string, string, string][] {
  const r = j.r;
  const yrs = [...new Set([1, 3, 5, 10, 15, 20, d.hold])]
    .filter((t) => t <= Math.max(10, d.hold))
    .sort((a, b) => a - b);
  return yrs.map((t) => {
    const y = r.Y[t - 1]!;
    return [`${t}年目`, man(y.cf), man(y.bal), man(y.gross), plus(y.total)];
  });
}

/** 点数のつけ方の説明 */
export function scoringText(j: JudgeResult): string {
  return `7つをそれぞれ100点満点で採点し、背景ごとの重みで平均します。70点以上で、45点を下回る項目がなく、返済のゆとりが${j.bar}倍以上、年にならした利回り（IRR）がほしい利回り以上なら「適正」。総額を回収できない、家賃で返しきれない、頭金が貯金を超える、買値が家賃から見た価値を3割超上回る、のどれかに当てはまるか、48点未満なら「見送り」。その間が「条件つき」です。`;
}
