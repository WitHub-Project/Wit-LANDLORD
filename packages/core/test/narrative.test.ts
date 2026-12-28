// 試作版との文言の一致（画面に出る文章）。ゴールデンは pnpm golden で作り直す
import { describe, expect, it } from 'vitest';
import {
  NAME,
  SCORE_KEYS,
  VN,
  adviceLead,
  adviceTips,
  calc,
  checkCountText,
  checklist,
  consultTips,
  explain,
  heavyText,
  lead,
  legacyTax,
  leverHeading,
  leverText,
  leverView,
  loanRows,
  memoTips,
  nameOf,
  norm,
  rentFlow,
  scoringText,
  stat,
  story,
  talkTips,
  unsure,
  watch,
  yearRows,
  detailRows,
  judge,
  type Form,
  type ScenarioKey,
} from '../src/index';
import texts from './golden/texts.json' with { type: 'json' };

const opt = { tax: legacyTax };

/** 逆算の表示を直した見本（DEC-035）。家賃は、丸めた額でも届くように切り上げる。syn5 は IRR の探し方を直したため */
const RENT_HINT = '相場がそこまであるか調べる';
const LEV_FIXED: Record<string, string[][]> = {
  old: [
    ['値段', '1,060万円以下', 'いまより80万円安く'],
    ['ひと月の家賃', '7万円以上', RENT_HINT],
  ],
  syn5: [
    ['値段', '9,842万円以下', 'いまより2,940万円安く'],
    ['ひと月の家賃', '93.5万円以上', RENT_HINT],
  ],
  syn26: [
    ['値段', '2,090万円以下', 'いまより1,394万円安く'],
    ['ひと月の家賃', '19.8万円以上', RENT_HINT],
  ],
  syn38: [
    ['値段', '403万円以下', 'いまより330万円安く'],
    ['ひと月の家賃', '7.1万円以上', RENT_HINT],
  ],
};
/** 頭金0円で年何%かを出せないときの文（DEC-035） */
const noEquityText = (p: string) =>
  p.replace(
    /年にならすと—。ほしい利回り[\d.]+%を満たします。/,
    '自分で出すお金が0円なので、年何%かは計算できません。',
  );

describe.each(texts.map((t) => [t.id, t] as const))('%s', (_id, g) => {
  const f = g.f as Form;
  const d = norm(f);
  const j = judge(d, opt);

  it('入力チェックとお金の表', () => {
    const w = watch(f, d, calc(d, {}, opt));
    expect(w.you).toEqual(g.watchYou);
    expect(w.home).toEqual(g.watchHome);
    expect(w.money).toEqual(g.watchMoney);
    expect(loanRows(d, j.r).flatMap((x) => [x.label, x.value])).toEqual(g.loan);
  });

  it('判断の画面', () => {
    expect([VN[j.v], `${j.score}点`]).toEqual(g.stamp);
    expect(lead(d, j)).toBe(g.lead);
    expect(j.stops).toEqual(g.stops);
    const u = unsure(d);
    expect(u.length ? `まだ仮の判定です。${u.join('・')}は目安の数字で計算しています。` : null).toBe(
      g.unsure,
    );
    const fl = rentFlow(d, j);
    expect(fl.title).toBe(g.flowTitle);
    expect(fl.key.map((k) => k.label + k.value)).toEqual(g.flowKey);
    expect(heavyText(d, j)).toBe(g.heavy);
    expect(
      SCORE_KEYS.map((k) => {
        const [val, p] = explain(k, d, j);
        return { h3: nameOf(k, d) + stat(j.sc[k])[1], val, p, bar: `${Math.round(j.sc[k])}点` };
      }),
    ).toEqual(g.checks.map((x) => ({ ...x, p: noEquityText(x.p) })));
    expect(detailRows(d, j)).toEqual(g.detailRows);
    expect(yearRows(d, j)).toEqual(g.yearRows);
    expect(scoringText(j)).toBe(g.scoring);
    expect(Object.keys(NAME)).toEqual([...SCORE_KEYS]);
  });

  it.each(['good', 'base', 'bad'] as ScenarioKey[])('未来（%s）', (s) => {
    const st = story(d, s, false, opt);
    const e = (g.story as Record<string, (typeof g.story)['base']>)[s]!;
    expect(st.headline.text).toBe(e.h);
    expect(st.sub).toBe(e.sub);
    expect(st.segNote).toBe(e.seg);
    expect(
      st.events.map((x) => ({
        yr: x.t ? `${x.t}年後` : 'いま',
        age: `${x.age}歳`,
        h3: x.title,
        p: x.body,
        num: x.num,
      })),
    ).toEqual(e.events);
    expect(st.end.title).toBe(e.endH);
    expect(st.end.body).toBe(e.endP);
    expect(st.chart.note).toBe(e.chart);
  });

  it('助言の画面', () => {
    expect(adviceLead(j.v, false)).toBe(g.adviceLead);
    const tips = adviceTips(d, j, [], opt);
    expect(tips.slice(0, 6)).toEqual(g.tips);
    expect(memoTips(d.memo)).toEqual(g.memoTips);
    expect(g.leverH).toContain(leverHeading(j.v));
    const lv = leverView(d, j, opt);
    if (lv.kind === 'margins')
      // 試作版は、はじめて赤字になる値を丸めて出していた。いまは赤字にならない値（切り捨て）を出す（DEC-035）
      lv.items.forEach(([label, value], i) => {
        const [gl, gv, gn] = g.lev[i] as [string, string, string];
        expect([label, '1年目、それだけが起きた場合']).toEqual([gl, gn]);
        const diff = parseFloat(gv) - parseFloat(value);
        expect(diff).toBeGreaterThanOrEqual(0);
        expect(diff).toBeLessThanOrEqual(label === '金利の上昇' ? 0.11 : 1);
      });
    else if (lv.kind === 'levers') expect(lv.items).toEqual(LEV_FIXED[g.id] ?? g.lev);
    else expect(g.lev).toEqual([]);
    expect(lv.kind === 'margins' ? [] : [leverText(lv)]).toEqual(g.levP);
    expect(talkTips(d).map((x, i) => [`「${x[0]}」`, x[1], i < 2])).toEqual(g.talk);
    const cl = checklist(d, j.r.loan > 0);
    expect(cl).toEqual(g.checklist);
    expect(checkCountText(cl.length, 0)).toBe(g.checkCount);
    expect(
      consultTips(d)
        .map(([h, b]) => h + '：' + b)
        .join(''),
    ).toBe(g.consult.join(''));
  });
});
