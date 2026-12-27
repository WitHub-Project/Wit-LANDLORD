// 判断の画面（判子・家賃のゆくえ・つまみ・7つの理由・くわしい数字・くらべる表）
import {
  SCORE_KEYS,
  TERM,
  VN,
  buyerCompare,
  detailRows,
  explain,
  heavyText,
  judge,
  lead,
  leverView,
  man,
  mon,
  nameOf,
  norm,
  pct,
  plus,
  rentFlow,
  scoringText,
  stat,
  unsure,
  yearRows,
  type JudgeResult,
  type Norm,
  type NumKey,
} from '@ooya/core';
import { useMemo } from 'preact/hooks';
import { actions, current, type State } from '../state';
import { track } from '../net/analytics';
import { GoButton, ScreenHeading } from '../ui';
import { sampleCounts } from './forms';

export function useJudged(s: State) {
  return useMemo(() => {
    const d = norm(current(s));
    return { d, j: judge(d) };
  }, [s.f, s.trial]);
}

/** 見本のままの数字が残っていることを知らせる */
function SampleNote({ s }: { s: State }) {
  const n = sampleCounts(s);
  if (!n.all) return null;
  const go = (
    [
      ['you', 'あなた', n.you],
      ['home', '物件', n.home],
      ['money', 'お金', n.money],
    ] as const
  ).filter((x) => x[2] > 0);
  return (
    <div class="eg smp-sum">
      <p>
        <b>見本のままの数字が、{n.all}か所あります。</b>
        書きかえるほど、あなたの結果に近づきます。
      </p>
      <p class="row">
        {go.map(([id, label, c]) => (
          <a href={`#${id}`} key={id}>
            {label}
            <b>{c}</b>
          </a>
        ))}
      </p>
    </div>
  );
}

/** 判定の下に、先に知りたい3つの数字を並べる */
function KeyNumbers({ d, j }: { d: Norm; j: JudgeResult }) {
  const lv = useMemo(() => leverView(d, j), [d, j]);
  const third: [string, string, string] =
    lv.kind === 'levers'
      ? [`適正に届く${lv.items[0]![0]}`, lv.items[0]![1], lv.items[0]![2]]
      : lv.kind === 'combo'
        ? ['適正に届く値段', `${lv.price}以下`, `自分のお金も${lv.equity}必要`]
        : lv.kind === 'margins'
          ? [`${lv.items[0]![0]}`, lv.items[0]![1], '赤字にならない範囲']
          : ['適正に届く条件', 'なし', '別の物件ともくらべる'];
  const rows: [string, string, string, boolean][] = [
    ['毎月の手残り', mon(j.r.cfM), d.goalCF ? `希望は月${mon(d.goalCF)}` : '税金を引く前', j.r.cfM < 0],
    [`${d.hold}年後に売ると`, plus(j.r.h.total), '全部合わせた損得', j.r.h.total < 0],
    [...third, false],
  ];
  return (
    <div class="keys">
      {rows.map(([a, b, c, bad]) => (
        <div key={a} class={bad ? 'bad' : undefined}>
          {a}
          <b>{b}</b>
          <span>{c}</span>
        </div>
      ))}
    </div>
  );
}

function Verdict({ d, j, s }: { d: Norm; j: JudgeResult; s: State }) {
  const u = unsure(d);
  const fl = rentFlow(d, j);
  /** 赤字のとき、帯のどこから持ち出しになるか */
  const over = j.r.cf < 0 ? Math.min(100, ((d.rent * 12) / fl.total) * 100) : null;
  return (
    <div id="verdict">
      <div class={`ver ${j.v}`}>
        <div class="stamp" role="img" aria-label={`判定は${VN[j.v]}、${j.score}点`}>
          <span>{VN[j.v]}</span>
          <small>{j.score}点</small>
        </div>
        <div>
          <ScreenHeading>{lead(d, j)}</ScreenHeading>
        </div>
      </div>
      <div class="card">
        <KeyNumbers d={d} j={j} />
        <SampleNote s={s} />
        {j.stops.length ? (
          <ul class="stops">
            {j.stops.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        ) : null}
        {u.length ? (
          <p class="sm">
            <b>まだ仮の判定です。</b>
            {u.join('・')}は目安の数字で計算しています。
          </p>
        ) : null}
        <div class="blk">
          <h3>{fl.title}</h3>
          <div
            class="flow"
            role="img"
            aria-label={`家賃の内訳。${fl.key.map((k) => `${k.label}${k.value}`).join('、')}`}
          >
            {fl.parts.map((p) =>
              p.value > 0 ? (
                <i
                  key={p.label}
                  style={{ width: `${(p.value / fl.total) * 100}%`, background: `var(--${p.color})` }}
                />
              ) : null,
            )}
            {over !== null ? <em style={{ left: `${over}%` }} /> : null}
          </div>
          {over !== null ? (
            <p class="sm over">
              <b>赤い枠</b>が、家賃では足りず自分で出す分です。
            </p>
          ) : null}
          <div class="key">
            {fl.key.map((k) => (
              <div key={k.label}>
                <i style={{ background: `var(--${k.color})` }} />
                <span>{k.label}</span>
                <b>{k.value}</b>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

let sliderUsed = false;

function TryPanel({ s, d, j }: { s: State; d: Norm; j: JudgeResult }) {
  const b = norm(s.f);
  const R: Record<'price' | 'market' | 'equity' | 'rate', [number, number, number]> = {
    price: [b.price * 0.5, b.price * 1.2, Math.max(1, Math.round(b.price / 200))],
    market: [b.market * 0.6, b.market * 1.2, b.market > 20 ? 0.5 : 0.1],
    equity: [0, Math.max(b.savings, b.equity, 1), 10],
    rate: [0.5, 7, 0.1],
  };
  const L = {
    price: b.owned ? '売ったら残る額' : '値段',
    market: '相場の家賃（月）',
    equity: '自分で出すお金',
    rate: '金利',
  };
  const F = { price: man, market: mon, equity: man, rate: (x: number) => pct(x) };
  const keys = Object.keys(R) as (keyof typeof R)[];
  return (
    <div id="try">
      <div class="try">
        <h3>条件を動かして、ためしてみる</h3>
        <p class="sm">つまみを動かすと、判定・未来・助言がすべて変わります。入力した数字は消えません。</p>
        <div class="g">
          {keys.map((k) => (
            <div key={k}>
              <label htmlFor={`t-${k}`}>
                <span>{L[k]}</span>
                <output id={`o-${k}`} for={`t-${k}`}>
                  {F[k](d[k])}
                </output>
              </label>
              <input
                type="range"
                id={`t-${k}`}
                min={R[k][0]}
                max={R[k][1]}
                step={R[k][2]}
                value={d[k]}
                aria-valuetext={F[k](d[k])}
                onInput={(e) => {
                  const v = +e.currentTarget.value;
                  if (!sliderUsed) {
                    sliderUsed = true;
                    track('slider_use');
                  }
                  actions.setTrial(k as NumKey, v, k === 'market' ? { rent: Math.max(b.rent, v) } : {});
                }}
              />
            </div>
          ))}
        </div>
        <div class="mini" id="mini" aria-live="polite">
          <span class={`mv ${j.v}`}>
            {VN[j.v]}
            <small>{j.score}点</small>
          </span>
          <span>
            毎月の手残り<b>{mon(j.r.cfM)}</b>
          </span>
          <span>
            {d.hold}年の通算<b>{plus(j.r.h.total)}</b>
          </span>
        </div>
        <p class="row mb0">
          <button type="button" class="btn b" id="t-reset" onClick={() => actions.resetTrial()}>
            元の数字に戻す
          </button>
          <button
            type="button"
            class="btn"
            id="t-save"
            onClick={() => {
              actions.saveCompare({
                v: j.v,
                s: j.score,
                p: d.price,
                e: j.r.cash,
                c: j.r.cfM,
                t: j.r.h.total,
              });
              requestAnimationFrame(() =>
                document.getElementById('cmp')?.scrollIntoView({ block: 'center' }),
              );
            }}
          >
            くらべる表に残す
          </button>
        </p>
      </div>
    </div>
  );
}

function BuyerCompare({ d }: { d: Norm }) {
  const rows = buyerCompare(d);
  return (
    <>
      <h3 class="blk-s">名義によるちがい（概算）</h3>
      <div class="scroll">
        <table>
          <thead>
            <tr>
              <th />
              <th>1年目の税</th>
              <th>売る年までの税の合計</th>
              <th>税引後の通算</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.label}>
                <td>{r.label}</td>
                <td>{plus(r.firstTax)}</td>
                <td>{plus(r.totalTax)}</td>
                <td>{plus(r.totalT)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p class="sm sub">
        同じ物件を、いまの名義と「新しく法人をつくった場合」で計算しました。マイナスの税は、ほかの所得の税が減る分です。法人は、法人の手元に残る額です（個人が受け取るときの税はふくみません）。どれも概算です。
      </p>
    </>
  );
}

function Detail({ s, d, j }: { s: State; d: Norm; j: JudgeResult }) {
  return (
    <div id="detail">
      <div class="blk">
        <h2>判断の理由は、この7つ</h2>
        <p class="sub">{heavyText(d, j)}</p>
        {SCORE_KEYS.map((k) => {
          const [a, b] = explain(k, d, j);
          const [c, n] = stat(j.sc[k]);
          return (
            <div class={`ck ${c}`} key={k}>
              <h3>
                {nameOf(k, d)}
                <span class="tag">{n}</span>
              </h3>
              <div class="val">{a}</div>
              <div class="bar" role="img" aria-label={`${Math.round(j.sc[k])}点`}>
                <i style={{ width: `${j.sc[k]}%` }} />
              </div>
              <p>{b}</p>
              <p class="sm sub">{TERM[k]}</p>
            </div>
          );
        })}
      </div>
      <div class="blk">
        <details>
          <summary>くわしい数字を見る（利回り・IRRなど）</summary>
          <table class="why">
            <tbody>
              {detailRows(d, j).map((t) => (
                <tr key={t[0]}>
                  <td>
                    <b>{t[0]}</b>
                  </td>
                  <td>{t[1]}</td>
                  <td>{t[2]}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <BuyerCompare d={d} />
        </details>
        <details>
          <summary>年ごとの動き</summary>
          <div class="scroll">
            <table>
              <thead>
                <tr>
                  <th>年</th>
                  <th>手残り</th>
                  <th>ローン残り</th>
                  <th>売れる値段</th>
                  <th>通算</th>
                </tr>
              </thead>
              <tbody>
                {yearRows(d, j).map((r) => (
                  <tr key={r[0]}>
                    {r.map((c, i) => (
                      <td key={i}>{c}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p class="sm sub">
            「通算」は、その年に売った場合の損得（税金を引く前）。売る手数料は4%、経費は毎年1%ずつ増えると見ています。
          </p>
        </details>
        <details>
          <summary>点数のつけ方</summary>
          <p>{scoringText(j)}</p>
          <p class="sm sub">決まった計算ルールで判断しています。文章を作るAIサービスには接続していません。</p>
        </details>
      </div>
      {s.saved.length ? (
        <div class="blk" id="cmp">
          <h3>くらべる表</h3>
          <div class="scroll">
            <table>
              <thead>
                <tr>
                  <th />
                  <th>判定</th>
                  <th>値段</th>
                  <th>自分のお金</th>
                  <th>月の手残り</th>
                  <th>通算</th>
                </tr>
              </thead>
              <tbody>
                {s.saved.map((x) => (
                  <tr key={x.i}>
                    <td>{x.n}</td>
                    <td>
                      {VN[x.v]} {x.s}点
                    </td>
                    <td>{man(x.p)}</td>
                    <td>{man(x.e)}</td>
                    <td>{mon(x.c)}</td>
                    <td>{plus(x.t)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p>
            <button type="button" class="btn b" id="cl" onClick={() => actions.clearCompare()}>
              表を空にする
            </button>
          </p>
        </div>
      ) : null}
      <p class="row blk">
        <GoButton to="money" back>
          入力を直す
        </GoButton>
        <GoButton to="story">次へ：あなたの未来</GoButton>
      </p>
    </div>
  );
}

export function Result({ s }: { s: State }) {
  const { d, j } = useJudged(s);
  return (
    <section class="st" id="s-result">
      <Verdict d={d} j={j} s={s} />
      <div class="card">
        <TryPanel s={s} d={d} j={j} />
        <Detail s={s} d={d} j={j} />
      </div>
    </section>
  );
}
