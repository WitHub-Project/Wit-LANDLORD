// 背景・あなた・物件・お金の画面
import { BG, calc, loanRows, norm, watch } from '@ooya/core';
import { useMemo, useState } from 'preact/hooks';
import { actions, type State } from '../state';
import { AdSlot } from '../ads';
import {
  Fields,
  GroupedFields,
  HOME_GROUPS,
  Notes,
  YOU_GROUPS,
  buyerFields,
  homeExtraFields,
  homeFields,
  moneyFields,
  youFields,
} from './forms';
import { GoButton, ScreenHeading } from '../ui';
import { Hero } from './hero';
import { ReadLinks } from './reads';

/** 間取り図の部屋の絵（試作版の ART を要素にしたもの） */
const ART: preact.JSX.Element[] = [
  <path d="M4 4h66v66H4zM4 26h44v44M26 26V4M48 26h22M48 48h22M26 48h22" />,
  <>
    <rect x="22" y="6" width="46" height="18" />
    <circle cx="45" cy="42" r="10" />
    <path d="M32 15h26M35 52q10 8 20 0" />
  </>,
  <>
    <rect x="14" y="6" width="54" height="34" rx="10" />
    <circle cx="26" cy="23" r="3" />
    <circle cx="60" cy="58" r="10" />
  </>,
  <path d="M6 12h62v52H6zM18 12v52M30 12v52M42 12v52M54 12v52M10 38h52M56 32l7 6-7 6" />,
  <>
    <rect x="10" y="6" width="58" height="24" />
    <circle cx="24" cy="18" r="7" />
    <circle cx="43" cy="18" r="7" />
    <circle cx="59" cy="18" r="4" />
    <path d="M10 42h58M10 48h58" />
  </>,
  <path d="M8 66V10M8 66h56M8 10a56 56 0 0 1 56 56" />,
  <path d="M6 8h62v56H6zM6 36h62M16 8v28M26 8v28M36 8v28M46 8v28M56 8v28M12 36l50 28" />,
  <>
    <rect x="10" y="10" width="26" height="54" />
    <rect x="40" y="10" width="26" height="54" />
    <path d="M10 26h26M40 26h26" />
    <rect x="15" y="13" width="16" height="9" />
    <rect x="45" y="13" width="16" height="9" />
  </>,
];

export function Why({ s }: { s: State }) {
  // はじめて来た人には、まだ選んでいない状態で見せる
  const picked = !!s.touched.bg || s.seen > 0;
  const bg = BG.find((b) => b.id === s.f.bg);
  // 前に書いた事情があれば、開いて見せる（書いている途中で閉じないよう、最初に1度だけ決める）
  const [memoOpen] = useState(() => !!s.f.memo);
  return (
    <>
      <Hero />
      <section class="st" id="s-why">
        <ScreenHeading>
          その不動産投資、
          <br />
          あなたに合っていますか
        </ScreenHeading>
        <div class="card">
          <p class="sub lead-w">
            同じ物件でも、買う理由がちがえば答えは変わります。まず、いちばん近い部屋を選んでください。
          </p>
          <p class="sub lead-w">
            入力した家計や年収などの機微なデータは一切サーバーへ送信せず、ブラウザ内のみで完結して計算します。
          </p>
          <div class="plan" id="plan">
            {BG.map((b, i) => (
              <button
                class="room"
                type="button"
                data-bg={b.id}
                aria-pressed={picked && s.f.bg === b.id}
                key={b.id}
                onClick={() => actions.selectBg(b.id)}
              >
                <svg viewBox="0 0 74 74" aria-hidden="true">
                  {ART[i]}
                </svg>
                <b>{b.t}</b>
                <span>{b.s}</span>
              </button>
            ))}
          </div>
          <details class="memo" open={memoOpen}>
            <summary>あなたの事情を、自分の言葉で（書かなくても進めます）</summary>
            <p class="sm sub" id="memo-h">
              例：「職場に来た営業の人に、節税になるとすすめられた。妻は反対している」。気になる言葉を拾って、助言に反映します。この欄の文章も、端末の外には送りません。
            </p>
            <textarea
              id="memo"
              maxLength={600}
              aria-label="あなたの事情を、自分の言葉で"
              aria-describedby="memo-h"
              value={s.f.memo ?? ''}
              onInput={(e) => actions.setMemo(e.currentTarget.value)}
            />
          </details>
          <div class={`row${picked ? ' gobar' : ''}`}>
            {picked && bg ? <span class="gobar-t">「{bg.t}」</span> : null}
            <GoButton to="you">次へ：あなたのこと</GoButton>
          </div>
          <AdSlot />
        </div>
        {/* このツールの説明と、疑問に答えるページへの入口（DEC-033） */}
        <div class="card doc" id="about-tool">
          <h2 class="blk-s">「大家さんになる前に」でわかること</h2>
          <p>
            「大家さんになる前に」は、不動産投資の物件を買う前に、その投資が自分の家計に合うかを確かめる無料のシミュレーションツールです。会員登録は要りません。
          </p>
          <ul>
            <li>
              <b>判定：</b>
              家賃で返しきれるか、買値は高すぎないかなど7つの項目を採点し、「適正・条件つき・見送り」に分けます（
              <a href="/criteria">判定の基準と計算の根拠</a>）
            </li>
            <li>
              <b>未来：</b>順調・ふつう・きびしいの3つの想定で、売る年までの手残りと損得を年表にします
            </li>
            <li>
              <b>助言：</b>どの数字をいくらに変えれば「適正」に届くかと、契約の前に確かめることを示します
            </li>
          </ul>
          <h2 class="blk-s">計算でわかること</h2>
          <ReadLinks />
        </div>
      </section>
    </>
  );
}

function useChecks(s: State) {
  return useMemo(() => {
    const d = norm(s.f);
    const r = calc(d);
    return { d, r, w: watch(s.f, d, r) };
  }, [s.f]);
}

export function You({ s }: { s: State }) {
  const { w } = useChecks(s);
  return (
    <section class="st" id="s-you">
      <ScreenHeading kicker="入力 1／3">あなたのことを教えてください</ScreenHeading>
      <div class="card">
        <p class="eg">
          <b class="smp">見本</b>{' '}
          の欄は、選んだ背景に合わせた仮の数字です。ご自分の数字に書きかえてください。同じでよければ「見本」を押すと、印が消えます。
        </p>
        <GroupedFields list={youFields(s.f)} groups={YOU_GROUPS} s={s} />
        <div id="g-you">
          <Notes items={w.you} />
        </div>
        <p class="row gobar">
          <GoButton to="why" back>
            戻る
          </GoButton>
          <GoButton to="home">次へ：物件のこと</GoButton>
        </p>
      </div>
    </section>
  );
}

export function Home({ s }: { s: State }) {
  const { w } = useChecks(s);
  return (
    <section class="st" id="s-home">
      <ScreenHeading kicker="入力 2／3">検討している物件は</ScreenHeading>
      <div class="card">
        <p class="eg">
          販売資料を見ながら入れてください。わからない欄は空欄のままで大丈夫です。目安の数字で計算し、結果で「確かめること」としてお知らせします。
        </p>
        <GroupedFields list={homeFields(s.f)} groups={HOME_GROUPS} s={s} />
        <details>
          <summary>くわしく決めたい人向けの設定</summary>
          <Fields list={homeExtraFields()} s={s} />
        </details>
        <div id="g-home">
          <Notes items={w.home} />
        </div>
        <p class="row gobar">
          <GoButton to="you" back>
            戻る
          </GoButton>
          <GoButton to="money">次へ：お金のこと</GoButton>
        </p>
      </div>
    </section>
  );
}

export function Money({ s }: { s: State }) {
  const { d, r, w } = useChecks(s);
  return (
    <section class="st" id="s-money">
      <ScreenHeading kicker="入力 3／3">お金はどう用意しますか</ScreenHeading>
      <div class="card">
        <Fields list={moneyFields()} s={s} />
        <div id="loan">
          <div class="scroll">
            <table>
              <caption class="vh">借入額と毎月の返済</caption>
              <tbody>
                {loanRows(d, r).map((x) => (
                  <tr key={x.label}>
                    <td>{x.strong ? <b>{x.label}</b> : x.label}</td>
                    <td>{x.strong ? <b>{x.value}</b> : x.value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <h3 class="blk-s">買う名義と税</h3>
        <Fields list={buyerFields(s.f)} s={s} />
        {s.f.buyer === 'corp' ? (
          <p class="sm sub">
            役員報酬、社会保険料、法人から個人へのお金の移し方は計算しません。法人の税は「法人の手元に残る額」として概算します。
          </p>
        ) : null}
        <div id="g-money">
          <Notes items={w.money} />
        </div>
        <p class="row gobar">
          <GoButton to="home" back>
            戻る
          </GoButton>
          <GoButton to="result" judge>
            判断する
          </GoButton>
        </p>
      </div>
    </section>
  );
}
