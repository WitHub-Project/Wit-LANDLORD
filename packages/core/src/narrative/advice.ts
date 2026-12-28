// 助言の画面（設計書7章「助言」。試作版の advice・WORDS・TALK・LIST と同じ文言）
import type { JudgeResult, Norm } from '../types';
import { calc, type CalcOptions } from '../engine/calc';
import { judge } from '../engine/judge';
import { levers, margins, type Levers, type Margins } from '../engine/levers';
import { bgOf } from '../samples';
import { man, mon, pct, plus, VN } from './format';

export type Tip = [title: string, body: string];

/** 自由記入から拾う言葉と、出す助言 */
export const WORDS: readonly [RegExp, string, string][] = [
  [
    /節税|税金/,
    '節税を理由にする前に',
    '戻る税金より、物件で失うお金が多ければ意味がありません。税引き後の通算がプラスかを先に見てください。なお、赤字のうち土地を買うための利息にあたる分は、給料の所得から差し引けません。',
  ],
  [
    /営業|勧誘|電話|すすめ|勧め|今だけ|今月中|急/,
    '急がされているときこそ、持ち帰る',
    '「今日中に」「ほかにも買いたい人がいる」は、あなたの都合ではありません。資料を持ち帰り、ここで計算してから返事をしましょう。断ったあとの再勧誘は、法律で禁じられています。',
  ],
  [
    /サブリース|家賃保証|一括借上|借り上げ/,
    '家賃保証は、ずっと同じ額ではない',
    '保証の家賃は見直しで下がることがあり、会社の側から解約されることもあります。見直しの時期と、下がったあとの家賃で計算し直してください。',
  ],
  [
    /頭金なし|自己資金.?(ゼロ|０|0)|フルローン|オーバーローン|お金がない/,
    '「頭金なし」は、借金が多いという意味',
    '最初の負担が軽いぶん、返済が重く、売るときにローンが残りやすくなります。年収や貯金の書類を書きかえる提案には、絶対に応じないでください。',
  ],
  [
    /子ども|子供|学費|教育|進学/,
    '学費は、物件のお金と別にしておく',
    '不動産は、ほしい日に現金にできません。進学の時期が決まっているお金は、預金で分けておきましょう。',
  ],
  [
    /相続|遺産|実家/,
    '相続は、分け方から考える',
    '建物は、きょうだいで等分しにくい財産です。また2027年1月1日以後の相続では、直前5年以内に買った賃貸用不動産は、原則として時価に近い評価になります。早めに税理士へ相談を。',
  ],
  [
    /転職|独立|起業|退職する/,
    '仕事が変わる前後の借入は慎重に',
    '収入が変わると、ローンの審査や返済の余力も変わります。次の収入が固まってから借りるほうが安全です。',
  ],
  [
    /妻|夫|反対|内緒|家族に言/,
    '家族と同じ画面を見て決める',
    '返済は長い年月つづきます。「きびしければ」の未来を一緒に見て、納得できるかを確かめてください。',
  ],
  [
    /生命保険|団信|保険がわり|保険代わり/,
    '保険のかわりかは、保険料とくらべる',
    '団信でローンが消えても、空室や修理の負担は家族に残ります。同じ保障の掛け捨て保険がいくらかも調べてみましょう。',
  ],
  [
    /リボ|カードローン|キャッシング/,
    '金利の高い借金があるなら、先に返す',
    '返すだけで、その金利と同じ利回りの投資をしたのと同じ効果があります。',
  ],
  [
    /住宅ローン(で|を使)/,
    '住宅ローンで貸す家を買ってはいけない',
    '自分が住むためのローンです。目的外に使うと、一括返済を求められることがあります。',
  ],
  [
    /不安|こわい|怖い|心配/,
    '不安は、数字にすると小さくできる',
    '「ためしてみる」で家賃と金利を悪いほうへ動かし、それでも暮らせるかを見てください。暮らせないなら、見送って正解です。',
  ],
];

/** 営業トークへの考え方（物件の種類ごとに2つ、共通で3つ） */
export const TALK: Record<'unitNew' | 'unit' | 'aptNew' | 'apt' | 'owned' | 'all', Tip[]> = {
  unitNew: [
    [
      '月々わずかな負担で、資産が持てます',
      '毎月払う時点で、投資としては赤字です。負担の合計と、売ったときに残る額を聞きましょう。',
    ],
    [
      '新しいので、ずっと安心です',
      '新しさの価値は、最初の入居で薄れます。築10年の似た部屋の家賃と売値を、一緒に見せてもらいましょう。',
    ],
  ],
  unit: [
    [
      '今の入居者がいるので、買った日から家賃が入ります',
      'その家賃が相場より高いと、次の入居者から収入が下がります。契約した時期と、近くの募集家賃を聞きましょう。',
    ],
    [
      '管理費が安いのでお得です',
      '修繕積立金が足りないと、あとで値上げや一時金があります。管理組合の積立額と工事の計画を見せてもらいましょう。',
    ],
  ],
  aptNew: [
    [
      '新築なので、満室はすぐです',
      '募集を始める時期と、満室になるまでの家賃ゼロの月数を計算に入れましょう。近くの空室の数も調べてください。',
    ],
    [
      '建築費は、家賃で十分まかなえます',
      '新築の高い家賃は長く続きません。築10年の家賃まで下げても返せるかを、計算し直してもらいましょう。',
    ],
  ],
  apt: [
    [
      '満室なので、利回りは確かです',
      '今の入居者が出たあと、同じ家賃で貸せるとは限りません。部屋ごとの入居時期と契約書を見せてもらいましょう。',
    ],
    [
      '古くても、家賃が入るから大丈夫です',
      '外壁・屋根・配管の工事が近いと、数年分の手残りが消えます。修理の記録と見積もりを求めましょう。',
    ],
  ],
  owned: [
    [
      '工事をすれば、すぐ借り手がつきます',
      '工事費を何年で取り戻せるかを聞きましょう。2社以上の管理会社に、借り手がつく家賃を査定してもらうと安心です。',
    ],
    [
      '土地があるなら、アパートを建てましょう',
      '土地の価値も投資額に入れて計算してください。建てたことで、更地で売るより安くなる場合があります。',
    ],
  ],
  all: [
    [
      '銀行が貸すのだから、良い物件です',
      '銀行が主に見ているのは、あなたの返す力です。物件がもうかるかは、別の話です。',
    ],
    [
      'ローンが終われば、年金がわりになります',
      '終わる年齢と、そのときの築年数を確かめましょう。そこまで修理費を払い続けられるかが大切です。',
    ],
    [
      '赤字でも、税金が戻るから得です',
      '赤字は、あなたのお金が減った結果です。売るときに税金が増えることもあります。',
    ],
  ],
};

/** 契約前チェック（全部14項目。条件で絞る） */
export const LIST: readonly [string, ('unit' | 'apt' | 'sub' | 'loan')?][] = [
  ['近くの似た部屋の家賃を、2つ以上の管理会社に聞いた'],
  ['近くの似た物件が、いくらで売れているか調べた'],
  ['今の入居者の契約書と、家賃の支払い状況を見た'],
  ['修繕の記録と、これからの工事予定を見た'],
  ['管理費と修繕積立金が、値上がりする予定か確かめた', 'unit'],
  ['土地の境界と、建て直しができるかを確かめた', 'apt'],
  ['洪水・土砂・地震の危険を、ハザードマップで見た'],
  ['新しい耐震基準（1981年6月以降）の建物か確かめた'],
  ['家賃保証の見直し時期と、解約の条件を読んだ', 'sub'],
  ['2つ以上の銀行で、金利と期間を聞いた', 'loan'],
  ['金利が1.5ポイント上がっても払えるか確かめた', 'loan'],
  ['重要事項説明書を、契約の前日までに受け取って読んだ'],
  ['売主・仲介会社の免許番号と、過去の処分を調べた'],
  ['家族に、きびしい未来まで見せて話した'],
];

/** 条件に当てはまる助言を順に集める（表示は上から6つ）。extra は名義ごとの助言（17のあとに並べる） */
export function adviceTips(d: Norm, j: JudgeResult, extra: Tip[] = [], opt: CalcOptions = {}): Tip[] {
  const r = j.r;
  const a: Tip[] = [];
  if (j.left < 0)
    a.push([
      '頭金の計画を組み直す',
      `貯金より${man(-j.left)}多く必要です。値段の低い物件にするか、ためてから始めましょう。`,
    ]);
  if (r.dscr !== null && r.dscr < 1)
    a.push([
      'この条件のまま、契約しない',
      `経費を引いた家賃は年${man(r.noi)}、返済は年${man(r.ads)}。差額を${d.hold}年払い続ける計画になっています。`,
    ]);
  if (!d.owned && j.ratio > 1.05)
    a.push([
      '値段の根拠を聞き、交渉する',
      `家賃から見た価値は${man(r.fair)}ほど。${man(d.price)}との差を説明できる材料（立地・広さ・将来の開発）があるか、売り手に聞いてください。`,
    ]);
  if (d.owned && j.ratio > 1.1)
    a.push([
      '「貸す」と「売る」を並べて比べる',
      `売れば${man(d.price)}、貸すと年${man(r.cf)}の手残り。思い入れも大切ですが、空き家のまま置くのがいちばん費用だけかかります。売る場合の査定も3社ほど取りましょう。`,
    ]);
  if (r.h.total < 0 && r.h.net >= 0)
    a.push([
      '最後に損をする計画だと知っておく',
      `${d.hold}年間の手残りと売却を合わせても、${man(-r.h.total)}のマイナスです。${d.owned ? '工事費を減らすか、売る道と比べてください。' : '持つ年数・値段・頭金を見直さないかぎり、入れたお金は戻りません。'}`,
    ]);
  if (r.h.net < 0)
    a.push([
      '売れない状態になることを知っておく',
      `${d.hold}年後に売ると、ローンを返すのに${man(-r.h.net)}足りません。急にお金が必要になっても、手放せない計画です。`,
    ]);
  if (r.irr !== null && r.irr < d.goalRate && r.h.total >= 0)
    a.push([
      '手間とリスクに見合うか考える',
      `年にならすと${pct(r.irr)}。ほしい利回り${pct(d.goalRate)}に届きません。ほかの使い道もくらべましょう。`,
    ]);
  if (j.s.cfM < -d.maxLoss)
    a.push([
      '悪い年のためのお金を分けておく',
      `悪いことが重なると、月に${mon(-j.s.cfM)}の持ち出しです。1年分の${man(-j.s.cfM * 12)}を、物件専用の口座に置けるか確かめてください。`,
    ]);
  if (j.left >= 0 && j.months < 6)
    a.push([
      '生活のお金を先に守る',
      `買ったあとに残るのは生活費の${Math.floor(j.months)}か月分です。6か月分（${man(d.living * 6)}）は手をつけないでおきましょう。`,
    ]);
  if (j.ev !== null && j.ev < 0)
    a.push([
      `「${d.eventName}」のお金を先に取り分ける`,
      `${d.eventIn}年後に${man(-j.ev)}足りない計算です。それまでに毎月${mon(-j.ev / d.eventIn / 12)}ためられるかが分かれ目です。`,
    ]);
  if (r.loan && d.age + d.years > d.retire)
    a.push([
      '仕事をやめる前に、返し終える道も見る',
      `返済は${d.age + d.years}歳まで。${d.retire}歳の時点で${man((r.Y[Math.max(0, d.retire - d.age - 1)] ?? r.Y[0]!).bal)}残ります。途中で多めに返す計画を立てましょう。`,
    ]);
  if ((r.ads + d.otherDebt) / Math.max(1, d.income) > 0.4)
    a.push([
      '借りすぎに注意する',
      `ほかのローンと合わせた返済は年収の${Math.round(((r.ads + d.otherDebt) / Math.max(1, d.income)) * 100)}%です。空室が続いたとき、給料だけで支えられるか確かめてください。`,
    ]);
  if (d.bg === 'tax')
    a.push([
      '税金の効果は、終わりまで見る',
      `税金を引いた後の通算は${plus(r.h.totalT)}。値下がりと売るときの税金まで入れた額です。建物を経費にできるのは、この条件だと${r.life}年ほどです。`,
    ]);
  if (d.bg === 'heir')
    a.push([
      '相続の新しいルールを確かめる',
      '2027年1月1日以後の相続では、直前5年以内に買ったり建てたりした賃貸用不動産は、原則として時価に近い評価になります。「買えば相続税が下がる」とは言い切れません。',
    ]);
  if (d.sublease)
    a.push([
      '家賃保証が下がったあとで計算し直す',
      `保証の家賃が1割下がると、手残りは月${mon(calc(d, { rent: 0.9 }, opt).cfM)}になります。`,
    ]);
  if (d.unit && !a.some((x) => x[0].includes('悪い年')))
    a.push([
      '一部屋なら、空室は「全部か、ゼロか」',
      `空けば収入はゼロ。3か月空くと${man(3 * r.rentM)}の家賃を失います。その間の返済と経費を、貯金から払えるようにしておきましょう。`,
    ]);
  if (d.rateType === 'var' && r.loan)
    a.push([
      '金利が上がったときの返済を知っておく',
      `1ポイント上がると、返済は月に${mon((calc(d, { rate: 1 }, opt).ads - r.ads) / 12)}増えます。固定金利の見積もりも取りましょう。`,
    ]);
  a.push(...extra);
  if (!a.length)
    a.push([
      '数字の裏づけを取る',
      '計画の形は整っています。あとは、家賃・売値・修理の予定を書類で確かめる段階です。',
    ]);
  return a;
}

/** 自由記入からの助言（最大5つ） */
export function memoTips(memo: string): Tip[] {
  return WORDS.filter((w) => w[0].test(memo || ''))
    .slice(0, 5)
    .map((w) => [w[1], w[2]]);
}

export type LeverView =
  | { kind: 'margins'; items: [label: string, value: string][] }
  | { kind: 'levers'; items: [label: string, value: string, hint: string][] }
  | { kind: 'combo'; price: string; equity: string; farAway: boolean }
  | { kind: 'none' };

/** margins は「はじめて赤字になる値」を返すので、1つ手前の値を切り捨てて「ここまでなら赤字にならない」値にする */
export function within(firstRed: number, step: number, digits: 0 | 1): string {
  const p = 10 ** digits;
  return (Math.floor(Math.max(0, firstRed - step) * p + 1e-6) / p).toFixed(digits);
}

/** 0.1万円に丸めた家賃では「適正」に届かないときは、切り上げた額を見せる */
function shownRent(d: Norm, rent: number, opt: CalcOptions): number {
  const m = Math.round(rent * 10) / 10;
  const ok = judge({ ...d, market: m, rent: Math.max(m, d.rent) }, opt).v === 'go';
  return ok ? m : Math.ceil(rent * 10 - 1e-6) / 10;
}

/** 「適正」に届く条件、または赤字にならない限界 */
export function leverView(d: Norm, j: JudgeResult, opt: CalcOptions = {}): LeverView {
  if (j.v === 'go') {
    const mg: Margins = margins(d, opt);
    return {
      kind: 'margins',
      items: [
        ['家賃の値下がり', mg.rent === null ? '90%まで' : within(mg.rent, 0.5, 0) + '%まで'],
        ...(mg.rate !== null || j.r.loan
          ? [
              [
                '金利の上昇',
                mg.rate === null ? '12ポイント以上' : within(mg.rate, 0.05, 1) + 'ポイントまで',
              ] as [string, string],
            ]
          : []),
        ['空室の増加', mg.vac === null ? '95ポイントまで' : within(mg.vac, 0.5, 0) + 'ポイントまで'],
      ],
    };
  }
  const L: Levers = levers(d, opt);
  const lv: [string, string, string][] = [];
  if (L.price)
    lv.push(['値段', man(Math.floor(L.price)) + '以下', `いまより${man(d.price - Math.floor(L.price))}安く`]);
  if (L.equity)
    lv.push([
      '自分で出すお金',
      man(Math.ceil(L.equity)) + '以上',
      `あと${man(Math.ceil(L.equity) - d.equity)}増やす`,
    ]);
  if (L.rate) lv.push(['金利', pct(L.rate) + '以下', 'ほかの銀行にも聞く']);
  if (L.years) lv.push(['返す期間', L.years + '年以上', `終わるのは${d.age + L.years}歳`]);
  if (L.rent)
    lv.push(['ひと月の家賃', mon(shownRent(d, L.rent, opt)) + '以上', '相場がそこまであるか調べる']);
  if (lv.length) return { kind: 'levers', items: lv };
  if (L.combo)
    return {
      kind: 'combo',
      price: man(L.combo.price),
      equity: man(L.combo.equity),
      farAway: L.combo.price < d.price * 0.85,
    };
  return { kind: 'none' };
}

/** 営業トーク（最初の2つを開いて表示する） */
export function talkTips(d: Norm): Tip[] {
  const key = d.owned ? 'owned' : d.unit ? (d.isNew ? 'unitNew' : 'unit') : d.isNew ? 'aptNew' : 'apt';
  return [...TALK[key], ...TALK.all];
}

/** 契約前チェック（物件の種類・家賃保証・借入の有無で絞る） */
export function checklist(d: Norm, hasLoan: boolean): string[] {
  return LIST.filter(
    (x) =>
      !x[1] ||
      (x[1] === 'unit' && d.unit) ||
      (x[1] === 'apt' && !d.unit) ||
      (x[1] === 'sub' && d.sublease) ||
      (x[1] === 'loan' && hasLoan),
  )
    .filter((x) => !d.isNew || !/入居者の契約書|修繕の記録|新しい耐震/.test(x[0]))
    .filter((x) => !d.owned || !/入居者の契約書|売主|重要事項/.test(x[0]))
    .map((x) => x[0]);
}

export function checkCountText(total: number, done: number): string {
  return done === total
    ? 'すべて確認できました。'
    : `${total}項目のうち、${done}項目を確認ずみ。残りが埋まるまで、契約は待ちましょう。`;
}

/** 結果のコピー（クリップボードに入れる文章） */
export function copyText(d: Norm, j: JudgeResult, tips: Tip[]): string {
  const r = j.r;
  return `【大家さんになる前に・判定結果】\n背景：${bgOf(d.bg).t}\n判定：${VN[j.v]}（${j.score}点）\n値段 ${man(d.price)}／自分のお金 ${man(r.cash)}／借入 ${man(r.loan)}（${pct(d.rate)}・${d.years}年）\n毎月の手残り ${mon(r.cfM)}／${d.hold}年の通算 ${plus(r.h.total)}（税引前）\n\n助言\n${tips
    .slice(0, 6)
    .map((x, i) => `${i + 1}. ${x[0]}：${x[1]}`)
    .join('\n')}\n\n※入力した数字にもとづく目安です。`;
}

/** 逆算の見出し */
export const leverHeading = (v: JudgeResult['v']) =>
  v === 'go' ? '赤字にならない、ボーダーラインは？' : 'ここを変えれば「適正」に届く';

/** 逆算の説明文（つまみ1つで届くとき・組み合わせで届くとき・届かないとき） */
export function leverText(view: LeverView): string {
  switch (view.kind) {
    case 'levers':
      return 'どれか一つだけ変えた場合の目安です。';
    case 'combo':
      return `一つを直すだけでは届きません。値段が${view.price}以下になり、自分のお金を${view.equity}出して、ようやく届きます。${view.farAway ? '値引きで届く差ではないので、別の物件を探すほうが近道です。' : ''}`;
    case 'none':
      return 'ふつうに直せる範囲では「適正」に届きません。この物件は見送り、別の選択肢と比べることをおすすめします。';
    case 'margins':
      return '';
  }
}

/** 困ったときの相談先 [見出し, 本文] */
export function consultTips(d: Pick<Norm, 'owned'>): Tip[] {
  return [
    ['しつこい勧誘や契約の不安', '消費者ホットライン「188」。近くの消費生活センターにつながります。'],
    ...(d.owned
      ? []
      : ([
          [
            'もう申し込んでしまった',
            '売主が不動産会社で、事務所など以外の場所で申し込んだ場合は、書面で説明を受けた日から8日以内なら取りやめられることがあります（クーリング・オフ）。早めに188へ。',
          ],
        ] as Tip[])),
    ['税金と相続', '税理士、または税務署。'],
    ['家計全体', '物件を売らないファイナンシャルプランナー。'],
  ];
}

export const adviceLead = (v: JudgeResult['v'], trial: boolean) =>
  `判定は「${VN[v]}」。あなたの数字から、大事な順に並べました。${trial ? '「ためしてみる」で動かした条件で表示しています。' : ''}`;
