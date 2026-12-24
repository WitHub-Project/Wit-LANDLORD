// 使い方・よくある質問・このサイトについて・サイト利用について・設定（Issue #8）。
// 手順バーの7画面とは別の画面。「戻る」で直前の画面に戻り、判定ツールの入力はそのまま残る。
import { useState } from 'preact/hooks';
import { gaConfigured, gaStopped, setGaStopped } from '../net/ga';
import { actions, type State } from '../state';
import type { Theme } from '../theme';
import { ScreenHeading } from '../ui';
import { BackRow } from './pages';

const GUIDE_STEPS: [string, string, string][] = [
  ['why', '背景', 'いちばん近い部屋（買う理由）を選びます。自分の事情を自由に書くこともできます。'],
  ['you', 'あなた', '年齢・年収・貯金・毎月の暮らしのお金などを入れます。'],
  ['home', '物件', '販売資料を見ながら、値段・家賃・経費などを入れます。'],
  ['money', 'お金', '自分で出すお金・ローンの金利・返す期間・買う名義を入れて、「判断する」を押します。'],
  [
    'result',
    '判断',
    '「適正・条件つき・見送り」と7つの理由が出ます。つまみで条件を動かしてためし、くらべる表に残せます。',
  ],
  ['story', '未来', '順調・ふつう・きびしいの3つの想定で、売る年までの年表と損得を見られます。'],
  ['advice', '助言', '助言・契約前のチェック・相談先をまとめます。結果は文章でコピーできます。'],
];

export function Guide({ back }: { back: () => void }) {
  return (
    <section class="st doc" id="s-guide">
      <ScreenHeading>使い方</ScreenHeading>
      <div class="card">
        <p>
          画面上の「背景」から「助言」まで、7つの手順を順に進みます。手順バーを押せば、いつでも好きな画面に移れます。
        </p>
        <ol class="guide">
          {GUIDE_STEPS.map(([id, label, text]) => (
            <li key={id}>
              <b>
                <a href={`/#${id}`}>{label}</a>
              </b>
              ：{text}
            </li>
          ))}
        </ol>
        <h3 class="blk-s">わからない欄があるとき</h3>
        <p>
          空欄のままで進めます。目安の数字で計算し、結果の画面で「確かめること」としてお知らせします。目安の値と計算式は
          <a href="/criteria">判定の基準と計算の根拠</a>にあります。
        </p>
        <h3 class="blk-s">入力した内容の保存</h3>
        <p>
          入力した内容は、この端末のブラウザの中にだけ保存し、次に開いたときも残ります。外には送りません。くわしくは
          <a href="/privacy">プライバシーポリシー</a>をご覧ください。
        </p>
        <BackRow back={back} />
      </div>
    </section>
  );
}

const FAQ: [string, preact.ComponentChildren][] = [
  [
    '入力した内容は、どこかに送られますか。',
    <>
      送りません。計算はすべて、あなたの端末の中で行います。外部への送信は
      <a href="/external">外部送信について</a>にまとめています。
    </>,
  ],
  [
    '判定は、どうやって決まりますか。',
    <>
      7つの項目を採点し、決まった条件で「適正・条件つき・見送り」に分けます。条件・計算式・税金の出典は
      <a href="/criteria">判定の基準と計算の根拠</a>にまとめています。
    </>,
  ],
  [
    '判定のとおりにすれば、もうかりますか。',
    '判定は、入力された数字と決まった計算ルールによる目安です。投資の成果を約束するものではありません。契約の前に、宅地建物取引士・税理士・ファイナンシャルプランナーなどに確かめてください。',
  ],
  [
    'わからない欄は、どうすればいいですか。',
    '空欄のままで大丈夫です。目安の数字で計算し、結果の画面で「確かめること」としてお知らせします。',
  ],
  [
    'ローンの金利は、何を入れればいいですか。',
    '投資用ローンは住宅ローンよりも高めです。予定している金融機関の金利を入れてください。',
  ],
  ['税金の計算は正確ですか。', 'どの名義でも概算です。2026年分・2027年分の制度をもとにした仮の値です。'],
  [
    '入力した内容を消したいときは。',
    'ブラウザの設定で、このサイトの保存データ（サイトデータ）を消してください。',
  ],
  [
    '夜に見るとまぶしいです。',
    <>
      <a href="/settings">設定</a>で、画面の色を「夜」にできます。はじめは端末の設定に合わせています。
    </>,
  ],
  [
    '物件や専門家を紹介してもらえますか。',
    'このサイトでは、物件の紹介や専門家への取り次ぎは行っていません。会員登録もありません。',
  ],
];

export function Faq({ back }: { back: () => void }) {
  return (
    <section class="st doc" id="s-faq">
      <ScreenHeading>よくある質問</ScreenHeading>
      <div class="card">
        <dl class="faq">
          {FAQ.map(([q, a]) => (
            <div key={q}>
              <dt>{q}</dt>
              <dd>{a}</dd>
            </div>
          ))}
        </dl>
        <p>
          ほかに知りたいことがあれば、<a href="/contact">お問い合わせ</a>からお送りください。
        </p>
        <BackRow back={back} />
      </div>
    </section>
  );
}

export function About({ back }: { back: () => void }) {
  return (
    <section class="st doc" id="s-about">
      <ScreenHeading>このサイトについて</ScreenHeading>
      <div class="card">
        <p>
          「大家さんになる前に」は、不動産投資がはじめての人が、物件を買う前に「その投資が自分にとって適正か」を確かめるための判定ツールです。
          背景・家計・物件・お金の条件を入れると、「適正・条件つき・見送り」の判定と7つの理由、未来の年表、数字つきの助言を出します。
        </p>
        <h3 class="blk-s">大切にしていること</h3>
        <ul>
          <li>入力した内容は、端末の外に送りません。計算はすべて、あなたの端末の中で行います。</li>
          <li>判定・未来・助言は、決まった計算ルールで作ります。同じ入力なら、いつも同じ結果になります。</li>
          <li>物件の販売や紹介はしていません。判定や助言で、特定の物件や会社をすすめることもありません。</li>
        </ul>
        <h3 class="blk-s">運営</h3>
        <p>Wit LANDLORD</p>
        <h3 class="blk-s">ほかのツール</h3>
        <p>
          「大家さんになる前に」は、ホームページ「<a href="https://withub.jp/">Wit-Hub</a>
          」で紹介している無料ツールの1つです。同じホームページから、認知症ケアの声かけを支える「
          <a href="https://welfare.withub.jp/">寄り添いノート</a>」も使えます。
        </p>
        <BackRow back={back} />
      </div>
    </section>
  );
}

export function Terms({ back }: { back: () => void }) {
  return (
    <section class="st doc" id="s-terms">
      <ScreenHeading>サイト利用について</ScreenHeading>
      <div class="card">
        <p>このサイトを使う前に、次のことをご確認ください。</p>
        <h3 class="blk-s">判定の位置づけ</h3>
        <ul>
          <li>
            判定・未来・助言は、入力された数字と決まった計算ルールによる目安です。投資の成果を約束するものではありません。
          </li>
          <li>金融・税務・法律の専門的な助言に代わるものではありません。税金はどの名義でも概算です。</li>
          <li>
            投資を決めるのは、利用する方ご自身です。契約の前に、宅地建物取引士・税理士・ファイナンシャルプランナーなどに確かめてください。
          </li>
        </ul>
        <h3 class="blk-s">お願い</h3>
        <ul>
          <li>サーバーに大きな負担をかける使い方や、サイトの運営をさまたげる行為はしないでください。</li>
          <li>お問い合わせのフォームを、物件の販売などの営業に使わないでください。</li>
        </ul>
        <h3 class="blk-s">内容の変更</h3>
        <p>
          計算ルール・初期値・この案内は、制度の改正などにあわせて変わることがあります。サイトを一時的に止めることもあります。
        </p>
        <p>
          個人情報の扱いは<a href="/privacy">プライバシーポリシー</a>、外部への送信は
          <a href="/external">外部送信について</a>をご覧ください。
        </p>
        <BackRow back={back} />
      </div>
    </section>
  );
}

const THEME_CHOICES: [Theme, string][] = [
  ['auto', '自動'],
  ['light', '昼'],
  ['dark', '夜'],
];

/** アクセス解析を止める設定（DEC-031） */
function AnalyticsSetting() {
  const [on, setOn] = useState(() => !gaStopped());
  return (
    <>
      <h3 class="blk-s">アクセス解析</h3>
      <label class="chk">
        <input
          type="checkbox"
          id="ga-on"
          checked={on}
          onChange={(e) => {
            const next = e.currentTarget.checked;
            setGaStopped(!next);
            setOn(next);
          }}
        />
        <span>アクセス解析に協力する</span>
      </label>
      <p class="sm sub">
        どの画面が開かれたかを、Google アナリティクスで数えています。入れた数字・文章と判定の結果は送りません。くわしくは
        <a href="/external">外部送信について</a>をご覧ください。
      </p>
    </>
  );
}

export function Settings({ s, back }: { s: State; back: () => void }) {
  return (
    <section class="st doc" id="s-settings">
      <ScreenHeading>設定</ScreenHeading>
      <div class="card">
        <h3 class="blk-s" id="theme-h">
          画面の色
        </h3>
        <div class="seg" id="theme" role="group" aria-labelledby="theme-h">
          {THEME_CHOICES.map(([t, label]) => (
            <button
              type="button"
              key={t}
              data-theme-choice={t}
              aria-pressed={s.theme === t}
              onClick={() => actions.setTheme(t)}
            >
              {label}
            </button>
          ))}
        </div>
        <p class="sm sub">
          「自動」は端末の設定（ライト・ダーク）に合わせます。「昼」は明るい色、「夜」は暗い場所でも目が疲れにくい落ち着いた色です。この設定は、この端末のブラウザの中にだけ保存します。
        </p>
        {gaConfigured() ? <AnalyticsSetting /> : null}
        <BackRow back={back} />
      </div>
    </section>
  );
}
