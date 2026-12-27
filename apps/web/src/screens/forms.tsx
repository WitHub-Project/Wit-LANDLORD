// あなた・物件・お金の入力欄（試作版の FORMS と同じ並びと説明文。お金の画面に名義の欄を追加）
import { cm, norm, type Form, type NumKey } from '@ooya/core';
import { actions, type State } from '../state';

type Opt = [value: string, label: string];
type FieldDef =
  | { kind: 'num'; k: NumKey; l: string; u: string; h?: string }
  | { kind: 'sel'; k: keyof Form; l: string; h?: string; o: Opt[]; wide?: boolean }
  | { kind: 'chk'; k: 'sublease' | 'bizScale' | 'corpNew'; c: string };

const nf = (k: NumKey, l: string, u: string, h?: string): FieldDef => ({ kind: 'num', k, l, u, h });
const sel = (k: keyof Form, l: string, h: string, o: Opt[], wide?: boolean): FieldDef => ({
  kind: 'sel',
  k,
  l,
  h,
  o,
  wide,
});

const PH_KEYS = new Set<NumKey>([
  'fees',
  'market',
  'opex',
  'landPct',
  'cap',
  'rentDrop',
  'vac',
  'corpSetup',
  'corpCost',
]);

export function youFields(f: Form): FieldDef[] {
  const income =
    f.buyer === 'sole'
      ? nf(
          'income',
          '給与収入（なければ0）',
          '万円',
          '税金が引かれる前の額。事業のもうけは「お金」の画面で入れます。',
        )
      : f.buyer === 'corp'
        ? nf('income', 'あなた個人の年収（家計の判断に使う）', '万円')
        : nf('income', '年収（税金が引かれる前）', '万円');
  return [
    nf('age', '年齢', '歳'),
    income,
    nf('savings', 'いまの貯金', '万円', 'すぐに使えるお金だけ。投資信託などは入れません。'),
    nf('living', 'ひと月の生活費', '万円', '住宅ローンや家賃もふくめます。'),
    nf(
      'goalCF',
      '毎月ほしい手残り',
      '万円',
      '経費とローンを払ったあとに残ってほしい額。こだわらなければ 0。',
    ),
    nf(
      'maxLoss',
      '毎月、持ち出しても平気な額',
      '万円',
      '空室などで赤字になった月に、給料から出せる上限です。',
    ),
    nf(
      'goalRate',
      '最低でもほしい利回り',
      '%',
      '貯金や他の投資とくらべて「これより下ならやらない」という線。迷ったら 3%。',
    ),
    nf('hold', '何年くらい持つつもりですか', '年', '売って区切りをつける時期の目安です。'),
    nf('retire', '仕事をやめる予定の年齢', '歳'),
    sel('eventName', 'これからの大きな出費', ' ', [
      ['子どもの進学', '子どもの進学'],
      ['マイホーム', 'マイホーム'],
      ['家の修理', '家の修理'],
      ['親の介護', '親の介護'],
      ['独立・開業', '独立・開業'],
      ['車の買いかえ', '車の買いかえ'],
      ['その他', 'その他'],
    ]),
    nf('eventIn', 'それは何年後', '年後', '予定がなければ空欄。'),
    nf('eventCost', 'いくら必要ですか', '万円'),
  ];
}

export function homeFields(f: Form): FieldDef[] {
  const owned = f.type === 'owned';
  return [
    sel(
      'type',
      'どんな物件ですか',
      '',
      [
        ['newUnit', '新築マンションの一部屋'],
        ['usedUnit', '中古マンションの一部屋'],
        ['newApt', '新築アパート・マンション一棟'],
        ['usedApt', '中古アパート・マンション一棟'],
        ['owned', '持っている家・空き家を貸す'],
      ],
      true,
    ),
    sel('area', '場所', '', [
      ['core', '東京の中心部'],
      ['metro', '大都市とその周り'],
      ['city', '地方の大きな市'],
      ['local', 'それ以外の地域'],
    ]),
    sel('struct', '建物のつくり', '', [
      ['wood', '木造'],
      ['steel', '鉄骨'],
      ['rc', '鉄筋コンクリート'],
    ]),
    ...(f.type === 'newUnit' || f.type === 'newApt' ? [] : [nf('builtAge', '築年数', '年')]),
    nf(
      'price',
      owned ? 'もし売ったら、手元に残る額' : '物件の値段',
      '万円',
      owned ? '自分の家でも、この金額を投資しているのと同じと考えます。' : '消費税もふくむ合計。',
    ),
    ...(owned ? [] : [nf('fees', '買うときの諸費用', '万円', '手数料・登記・税金など。空欄なら値段の7%。')]),
    nf('extra', owned ? '貸すための工事費' : 'はじめのリフォーム費', '万円', 'なければ空欄。'),
    nf('rent', owned ? 'ひと月の予想家賃' : '資料に書かれた家賃（ひと月）', '万円', '一棟なら全部屋の合計。'),
    nf(
      'market',
      '自分で調べた相場の家賃（ひと月）',
      '万円',
      '近くの、広さと古さが似た部屋の募集家賃。空欄なら資料より5〜10%低く見ます。',
    ),
    nf('vac', '空室の割合', '%', '1年のうち空いている割合。6%なら、1部屋で約3週間。'),
    nf(
      'opex',
      '1年の経費',
      '万円',
      '管理費・修繕積立金・固定資産税・管理会社への手数料・保険など。空欄なら家賃の22〜25%。',
    ),
    { kind: 'chk', k: 'sublease', c: '家賃保証（サブリース）がついている' },
  ];
}

export const homeExtraFields = (): FieldDef[] => [
  nf('rentDrop', '家賃が下がるペース', '%／年', '古くなるにつれて下がる分。'),
  nf('landPct', '値段のうち土地の割合', '%', '税金の計算に使います。'),
  nf('cap', 'この地域で投資家が求める利回り', '%', '家賃から物件の価値を逆算するときに使います。'),
  nf('exitPrice', '持ち終える年に売れそうな値段', '万円', '空欄なら、そのときの家賃から計算します。'),
];

export const moneyFields = (): FieldDef[] => [
  nf('equity', '自分で出すお金（頭金＋諸費用）', '万円', '残りをローンで借りる計算です。'),
  nf(
    'rate',
    'ローンの金利',
    '%',
    '投資用ローンは住宅ローンよりも高めです。予定している金融機関の金利を入れてください。',
  ),
  nf('years', '返す期間', '年'),
  sel('rateType', '金利のタイプ', '', [
    ['var', '変動（途中で変わる）'],
    ['fixed', '固定（ずっと同じ）'],
  ]),
  nf('otherDebt', 'ほかのローンの返済（1年分）', '万円', '住宅ローンや車のローンなど。'),
];

/** 買う名義と税（設計書4章「買う名義と税」） */
export function buyerFields(f: Form): FieldDef[] {
  const out: FieldDef[] = [
    sel(
      'buyer',
      '誰の名前で買いますか',
      '税金の計算が変わります。',
      [
        ['salary', '会社員などの個人（給与所得）'],
        ['sole', '個人事業主'],
        ['corp', '法人'],
      ],
      true,
    ),
  ];
  if (f.buyer === 'sole')
    out.push(
      nf('bizIncome', '今の事業の年間のもうけ（青色申告の控除前）', '万円', 'なければ 0。'),
      sel('blue', '青色申告の特別控除', '', [
        ['0', 'していない'],
        ['10', '10万円'],
        ['65', '65万円'],
        ['75', '75万円（2027年分から）'],
      ]),
      { kind: 'chk', k: 'bizScale', c: '貸している部屋が「5棟10室」以上になる' },
    );
  if (f.buyer === 'corp') {
    out.push(
      nf(
        'corpIncome',
        '法人のほかのもうけ（この物件を除く、年）',
        '万円',
        '赤字ならマイナスで入れます（例: -50）。',
      ),
      { kind: 'chk', k: 'corpNew', c: 'この物件のために法人を新しくつくる' },
    );
    if (f.corpNew)
      out.push(
        nf('corpSetup', '法人をつくる費用', '万円', '登記などの費用。空欄なら目安の25万円。'),
        nf('corpCost', '法人を維持する費用（税理士費用など、年）', '万円', '空欄なら目安の30万円。'),
      );
  }
  return out;
}

/** 入力欄のまとまり（題と、欄の名前） */
export type Group = [title: string, keys: readonly (keyof Form)[]];
export const YOU_GROUPS: Group[] = [
  ['いまの家計', ['age', 'income', 'savings', 'living']],
  ['この投資への希望', ['goalCF', 'maxLoss', 'goalRate', 'hold', 'retire']],
  ['これからの大きな出費', ['eventName', 'eventIn', 'eventCost']],
];
export const HOME_GROUPS: Group[] = [
  ['どんな物件か', ['type', 'area', 'struct', 'builtAge']],
  ['買うときのお金', ['price', 'fees', 'extra']],
  ['家賃と経費', ['rent', 'market', 'vac', 'opex', 'sublease']],
];
/** 物件ごとに変わる欄（別の物件を判定するときに、見本に戻す） */
export const HOME_KEYS: readonly (keyof Form)[] = [
  ...HOME_GROUPS.flatMap(([, keys]) => keys),
  'rentDrop',
  'landPct',
  'cap',
  'exitPrice',
];

/** 見本の数字のままの欄か（空欄と、チェック・出費の種類は数えない） */
const isSample = (s: State, x: FieldDef) =>
  x.kind !== 'chk' && x.k !== 'eventName' && !s.touched[x.k] && String(s.f[x.k] ?? '') !== '';

/** 見本の数字のままの欄の数（画面ごと） */
export function sampleCounts(s: State) {
  const n = (l: FieldDef[]) => l.filter((x) => isSample(s, x)).length;
  const you = n(youFields(s.f));
  const home = n(homeFields(s.f));
  const money = n([...moneyFields(), ...buyerFields(s.f)]);
  return { you, home, money, all: you + home + money };
}

export function GroupedFields({ list, groups, s }: { list: FieldDef[]; groups: Group[]; s: State }) {
  return (
    <>
      {groups.map(([title, keys]) => (
        <section class="grp" key={title}>
          <h3>{title}</h3>
          <Fields list={list.filter((x) => keys.includes(x.k))} s={s} />
        </section>
      ))}
    </>
  );
}

function placeholder(f: Form, k: NumKey): string {
  if (k === 'exitPrice') return '空欄で自動計算';
  if (!PH_KEYS.has(k)) return '';
  const g = norm(f).guess[k];
  return g !== undefined ? `目安 ${cm(g)}` : '';
}

export function Fields({ list, s }: { list: FieldDef[]; s: State }) {
  const f = s.f;
  return (
    <div class="form">
      {list.map((x) => {
        if (x.kind === 'chk')
          return (
            <div class="f" key={x.k}>
              <label class="chk">
                <input
                  type="checkbox"
                  id={`i-${x.k}`}
                  data-k={x.k}
                  checked={!!f[x.k]}
                  onChange={(e) => actions.setField(x.k, e.currentTarget.checked)}
                />
                {x.c}
              </label>
            </div>
          );
        const help = x.h?.trim() ? (
          <div class="h" id={`h-${x.k}`}>
            {x.h}
          </div>
        ) : null;
        const smp = isSample(s, x);
        return (
          <div
            class={`f${x.kind === 'sel' && x.wide ? ' wide' : ''}${smp ? ' is-smp' : ''}`}
            tabIndex={-1}
            key={x.k}
          >
            <div class="f-l">
              <label htmlFor={`i-${x.k}`}>{x.l}</label>
              {smp ? (
                <button
                  type="button"
                  class="smp-b"
                  aria-label={`${x.l}は見本のままです。この内容でよければ押してください`}
                  onClick={(e) => {
                    // 印は消えるので、フォーカスを欄のまとまりに移す（欄に移すと、スマホで文字盤が出てしまう）
                    e.currentTarget.closest<HTMLElement>('.f')?.focus({ preventScroll: true });
                    actions.keepSample(x.k);
                  }}
                >
                  <span class="smp">見本</span>
                </button>
              ) : null}
            </div>
            {help}
            <div class="w">
              {x.kind === 'sel' ? (
                <select
                  id={`i-${x.k}`}
                  data-k={x.k}
                  value={String(f[x.k] ?? '')}
                  aria-describedby={help ? `h-${x.k}` : undefined}
                  onChange={(e) => {
                    actions.setField(x.k, e.currentTarget.value);
                    if (x.k === 'type') document.getElementById('i-type')?.focus();
                  }}
                >
                  {x.o.map(([v, l]) => (
                    <option value={v} key={v}>
                      {l}
                    </option>
                  ))}
                </select>
              ) : (
                <>
                  <input
                    id={`i-${x.k}`}
                    data-k={x.k}
                    inputMode="decimal"
                    autoComplete="off"
                    value={String(f[x.k] ?? '')}
                    placeholder={placeholder(f, x.k)}
                    aria-describedby={help ? `h-${x.k}` : undefined}
                    onFocus={smp ? (e) => e.currentTarget.select() : undefined}
                    onInput={(e) => actions.setField(x.k, e.currentTarget.value)}
                  />
                  <span class="nw">{x.u}</span>
                </>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** 「ちょっと確認」 */
export function Notes({ items }: { items: string[] }) {
  if (!items.length) return null;
  return (
    <div class="note" role="status">
      <b>ちょっと確認</b>
      <ul>
        {items.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
    </div>
  );
}
