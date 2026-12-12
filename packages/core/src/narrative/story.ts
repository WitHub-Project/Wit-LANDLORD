// 未来ストーリー（設計書7章。試作版の story・draw の文言と同じ）
import type { CalcResult, Norm, ScenarioKey } from '../types';
import { calc, scen, type CalcOptions } from '../engine/calc';
import { SCN } from '../engine/constants';
import { at } from '../engine/util';
import { bgOf } from '../samples';
import { man, mon, plus } from './format';

export const SN: Record<ScenarioKey, [string, string]> = {
  good: ['順調なら', '家賃がほとんど下がらず、空室も少なめの未来です。'],
  base: ['ふつうなら', '入力した数字どおりに進んだ未来です。'],
  bad: ['きびしければ', '家賃が1割下がり、空室が10ポイント増え、売値が15%下がった未来です。'],
};

export interface StoryEvent {
  /** 何年後（0 は「いま」） */
  t: number;
  age: number;
  title: string;
  body: string;
  num: string;
}

export interface Story {
  r: CalcResult;
  headline: { age: number; win: boolean; amount: string; text: string };
  sub: string;
  segNote: string;
  events: StoryEvent[];
  end: { title: string; body: string };
  chart: ChartData;
}

export interface ChartData {
  /** 横軸の年数（最大40） */
  n: number;
  hold: number;
  hasLoan: boolean;
  /** [年, 売れる値段, ローンの残り] */
  points: [number, number, number][];
  note: string;
}

export function story(d: Norm, sc: ScenarioKey, trial: boolean, opt: CalcOptions = {}): Story {
  const r = calc(d, scen(d, sc), opt);
  const b = bgOf(d.bg);
  const A = (t: number) => d.age + t;
  const Y = (t: number) => at(r.Y, t);
  const left = d.savings - r.cash;
  const N = d.hold;
  const c: [number, string, string, string][] = [];
  const corp = d.buyer === 'corp';
  const segNote =
    SN[sc][1] + (sc === 'bad' && d.rateType !== 'fixed' && r.loan ? '金利も1.5ポイント上がります。' : '');
  const h = Y(N);
  const win = h.total >= 0;
  const amount = man(win ? h.total : -h.total);
  const headline = {
    age: A(N),
    win,
    amount,
    text: `${A(N)}歳のあなたは、${win ? `${amount}多く持っています` : `${amount}を失っています`}`,
  };
  const sub = `${N}年間の手残りと、売って残るお金を合わせ、最初に${d.owned ? '投じた価値（家の価値もふくむ）' : '出したお金'}を引いた額です。税金は引く前です。${trial ? '「ためしてみる」で動かした条件で表示しています。' : ''}`;

  c.push([
    0,
    d.owned ? '眠っていた家に、灯りがつく' : '契約書に名前を書く日',
    `${b.who}。そんな思いから、${d.owned ? `持っている家を${man(d.extra + d.fees)}かけて整え、貸すことにしました。` : `${man(d.price)}の物件を選びました。`}${r.loan ? `出したお金は${man(r.cash)}、借りたお金は${man(r.loan)}。` : `ローンは使わず、${man(r.cash)}を自分で出しました。`}`,
    left < 0 ? `貯金は${man(-left)}足りず、この時点で計画は止まります。` : `手元に残る貯金は${man(left)}。`,
  ]);
  const y1 = Y(1);
  c.push([
    1,
    y1.cf >= 0 ? '通帳に、家賃が残りはじめる' : '家賃は入る。でも残らない',
    y1.cf >= 0
      ? `家賃が入り、経費${r.loan ? 'と返済' : ''}を払っても、月に${mon(y1.cf / 12)}が残ります。${y1.cf / 12 < 1 ? 'うれしい反面、エアコンが一台壊れれば消えてしまう額です。' : 'すぐに使わず、修理のために取っておくと、あとが楽になります。'}`
      : `家賃が入っても、月に${mon(-y1.cf / 12)}足りません。${-y1.cf / 12 <= d.maxLoss ? '覚悟していた範囲ですが、一年つづくと重みがちがいます。' : '覚悟していた額を超え、家計のやりくりが始まります。'}`,
    `1年の手残り ${man(y1.cf)}`,
  ]);
  const m = Math.min(6, Math.max(2, Math.round(N / 2)));
  if (m < N) {
    const y = Y(m);
    const lo = d.unit || d.owned ? r.rentM * 2 + 10 : r.rentM * 0.5 + 35;
    c.push([
      m,
      '入居者が入れかわり、修理も重なる',
      `退去のあとの空き期間と、給湯器などの交換で、${man(lo)}ほどの出費が重なったとします。${y.cum >= lo ? `それまでにたまった${man(y.cum)}から払えました。` : y.cum > 0 ? `たまっていたのは${man(y.cum)}。足りない${man(lo - y.cum)}は、貯金から出します。` : `物件からのたくわえはなく、全額を貯金から出します。`}`,
      `貸せる家賃は、はじめの${Math.round(y.noi > 0 ? (1 - (d.rentDrop * (SCN[sc].drop ?? 1)) / 100) ** (m - 1) * 100 : 100)}%ほどに`,
    ]);
  }
  if (d.eventIn > 0 && d.eventCost > 0 && d.eventIn <= 35) {
    const e = left + Y(d.eventIn).cumT;
    c.push([
      d.eventIn,
      `「${d.eventName}」の年がくる`,
      e >= d.eventCost
        ? `必要な${man(d.eventCost)}は、残しておいた貯金と物件のお金（合わせて${man(e)}）で用意できます。投資が、家族の予定のじゃまをしませんでした。`
        : `必要なのは${man(d.eventCost)}。残しておいた貯金と物件のお金は${man(Math.max(0, e))}で、${man(d.eventCost - Math.max(0, e))}足りません。不動産はすぐに売れないので、別の準備が要ります。`,
      'これから新しくためる貯金は、ふくめていません',
    ]);
  }
  const rt = d.retire - d.age;
  if (rt > 0 && rt <= 35 && rt !== N) {
    const y = Y(rt);
    c.push([
      rt,
      '仕事をやめる日',
      `${rt > N ? 'もし売らずに持っていれば、' : ''}${y.bal > 1 ? `ローンはまだ${man(y.bal)}残っています。給料がなくなっても返済は続きます。` : 'ローンは残っていません。'}${y.cf >= 0 ? `物件からは月に${mon(y.cf / 12)}が入ります。` : `しかも物件は、月に${mon(-y.cf / 12)}の持ち出しです。`}`,
      d.goalCF
        ? y.cf / 12 >= d.goalCF
          ? `希望の月${mon(d.goalCF)}に届いています`
          : `希望は月${mon(d.goalCF)}でした`
        : '',
    ]);
  }
  c.push([
    N,
    win ? '売って、ひと区切りつける' : h.net < 0 ? '売りたくても、売れない' : '売って、損がはっきりする',
    `物件は${man(h.gross)}ほどで売れそうです。${r.loan ? `${h.bal >= 1 ? `残ったローンは${man(h.bal)}。` : 'ローンは返し終わっています。'}` : ''}手数料と返済をすませると、${h.net >= 0 ? `手元に${man(h.net)}が残ります。` : `${man(-h.net)}足りず、そのお金を用意しないと手放せません。`}${win ? (d.bg === 'heir' ? '家族には、分けやすい現金の形で残せます。' : '次の物件に進むことも、ここでやめることも選べます。') : d.owned ? '家賃は入りましたが、工事費と値下がりの分を取り戻せませんでした。' : '「買うとき」に決まっていた差が、「売るとき」に表に出ました。'}`,
    `通算 ${plus(h.total)}（${corp ? '法人の手元に残る額の概算' : '税金を引いた後の概算'} ${plus(h.totalT)}）`,
  ]);
  if (r.loan && d.years !== N && d.years <= 45) {
    const y = r.Y[Math.min(r.Y.length, d.years + 1) - 1]!;
    c.push([
      d.years,
      d.years > N ? '売らずに持ち続けたなら' : 'ローンを返し終える',
      `${A(d.years)}歳で返済が終わり、次の年からは月に${mon(y.noi / 12)}が残るようになります。${A(d.years) > 75 ? 'ただ、ずいぶん先の話です。建物も同じだけ年をとっています。' : '建物の修理費を別にためておくと安心です。'}`,
      '',
    ]);
  }
  c.sort((a, b) => a[0] - b[0]);
  const events = c.map(([t, title, body, num]) => ({ t, age: A(t), title, body, num }));

  const bank = r.E * (1.005 ** N - 1);
  const end = {
    title: `もし、${d.owned ? '貸さずに今すぐ売った' : 'この物件を買わなかった'}ら`,
    body: `同じ${man(r.E)}を年0.5%の預金に置いたとすると、${N}年後に増えるのは${man(bank)}です。${h.totalT > bank ? `投資した未来は、税金を引いた後でこれを${man(h.totalT - bank)}上回ります。その差が、空室や値下がりのリスクを引き受けるごほうびです。見合うと感じるかが、あなたの判断です。` : `投資した未来は、税金を引いた後でこれを${man(bank - h.totalT)}下回ります。${d.owned ? '今すぐ売るほうが、' : '買わないほうが、'}お金の面では有利な計算です。`}`,
  };
  return { r, headline, sub, segNote, events, end, chart: chartData(d, r) };
}

/** グラフの点と、グラフの下の1文 */
export function chartData(d: Norm, r: CalcResult): ChartData {
  const n = Math.min(40, Math.max(d.hold + 2, r.loan ? d.years : 0, 10));
  const points: [number, number, number][] = [
    [0, d.price, r.loan],
    ...r.Y.slice(0, n).map((y): [number, number, number] => [y.t, y.gross, y.bal]),
  ];
  const hy = points[Math.min(d.hold, points.length - 1)]!;
  const p1 = points[1] ?? hy;
  const note = r.loan
    ? (hy[2] < 1
        ? `売る年には、ローンは返し終わっています。売れる値段は${man(hy[1])}ほどです。`
        : hy[1] * 0.96 >= hy[2]
          ? `売る年には、売れる値段${man(hy[1])}がローンの残り${man(hy[2])}を上回っています。`
          : `売る年になっても、ローンの残り${man(hy[2])}が売れる値段${man(hy[1])}の手取りを上回っています。`) +
      (hy[0] && !d.owned && p1[1] < d.price * 0.93
        ? '最初の年の大きな落ち込みは、買値が家賃から見た価値より高いためです。'
        : '')
    : `ローンがないので、売れる値段${man(hy[1])}がほぼ手元に残ります。`;
  return { n, hold: d.hold, hasLoan: r.loan > 0, points, note };
}
