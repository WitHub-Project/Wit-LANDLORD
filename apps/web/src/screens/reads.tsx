// 「計算でわかること」（DEC-033）。検索する人の疑問に、判定ツールの計算で答える3つのページ。
// 表と文中の金額・利回りは、判断エンジン（@ooya/core）でその場で計算するので、判定ツールの結果と食い違わない。
import {
  SALE_FEE,
  calc,
  man,
  margins,
  mon,
  norm,
  pay,
  pct,
  plus,
  sampleForm,
  type Form,
  type PropType,
} from '@ooya/core';
import type { ComponentChildren } from 'preact';
import { PAGE_DATES, PAGE_TITLES, READS, READ_LEADS, jaDate, pageHref, type ReadPage } from '../routes';
import { ScreenHeading } from '../ui';
import { BackRow } from './pages';

const calcOf = (f: Form) => {
  const d = norm(f);
  return { d, r: calc(d) };
};

/** 「計算でわかること」へのリンクの並び（トップと、各ページの下に出す） */
export function ReadLinks({ except }: { except?: ReadPage }) {
  return (
    <ul>
      {READS.filter((p) => p !== except).map((p) => (
        <li key={p}>
          <a href={pageHref(p)}>{PAGE_TITLES[p]}</a>
          <br />
          <span class="sm sub">{READ_LEADS[p]}</span>
        </li>
      ))}
    </ul>
  );
}

/** 3つのページに共通の骨組み: 題目・本文・自分の数字で確かめるボタン・ほかのページ・更新日 */
function Read({ page, back, children }: { page: ReadPage; back: () => void; children: ComponentChildren }) {
  return (
    <section class="st doc" id={`s-${page}`}>
      <ScreenHeading level={1}>{PAGE_TITLES[page]}</ScreenHeading>
      <div class="card">
        {children}

        <h2 class="blk-s">自分の数字で確かめる</h2>
        <p>
          販売資料の数字を入れると、毎月の手残り、売るときまでの損得、「適正・条件つき・見送り」の判定が出ます。無料で、会員登録は要りません。入力した内容は端末の外に送りません。
        </p>
        <p class="row">
          <a class="btn go-tool" href="/#why">
            判定をはじめる
          </a>
        </p>

        <h2 class="blk-s">あわせて読む</h2>
        <ReadLinks except={page} />
        <p>
          計算式と判定の条件は<a href={pageHref('criteria')}>判定の基準と計算の根拠</a>にまとめています。
        </p>
        <p class="sm sub">
          数字はすべて、見本や目安の値を「大家さんになる前に」の計算ルールに入れた目安で、税金を引く前の額です。特定の物件や投資をすすめるものではなく、将来の成果を約束するものでもありません。契約の前に、宅地建物取引士・税理士・ファイナンシャルプランナーなどに確かめてください。
        </p>
        <p class="sm sub">
          このページの更新日：<time dateTime={PAGE_DATES[page]}>{jaDate(PAGE_DATES[page])}</time>
        </p>
        <BackRow back={back} />
      </div>
    </section>
  );
}

/** 値を少しずつ動かして、毎月の手残りが赤字でなくなる最初の値を探す */
function firstOk(from: number, to: number, step: number, form: (x: number) => Form): number | null {
  for (let x = from; step > 0 ? x <= to : x >= to; x += step) if (calcOf(form(x)).r.cf >= 0) return x;
  return null;
}

/** 毎月いくら赤字になるか（背景「営業をうけて迷っている」の見本の数字のまま） */
export function MonthlyDeficit({ back }: { back: () => void }) {
  const f = sampleForm('sales');
  const { d, r } = calcOf(f);
  const repay = r.ads / 12;
  const flow: [string, number][] = [
    [`資料の家賃 ${mon(d.rent)} − 返済 ${mon(repay)}`, d.rent - repay],
    [`家賃を相場の${mon(r.rentM)}に直す`, r.rentM - repay],
    [`空室を${d.vac}%見る`, r.rentM * (1 - r.vac) - repay],
    [`管理費・固定資産税などの経費（年${man(d.opex)}）を引く`, r.cfM],
  ];
  const down = Math.round(d.price * 0.2);
  const cheap = Math.round(d.price * 0.8);
  const cases: [string, Form][] = [
    [`金利が${pct(d.rate)}ではなく${pct(d.rate - 0.5)}`, { ...f, rate: d.rate - 0.5 }],
    ['空室がまったく出ない', { ...f, vac: 0 }],
    [`自分で出すお金を${man(down)}に増やす（値段の2割）`, { ...f, equity: down }],
    [`値段を2割下げて${man(cheap)}で買う`, { ...f, price: cheap }],
  ];
  const okPrice = firstOk(d.price, 500, -10, (price) => ({ ...f, price }));
  const okEquity = firstOk(0, r.cost, 10, (equity) => ({ ...f, equity }));
  const sales: [string, number | null][] = [
    ['家賃から見積もった売値', null],
    ['買った値段の1割引き', d.price * 0.9],
    ['買った値段と同じ', d.price],
  ];
  const even = (r.h.bal - r.h.cum + r.E) / (1 - SALE_FEE);
  return (
    <Read page="monthly-deficit" back={back}>
      <p>
        <b>
          見本の新築ワンルームでは、毎月およそ{mon(-r.cfM)}
          の赤字になりました。資料の家賃と返済だけをくらべると
          {mon(repay - d.rent)}の負担に見えますが、相場の家賃・空室・経費を入れると約
          {Math.round(-r.cfM / (repay - d.rent))}
          倍になります。
        </b>
      </p>
      <p>
        すべての新築ワンルームが赤字になるという意味ではありません。下の順番で、検討中の物件の数字に置きかえて確かめてください。
      </p>

      <h2 class="blk-s">見本の条件</h2>
      <p>
        都心の新築マンションの一部屋。値段{man(d.price)}、諸費用{man(d.fees)}、資料の家賃は月{mon(d.rent)}
        、相場の家賃は月
        {mon(d.market)}（新築の家賃は1割低く見ます）。自分で出すお金{man(r.cash)}、借入{man(r.loan)}、変動金利
        {pct(d.rate)}、{d.years}年返済です。
      </p>

      <h2 class="blk-s">「月々わずかな負担」が、いくらまで増えるか</h2>
      <div class="scroll">
        <table>
          <thead>
            <tr>
              <th>順に入れていく数字</th>
              <th>
                <span class="nw">毎月の手残り</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {flow.map(([a, x]) => (
              <tr key={a}>
                <td>{a}</td>
                <td>{mon(x)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>
        毎月約{mon(-r.cfM)}は、1年で約{man(-r.cf)}です。経費が毎年1%増え、家賃が年{d.rentDrop}
        %ずつ下がると見ると、{d.hold}
        年間の持ち出しは合わせて約{man(-r.h.cum)}になります。
      </p>

      <h2 class="blk-s">条件を1つ変えても、赤字は残る</h2>
      <div class="scroll">
        <table>
          <thead>
            <tr>
              <th>変えた条件（ほかは見本のまま）</th>
              <th>
                <span class="nw">毎月の手残り</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {cases.map(([a, x]) => (
              <tr key={a}>
                <td>{a}</td>
                <td>{mon(calcOf(x).r.cfM)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>
        この見本で毎月の赤字がなくなるのは、
        {okPrice !== null ? <>値段が約{man(okPrice)}まで下がるか、</> : null}
        {okEquity !== null ? <>自分で出すお金を約{man(okEquity)}まで増やしたとき</> : null}
        です。小さな値引きや、金利の少しの差では届きません。
      </p>

      <h2 class="blk-s">「売れば取り戻せる」を計算すると</h2>
      <p>
        {d.hold}年後に残るローンは約{man(r.h.bal)}です。売値を3通りに変えて、それまでの持ち出しと、売値の
        {Math.round(SALE_FEE * 100)}%の手数料まで入れると、通算は次のようになります。
      </p>
      <div class="scroll">
        <table>
          <thead>
            <tr>
              <th>{d.hold}年後の売値</th>
              <th>売値</th>
              <th>通算の損得</th>
            </tr>
          </thead>
          <tbody>
            {sales.map(([a, price]) => {
              const h = calcOf({ ...f, exitPrice: price ?? '' }).r.h;
              return (
                <tr key={a}>
                  <td>{a}</td>
                  <td>{man(h.gross)}</td>
                  <td>{plus(h.total)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p>
        買った値段と同じ額で売れても、入れたお金は戻りません。損も得もない売値は約{man(even)}
        で、買った値段より約
        {man(even - d.price)}
        高く売る必要があります。家賃から見積もった売値は1つの見方で、実際の売値は立地や市況で変わります。
      </p>

      <h2 class="blk-s">「節税になるから赤字でもよい」と言われたら</h2>
      <p>
        不動産所得の赤字は、給与などの黒字から差し引けます。ただし、土地を買うための借入金の利子に当たる部分は差し引けません（
        <a
          href="https://www.nta.go.jp/taxes/shiraberu/taxanswer/shotoku/1391.htm"
          target="_blank"
          rel="noopener noreferrer"
        >
          国税庁 No.1391
        </a>
        ）。戻る税金は、赤字のうちの一部です。戻る額だけでなく、税金まで入れた通算がプラスになるかを聞いてください。
      </p>

      <h2 class="blk-s">契約の前に、営業の人に聞く5つ</h2>
      <ol class="guide">
        <li>近くの、築10年くらいの似た部屋は、いまいくらで貸し出されていますか。</li>
        <li>
          管理費・修繕積立金・管理委託費・固定資産税は、それぞれ年いくらですか。値上げの予定はありますか。
        </li>
        <li>10年後に残るローンはいくらですか。そのとき、いくらで売れる見込みですか。根拠は何ですか。</li>
        <li>金利が1.5ポイント上がると、毎月の返済はいくらになりますか。</li>
        <li>家賃保証がある場合、保証の家賃はいつ、どんな条件で見直されますか。</li>
      </ol>
      <p>
        断った人に勧誘を続けることや、必ずもうかると言い切って勧めることは、宅地建物取引業法で禁じられています（
        <a
          href="https://www.mlit.go.jp/totikensangyo/const/sosei_const_tk3_000028.html"
          target="_blank"
          rel="noopener noreferrer"
        >
          国土交通省の案内
        </a>
        ）。困ったときは、消費者ホットライン「188」に相談できます。
      </p>
      <p>
        買うかどうかを家計の側から考えるときは、ホームページ Wit-Hub の記事「
        <a href="https://withub.jp/articles/real-estate-investment-suitability/">
          不動産投資に向いている人、見送ったほうがいい人
        </a>
        」もあります。
      </p>
    </Read>
  );
}

const YIELD_RATES = [2, 2.5, 3, 3.5, 4, 4.5];
const YIELD_YEARS = [20, 25, 30, 35];

/** 空欄の目安だけで計算したとき、家賃の手取りと返済がちょうど同じになる表面利回り（%） */
function needYield(type: PropType, rate: number, years: number, ownShare: number): number {
  // 利回りと「手取り家賃 ÷ 返済」は比例するので、1つの家賃で計算して割りもどす。値段を大きくして丸めの差を小さくする
  const price = 100_000;
  const f: Form = { type, price, rent: 500, rate, years, equity: price * 1.07 * ownShare };
  const { r } = calcOf(f);
  return r.adYield / r.dscr!;
}

function YieldTable({ share }: { share: number }) {
  return (
    <div class="scroll">
      <table>
        <thead>
          <tr>
            <th>金利</th>
            {YIELD_YEARS.map((y) => (
              <th key={y}>{y}年返済</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {YIELD_RATES.map((rate) => (
            <tr key={rate}>
              <td>{pct(rate)}</td>
              {YIELD_YEARS.map((y) => (
                <td key={y}>{pct(needYield('usedUnit', rate, y, share))}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const TYPES: [PropType, string, string][] = [
  ['newUnit', '新築マンションの一部屋', '1割低い'],
  ['usedUnit', '中古マンションの一部屋', '5%低い'],
  ['newApt', '新築アパート一棟', '1割低い'],
  ['usedApt', '中古アパート一棟', '5%低い'],
];

/** 利回りは何%あれば返しきれるか */
export function Yield({ back }: { back: () => void }) {
  const base = needYield('usedUnit', 3, 30, 0.1);
  const up = needYield('usedUnit', 4, 30, 0.1);
  const third = needYield('usedUnit', 3, 30, 0.3);
  const s = calcOf(sampleForm('sales')).r;
  const K = pay(100, 3, 30);
  return (
    <Read page="yield" back={back}>
      <p>
        <b>
          中古マンションの一部屋を、総額の1割だけ自分で出し、金利3%・30年返済で買うなら、家賃だけで返しきるには表面利回りで約
          {pct(base)}が要る計算です。総額の3割を出せば約{pct(third)}まで下がり、金利が4%なら約{pct(up)}
          に上がります。
        </b>
      </p>
      <p>
        「利回りは何%あればよいか」に、1つの答えはありません。必要な利回りは、金利・返済年数・自分で出すお金で変わるからです。下の表で、検討中の物件の表面利回りとくらべてください。
      </p>

      <h2 class="blk-s">総額の1割を自分で出す場合</h2>
      <p>
        家賃の手取りと1年の返済が、ちょうど同じになる表面利回りです。これを下回ると、毎月お金を足すことになります。
      </p>
      <YieldTable share={0.1} />

      <h2 class="blk-s">総額の3割を自分で出す場合</h2>
      <YieldTable share={0.3} />
      <p>
        表の数字は、余裕がまったくない最低ラインです。空室や修理に備えて1.25倍のゆとりを見るなら、表の数字も1.25倍してください。たとえば
        {pct(base)}なら、約{pct(base * 1.25)}
        です。このツールが「適正」とするゆとりの目安は、買う理由によって1.2〜1.35倍です。
      </p>

      <h2 class="blk-s">金利より利回りが高ければよい、とはいえない理由</h2>
      <p>
        返済には、利息だけでなく元金もふくまれます。金利3%・30年返済なら、1年に返す額は借りた額の約{pct(K)}
        です。さらに、表面利回りの家賃からは空室と経費が出ていき、総額には諸費用も入ります。そのため、金利3%でも、表面利回りはその倍以上が必要になることがあります。
      </p>

      <h2 class="blk-s">物件の種類で変わる最低ライン</h2>
      <p>総額の1割を自分で出し、金利3%・30年返済の場合です。</p>
      <div class="scroll">
        <table>
          <thead>
            <tr>
              <th>物件の種類</th>
              <th>資料とくらべた相場の家賃</th>
              <th>必要な表面利回り</th>
            </tr>
          </thead>
          <tbody>
            {TYPES.map(([t, a, m]) => (
              <tr key={t}>
                <td>{a}</td>
                <td>{m}</td>
                <td>{pct(needYield(t, 3, 30, 0.1))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>
        <a href={pageHref('monthly-deficit')}>新築ワンルームの見本</a>は、表面利回り{pct(s.adYield)}
        でした。同じ借り方で返しきるには約{pct(s.adYield / s.dscr!)}
        が必要で、差のぶんが毎月の赤字になっています。
      </p>

      <h2 class="blk-s">この表の前提</h2>
      <ul>
        <li>
          <b>表面利回り：</b>資料の家賃1年分 ÷ 物件の値段
        </li>
        <li>
          <b>買うときの諸費用：</b>値段の7%。「総額」は値段に諸費用を足した額です
        </li>
        <li>
          <b>相場の家賃：</b>資料の家賃より、新築は1割、中古は5%低く見ます
        </li>
        <li>
          <b>空室：</b>相場の家賃の6%
        </li>
        <li>
          <b>1年の経費：</b>
          資料の家賃の、一部屋なら25%、一棟なら22%。管理費・修繕積立金・固定資産税などをふくみます
        </li>
        <li>
          <b>返済：</b>毎月同じ額を返す形（元利均等）。金利は変わらないものとして計算しています
        </li>
      </ul>
      <p>
        経費や空室がこの目安とちがう物件では、必要な利回りも変わります。また、毎月返しきれることと、売るときまで入れて損をしないことは別です。表面利回りと実質利回りのちがいは、ホームページ
        Wit-Hub の記事「
        <a href="https://withub.jp/articles/landlord-simulation-model/">表面利回りだけで判断してはいけない</a>
        」でも説明しています。
      </p>
    </Read>
  );
}

const PAY_RATES = [2, 2.5, 3, 3.5, 4, 4.5, 5];
const UPS = [0, 0.5, 1, 1.5, 2];

/** 金利が上がると、返済と手残りはどう変わるか */
export function RateRise({ back }: { back: () => void }) {
  const month = (rate: number, years: number) => pay(1000, rate, years) / 12;
  const deals = (
    [
      ['small', '中古マンションの一部屋'],
      ['grow', '中古の木造一棟'],
      ['heir', '新築の木造一棟'],
    ] as const
  ).map(([id, name]) => {
    const f = sampleForm(id);
    const { d, r } = calcOf(f);
    // margins は赤字になった最初の値（0.05ポイント刻み）なので、1つ手前の値を見せる
    const red = margins(d).rate;
    return { id, name, f, d, r, limit: red === null ? null : Math.max(0, red - 0.05) };
  });
  const [small, grow, heir] = deals as [(typeof deals)[0], (typeof deals)[0], (typeof deals)[0]];
  return (
    <Read page="rate-rise" back={back}>
      <p>
        <b>
          1,000万円を30年返済で借りる場合、金利が3%から4%になると、毎月の返済は約{mon(month(3, 30))}から約
          {mon(month(4, 30))}
          に増えます。それで赤字になるかは、金利の高さより、いまの返済のゆとりで決まります。
        </b>
      </p>
      <p>
        日本銀行は2026年12月の会合で、政策金利の誘導目標を1.25%程度から1.5%程度に引き上げました（
        <a
          href="https://www.boj.or.jp/mopo/mpmdeci/mpr_2026/k261218b.pdf"
          target="_blank"
          rel="noopener noreferrer"
        >
          日本銀行の公表資料
        </a>
        ）。変動金利で借りるなら、いまの金利のままの計算だけで決めないでください。
      </p>

      <h2 class="blk-s">1,000万円あたりの毎月の返済</h2>
      <div class="scroll">
        <table>
          <thead>
            <tr>
              <th>金利</th>
              {YIELD_YEARS.map((y) => (
                <th key={y}>{y}年返済</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {PAY_RATES.map((rate) => (
              <tr key={rate}>
                <td>{pct(rate)}</td>
                {YIELD_YEARS.map((y) => (
                  <td key={y}>{month(rate, y).toFixed(2)}万円</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>
        借りる額が3,000万円なら3倍、5,000万円なら5倍してください。返済年数が長いほど毎月の額は軽くなりますが、金利が上がったときの増え方は大きくなります。
      </p>

      <h2 class="blk-s">3つの見本で、金利だけを上げてみる</h2>
      <p>
        数字は、判定ツールに入っている見本の物件です。家賃・空室・経費は変えず、金利だけを上げたときの毎月の手残りをくらべます。上げ幅の単位はポイントです（金利3%なら、＋1で4%）。
      </p>
      <div class="scroll">
        <table>
          <thead>
            <tr>
              <th>
                <span class="nw">上げ幅</span>
              </th>
              {deals.map((x) => (
                <th key={x.id}>{x.name}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {UPS.map((u) => (
              <tr key={u}>
                <td>
                  <span class="nw">{u ? `＋${u}` : 'いま'}</span>
                </td>
                {deals.map((x) => (
                  <td key={x.id}>{mon(calc(x.d, { rate: u }).cfM)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>赤字になるまでの上げ幅は、返済のゆとりが大きい見本ほど広くなりました。</p>
      <div class="scroll">
        <table>
          <thead>
            <tr>
              <th>見本</th>
              <th>いまの返済のゆとり</th>
              <th>赤字になる上げ幅</th>
            </tr>
          </thead>
          <tbody>
            {deals.map((x) => (
              <tr key={x.id}>
                <td>{x.name}</td>
                <td>{x.r.dscr!.toFixed(2)}倍</td>
                <td>{x.limit === null ? '—' : `約${x.limit.toFixed(1)}ポイント`}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>
        「{grow.name}」は1.5ポイント上がっても黒字のままですが、「{heir.name}」は約{heir.limit!.toFixed(1)}
        ポイントで赤字に変わります。もとの金利はどちらも{pct(grow.d.rate)}
        で、ちがうのは返済のゆとりです。返済のゆとりは「1年の手取り家賃 ÷ 1年の返済」で、DSCR とも呼びます。
      </p>
      <p class="sm sub">
        見本の条件：
        {deals
          .map(
            (x) =>
              `${x.name}は値段${man(x.d.price)}・借入${man(x.r.loan)}・金利${pct(x.d.rate)}・${x.d.years}年返済`,
          )
          .join('、')}
        。
      </p>

      <h2 class="blk-s">金利だけが悪くなるとは限らない</h2>
      <p>
        家賃が1割下がり、空室が10ポイント増え、金利も1.5ポイント上がることが同時に起きると、毎月の手残りは「
        {small.name}」で
        {mon(calc(small.d, { rent: 0.9, vac: 10, rate: 1.5 }).cfM)}、「{grow.name}」で
        {mon(calc(grow.d, { rent: 0.9, vac: 10, rate: 1.5 }).cfM)}、「{heir.name}」で
        {mon(calc(heir.d, { rent: 0.9, vac: 10, rate: 1.5 }).cfM)}
        になります。判定ツールは、この「きびしい条件」でも採点しています。
      </p>

      <h2 class="blk-s">借りる前に確かめること</h2>
      <ul>
        <li>金利を1.5ポイント上げても、家賃と、毎月足せる額の範囲で返せるか。</li>
        <li>
          金利はいつ見直されるか。見直しのあと、毎月の返済額はいつから変わるか。契約書と金融機関で確かめます。
        </li>
        <li>
          固定金利で借りた場合の返済額はいくらか。変動金利との差は、金利の上昇に備える費用とも考えられます。
        </li>
        <li>途中で多めに返せるか。そのときの手数料はいくらか。</li>
      </ul>
      <p>
        ここでの計算は、はじめからその金利で借りた場合の額です。返済の途中で上がったときは、残りのローンが減っているぶん、増える額はこれより小さくなります。
      </p>
    </Read>
  );
}
