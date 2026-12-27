// 「判定の基準と計算の根拠」（DEC-032）。検索と AI の回答で、判定のしかたが正しく伝わるように、文章で公開する。
// 合格ライン・重く見る項目・目安の値・見本の計算は、判断エンジン（@ooya/core）の値から作るので、判定と食い違わない。
import {
  BG,
  BGW,
  CAP,
  CAPADD,
  NAME,
  SALE_FEE,
  SCORE_KEYS,
  VN,
  bgOf,
  judge,
  man,
  mon,
  norm,
  pct,
  plus,
  sampleForm,
} from '@ooya/core';
import { PAGE_DATES, PAGE_TITLES, jaDate } from '../routes';
import { ScreenHeading } from '../ui';
import { BackRow } from './pages';
import { ReadLinks } from './reads';

const NTA = 'https://www.nta.go.jp/taxes/shiraberu/taxanswer';
function Nta({ path, children }: { path: string; children: preact.ComponentChildren }) {
  return (
    <a href={`${NTA}/${path}`} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  );
}

const bars = Object.values(BGW).map((x) => x.bar);
const caps = Object.values(CAP);
const adds = Object.values(CAPADD);

const ITEMS: [string, string, string][] = [
  [NAME.safe, '安全率（DSCR）', '手取り家賃 ÷ 1年の返済'],
  [NAME.cash, 'キャッシュフロー', '家賃 − 空室 − 経費 − 返済（税金を引く前）'],
  [NAME.lev, '純利回り（NOI利回り）', '手取り家賃 ÷ 総額。ローンの金利とくらべる'],
  [NAME.price, '収益還元法による価値', '手取り家賃 ÷ その地域で投資家が求める利回り。買値とくらべる'],
  [
    NAME.exit,
    '内部収益率（IRR）と通算の損得',
    '途中の手残りと売却をまとめて、年何%で増えたか。ほしい利回りとくらべる',
  ],
  [
    NAME.stress,
    'きびしい条件での毎月の手残り',
    '家賃1割減と空室10ポイント増が同時に起きた場合。変動金利なら、金利1.5ポイント上昇も重ねる',
  ],
  [
    NAME.home,
    '頭金を出したあとの貯金',
    '残った貯金 ÷ ひと月の生活費。予定している大きな出費と、返し終わる年齢も見る',
  ],
];

/** 見本の計算（背景「毎月の手取りを増やしたい」の見本の数字のまま） */
function Example() {
  const d = norm(sampleForm('grow'));
  const j = judge(d);
  const r = j.r;
  const about = (x: number) => `約${man(x)}`;
  const rows: [string, string][] = [
    [
      `1年の手取り家賃: ${mon(r.rentM)} × 12か月 × ${Math.round((1 - r.vac) * 100)}% − ${man(d.opex)}`,
      about(r.noi),
    ],
    [`返済のゆとり: ${about(r.noi)} ÷ 1年の返済 ${about(r.ads)}`, `${r.dscr!.toFixed(2)}倍`],
    ['毎月の手残り', `約${mon(r.cfM)}`],
    [`純利回り: ${about(r.noi)} ÷ 総額 ${man(r.cost)}`, pct(r.fcr)],
    [`家賃から見た価値: ${about(r.noi)} ÷ 求められる利回り ${pct(d.cap)}`, about(r.fair)],
    ['きびしい条件での毎月の手残り', `月 ${mon(j.s.cfM)}`],
    [`${d.hold}年後に売った場合の通算（税金を引く前）`, plus(r.h.total)],
    ['内部収益率（IRR）', pct(r.irr)],
  ];
  return (
    <>
      <h2 class="blk-s">見本の数字で計算すると</h2>
      <p>
        表面利回り{pct(r.adYield)}の物件でも、空室・経費・諸費用を入れた純利回りは{pct(r.fcr)}になります。
      </p>
      <p>
        <b>見本の条件：</b>地方の大きな市にある築{d.builtAge}年の中古の木造一棟。値段{man(d.price)}、諸費用
        {man(d.fees)}、資料の家賃は月{mon(d.rent)}、相場の家賃は月{mon(d.market)}、空室{d.vac}%、経費は年
        {man(d.opex)}。自分で出すお金{man(r.cash)}、借入{man(r.loan)}、変動金利{pct(d.rate)}、{d.years}
        年返済です。
      </p>
      <div class="scroll">
        <table class="doc-t">
          <thead>
            <tr>
              <th>計算</th>
              <th>結果</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([a, b]) => (
              <tr key={a}>
                <td>{a}</td>
                <td>
                  <span class="nw">{b}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>
        背景に「{bgOf(d.bg).t}」を選ぶと、{j.score}点で「{VN[j.v]}
        」です。見本なので、実際の物件の良し悪しを示すものではありません。
      </p>
    </>
  );
}

export function Criteria({ back }: { back: () => void }) {
  return (
    <section class="st doc" id="s-criteria">
      <ScreenHeading level={1}>{PAGE_TITLES.criteria}</ScreenHeading>
      <div class="card">
        <p>
          「大家さんになる前に」は、入力した数字を7つの項目で採点し、決まった計算ルールで「適正」「条件つき」「見送り」のどれかを出します。同じ数字を入れれば、同じ結果になります。
        </p>

        <h2 class="blk-s">「適正」「条件つき」「見送り」の分け方</h2>
        <p>
          7つの項目をそれぞれ100点満点で採点し、選んだ背景ごとの重みで平均します。その点数と、下の条件で判定が決まります。
        </p>
        <div class="scroll">
          <table class="doc-t">
            <thead>
              <tr>
                <th>
                  <span class="nw">判定</span>
                </th>
                <th>条件</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>
                  <span class="nw">適正</span>
                </td>
                <td>
                  平均が70点以上で、45点を下回る項目がなく、返済のゆとり（DSCR）が背景ごとの合格ライン以上、内部収益率（IRR）がほしい利回り以上。このすべてを満たすとき（借入がなければ、返済のゆとりは問いません）
                </td>
              </tr>
              <tr>
                <td>
                  <span class="nw">条件つき</span>
                </td>
                <td>「適正」にも「見送り」にも当てはまらないとき</td>
              </tr>
              <tr>
                <td>
                  <span class="nw">見送り</span>
                </td>
                <td>
                  平均が48点未満のとき。または、売る予定の年までに入れたお金を取り戻せない、家賃だけでは返済しきれない、頭金が貯金を超える、買値が家賃から見た価値を3割を超えて上回る（持っている家を貸す場合を除く）、のどれかに当てはまるとき
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <p>
          返済のゆとりの合格ラインは、背景によって{Math.min(...bars)}倍から{Math.max(...bars)}
          倍まで変わります。重く見る項目も変わります。
        </p>
        <div class="scroll">
          <table class="doc-t">
            <thead>
              <tr>
                <th>背景</th>
                <th>返済のゆとりの合格ライン</th>
                <th>とくに重く見る項目</th>
              </tr>
            </thead>
            <tbody>
              {BG.map((b) => (
                <tr key={b.id}>
                  <td>{b.t}</td>
                  <td>{BGW[b.id].bar}倍</td>
                  <td>
                    {SCORE_KEYS.filter((k) => BGW[b.id].w[k] === 3)
                      .map((k) => NAME[k])
                      .join('、')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <h2 class="blk-s">7つの項目と計算式</h2>
        <p>
          「手取り家賃」は、1年の家賃から空室の分と経費を引いた額です（NOI）。家賃は、資料の家賃と相場の家賃の低いほうを使います。「総額」は、物件の値段に諸費用とリフォーム費を足した額です。
        </p>
        <div class="scroll">
          <table class="doc-t">
            <thead>
              <tr>
                <th>項目</th>
                <th>見るもの</th>
                <th>計算</th>
              </tr>
            </thead>
            <tbody>
              {ITEMS.map(([a, b, c]) => (
                <tr key={a}>
                  <td>{a}</td>
                  <td>{b}</td>
                  <td>{c}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          広告でよく見る表面利回りは「家賃 ÷
          値段」で、空室も経費も入っていません。このツールでは参考として示します。
        </p>

        <Example />

        <h2 class="blk-s">空欄のときの目安と、先の見通し</h2>
        <p>
          空欄は次の目安で計算し、結果の画面で「まだ仮の判定です」や「確かめること」としてお知らせします。
        </p>
        <ul>
          <li>
            <b>買うときの諸費用：</b>物件の値段の7%
          </li>
          <li>
            <b>相場の家賃：</b>資料の家賃より、新築は10%、そのほかは5%低く見ます
          </li>
          <li>
            <b>1年の経費：</b>資料の家賃の、一部屋なら25%、一棟や持ち家なら22%
          </li>
          <li>
            <b>求められる利回り：</b>地域ごとの{Math.min(...caps)}〜{Math.max(...caps)}%に、物件の種類で
            {Math.min(...adds)}〜{Math.max(...adds)}ポイント、築30年を超える建物は0.5ポイントを足します
          </li>
          <li>
            <b>売るときの値段：</b>売る年の次の1年の手取り家賃を、求められる利回りで割って出します
          </li>
        </ul>
        <p>
          先の見通しでは、経費は毎年1%ずつ増え、売るときの手数料は売値の{Math.round(SALE_FEE * 100)}
          %と見ています。建物が古くなる分として、求められる利回りは毎年0.03ポイントずつ上げます。家賃は、入力した「家賃が下がるペース」で下がります。
        </p>

        <h2 class="blk-s">税金の考え方と出典</h2>
        <p>
          判定に使う手残り・通算の損得・内部収益率は、税金を引く前の額です。税金を引いた後の額は参考として示しますが、どの名義でも概算で、2026年分・2027年分の制度をもとにした仮の値です。基礎控除を所得によらず58万円とするなど、実際の制度より簡単にしたところがあります。
        </p>
        <ul>
          <li>
            <b>家賃の所得：</b>
            総収入金額から必要経費を引いた額が不動産所得です。固定資産税、損害保険料、減価償却費、修繕費などが必要経費になります（
            <Nta path="shotoku/1370.htm">国税庁 No.1370</Nta>）。
          </li>
          <li>
            <b>赤字のとき：</b>
            不動産所得の赤字は、ほかの黒字の所得から差し引けます。ただし、土地を買うための借入金の利子に当たる部分は差し引けません（
            <Nta path="shotoku/1391.htm">国税庁 No.1391</Nta>
            ）。このツールの個人の計算でも、この部分は差し引きません。
          </li>
          <li>
            <b>建物の耐用年数：</b>
            住宅用の法定耐用年数は、木造22年、鉄筋コンクリート造47年です。鉄骨は骨組みの厚さで19年・27年・34年に分かれ（
            <Nta path="shotoku/pdf/2100_01.pdf">国税庁 耐用年数表</Nta>
            ）、このツールでは34年で計算します。
          </li>
          <li>
            <b>中古の建物：</b>
            使える年数の見積もりが難しいときは、簡便法で計算できます。法定耐用年数の一部を過ぎた建物は「法定耐用年数
            − 経過年数 + 経過年数の20%」、すべて過ぎた建物は「法定耐用年数の20%」です（
            <Nta path="hojin/5404.htm">国税庁 No.5404</Nta>）。このツールもこの式で計算します。
          </li>
          <li>
            <b>売ったとき：</b>
            売った年の1月1日時点で所有期間が5年を超えると長期、5年以下なら短期です。所得税の税率は長期15%、短期30%で、復興特別所得税と住民税が別にかかります（
            <Nta path="shotoku/1440.htm">国税庁 No.1440</Nta>
            ）。このツールでは、買って6年目以降に売ると長期として計算します。持ち家を売る税金は計算しません。
          </li>
        </ul>
        <p class="sm sub">
          国税庁の No.1370・1391・1440・5404 は、2026年4月1日現在の法令等にもとづく内容です。
        </p>

        <h2 class="blk-s">この計算でわからないこと</h2>
        <p>
          判定は、入力された数字と決まった計算ルールによる目安です。投資の成果を約束するものではなく、金融・税務・法律の専門的な助言に代わるものでもありません。契約の前に、宅地建物取引士・税理士・ファイナンシャルプランナーなどに確かめてください。
        </p>
        <p>
          判定ツールに入れた内容は端末の外に送らず、計算はすべて端末の中で行います。文章を作るAIサービスには接続していません。
        </p>
        <p>
          自分の数字で確かめるときは、<a href="/#why">背景を選ぶ画面</a>から始められます。
        </p>

        <h2 class="blk-s">この計算でわかること</h2>
        <ReadLinks />
        <p>
          計算の考え方は、ホームページ Wit-Hub の記事「
          <a href="https://withub.jp/articles/landlord-simulation-model/">
            表面利回りだけで判断してはいけない
          </a>
          」でも説明しています。
        </p>
        <p class="sm sub">
          このページの更新日：<time dateTime={PAGE_DATES.criteria}>{jaDate(PAGE_DATES.criteria)}</time>
          <br />
          税の制度：2026年分・2027年分をもとにした仮の値
        </p>
        <BackRow back={back} />
      </div>
    </section>
  );
}
