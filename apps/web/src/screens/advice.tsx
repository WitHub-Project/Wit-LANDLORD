// 助言の画面
import {
  adviceLead,
  adviceTips,
  buyerTips,
  checkCountText,
  checklist,
  consultTips,
  copyText,
  leverHeading,
  leverText,
  leverView,
  memoTips,
  talkTips,
} from '@ooya/core';
import { useMemo, useState } from 'preact/hooks';
import { actions, type State } from '../state';
import { track } from '../net/analytics';
import { AdSlot } from '../ads';
import { GoButton, ScreenHeading } from '../ui';
import { HOME_KEYS } from './forms';
import { useJudged } from './result';

export function Advice({ s }: { s: State }) {
  const { d, j } = useJudged(s);
  const trial = Object.keys(s.trial).length > 0;
  const v = useMemo(() => {
    const tips = adviceTips(d, j, buyerTips(d, j));
    return {
      tips,
      memo: memoTips(s.f.memo ?? ''),
      lv: leverView(d, j),
      talk: talkTips(d),
      cl: checklist(d, j.r.loan > 0),
      copy: copyText(d, j, tips),
    };
  }, [d, j, s.f.memo]);
  const [copied, setCopied] = useState('');
  const done = v.cl.filter((x) => s.checks[x]).length;
  const lv = v.lv;
  return (
    <section class="st" id="s-advice">
      <ScreenHeading>まちがえないための助言</ScreenHeading>
      <div class="card">
        <div id="adv">
          <div class="lev-top">
            <h2>{leverHeading(j.v)}</h2>
            {lv.kind === 'margins' ? (
              <div class="lev">
                {lv.items.map((x) => (
                  <div key={x[0]}>
                    {x[0]}
                    <b>{x[1]}</b>
                    <span class="sm">1年目、それだけが起きた場合</span>
                  </div>
                ))}
              </div>
            ) : lv.kind === 'levers' ? (
              <>
                <p>{leverText(lv)}</p>
                <div class="lev">
                  {lv.items.map((x) => (
                    <div key={x[0]}>
                      {x[0]}
                      <b>{x[1]}</b>
                      <span class="sm">{x[2]}</span>
                    </div>
                  ))}
                </div>
              </>
            ) : lv.kind === 'combo' ? (
              <p>
                一つを直すだけでは届きません。値段が<b>{lv.price}以下</b>になり、自分のお金を
                <b>{lv.equity}</b>
                出して、ようやく届きます。
                {lv.farAway ? '値引きで届く差ではないので、別の物件を探すほうが近道です。' : ''}
              </p>
            ) : (
              <p>{leverText(lv)}</p>
            )}
          </div>
          <div class="blk">
            <h2>まず、すること</h2>
            <p class="sub">{adviceLead(j.v, trial)}</p>
            <ol class="ad">
              {v.tips.slice(0, 6).map((x) => (
                <li key={x[0]}>
                  <h3>{x[0]}</h3>
                  <p>{x[1]}</p>
                </li>
              ))}
            </ol>
          </div>
          {v.memo.length ? (
            <div class="blk">
              <h2>書いてくれた事情について</h2>
              <ol class="ad">
                {v.memo.map((m) => (
                  <li key={m[0]}>
                    <h3>{m[0]}</h3>
                    <p>{m[1]}</p>
                  </li>
                ))}
              </ol>
            </div>
          ) : null}
          <div class="blk">
            <h2>こう言われたら、こう考える</h2>
            {v.talk.map((x, i) => (
              <details open={i < 2} key={x[0]}>
                <summary>「{x[0]}」</summary>
                <p>{x[1]}</p>
              </details>
            ))}
          </div>
          <div class="blk">
            <h2>ハンコを押す前のチェック</h2>
            <p id="cn" class="say" aria-live="polite">
              {checkCountText(v.cl.length, done)}
            </p>
            {v.cl.map((x) => (
              <label class="chk" key={x}>
                <input
                  type="checkbox"
                  data-c={x}
                  checked={!!s.checks[x]}
                  onChange={(e) => actions.setCheck(x, e.currentTarget.checked)}
                />
                {x}
              </label>
            ))}
          </div>
          <div class="blk">
            <h2>困ったときの相談先</h2>
            {consultTips(d).map(([h, b]) => (
              <p key={h}>
                <b>{h}</b>：{b}
              </p>
            ))}
          </div>
          <div class="blk">
            <h2>このあと、どうしますか</h2>
            <div class="nexts">
              <div>
                <h3>家族や専門家に見せる</h3>
                <p class="sm">判定と助言を、メールやLINEに貼れる文章にします。</p>
                <button
                  type="button"
                  class="btn"
                  id="cp"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(v.copy);
                      setCopied('コピーしました');
                      track('result_copy');
                    } catch {
                      setCopied('コピーできませんでした');
                    }
                  }}
                >
                  結果を文章でコピー
                </button>
                <span id="cpn" role="status">
                  {copied}
                </span>
              </div>
              <div>
                <h3>条件を変えてためす</h3>
                <p class="sm">値段・家賃・金利を動かして、判定の変わり方を見ます。</p>
                <GoButton to="result" back>
                  判断の画面へ
                </GoButton>
              </div>
              <div>
                <h3>別の物件を判定する</h3>
                <p class="sm">家計の数字はそのまま。いまの結果は、くらべる表に残します。</p>
                <button
                  type="button"
                  class="btn b"
                  id="next-home"
                  onClick={() => {
                    actions.saveCompare({
                      v: j.v,
                      s: j.score,
                      p: d.price,
                      e: j.r.cash,
                      c: j.r.cfM,
                      t: j.r.h.total,
                    });
                    actions.nextHome(HOME_KEYS);
                    location.hash = 'home';
                  }}
                >
                  物件を入れかえる
                </button>
              </div>
            </div>
          </div>
        </div>
        <AdSlot />
      </div>
    </section>
  );
}
