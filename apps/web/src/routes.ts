// 画面の場所（URL）の決まり（DEC-019）。
// - 判定ツールの7画面は、これまでどおり「/」の中で「#」で切りかえる（#why〜#advice）。
// - 案内のページ（使い方・計算でわかることなど）は、それぞれ自分の URL を持つ（/guide など）。検索エンジンが別のページとして扱えるように。
//   ビルドのときに、ページごとの HTML（dist/guide.html など）を本文入りで作る（scripts/prerender.mjs）。
// - 以前の「/#guide」のようなリンクも、そのまま「/」の中で開ける。
import type { ScreenId } from '@ooya/schema';

export const SITE_URL = 'https://landlord.withub.jp';
export const SITE_NAME = '大家さんになる前に';
export const HOME_TITLE = '大家さんになる前に｜不動産投資の無料シミュレーション・判定ツール';

export const STEPS: [ScreenId, string][] = [
  ['why', '背景'],
  ['you', 'あなた'],
  ['home', '物件'],
  ['money', 'お金'],
  ['result', '判断'],
  ['story', '未来'],
  ['advice', '助言'],
];

/** 「計算でわかること」の3ページ（DEC-033。screens/reads.tsx） */
export const READS = ['monthly-deficit', 'yield', 'rate-rise'] as const;
export type ReadPage = (typeof READS)[number];

export const PAGES = [
  ...READS,
  'contact',
  'external',
  'privacy',
  'guide',
  'criteria',
  'faq',
  'about',
  'terms',
  'settings',
] as const;
export type Page = (typeof PAGES)[number];

export const PAGE_TITLES: Record<Page, string> = {
  'monthly-deficit': '新築ワンルームは、毎月いくら赤字になる？',
  yield: '利回りは何%あれば、家賃だけで返しきれる？',
  'rate-rise': '金利が上がると、返済と手残りはどう変わる？',
  contact: 'お問い合わせ',
  external: '外部送信について',
  privacy: 'プライバシーポリシー',
  guide: '使い方',
  criteria: '判定の基準と計算の根拠',
  faq: 'よくある質問',
  about: 'このサイトについて',
  terms: 'サイト利用について',
  settings: '設定',
};

/** 検索結果とタブに出す題名。画面の題目だけでは何のサイトかわかりにくいページは、言葉を足す（DEC-033） */
const HEAD_TITLES: Partial<Record<Page, string>> = {
  'monthly-deficit': '新築ワンルームマンション投資は毎月いくら赤字？計算例と確かめ方',
  yield: '不動産投資の利回りは何%必要？金利・返済年数ごとの早見表',
  'rate-rise': '不動産投資ローンの金利が上がったら？返済額と手残りの早見表',
  guide: '不動産投資の判定ツールの使い方',
  criteria: '不動産投資の判定基準と計算式（DSCR・純利回り・IRR）',
  faq: '不動産投資の判定ツールのよくある質問',
};
export const headTitle = (p: Page) => `${HEAD_TITLES[p] ?? PAGE_TITLES[p]}｜${SITE_NAME}`;

/** 「計算でわかること」の、リンクに添える一言 */
export const READ_LEADS: Record<ReadPage, string> = {
  'monthly-deficit': '「月々わずかな負担」に、相場の家賃・空室・経費を順に入れていきます。',
  yield: '金利2〜4.5%、返済20〜35年で、必要な表面利回りを表にしました。',
  'rate-rise': '1,000万円あたりの返済額と、3つの見本が赤字に変わる上がり幅を示します。',
};

/** 検索結果に出す説明（meta description）。ページごとに中身を短く書く */
export const PAGE_DESCRIPTIONS: Record<Page, string> = {
  'monthly-deficit':
    '新築ワンルームマンション投資の「月々わずかな負担」を、相場の家賃・空室・経費まで入れて計算した例。赤字がなくなる値段と自己資金、10年後に売った場合の損得、営業の人に聞く5つの質問もまとめました。',
  yield:
    '不動産投資で家賃だけでローンを返しきるには、表面利回りが何%必要か。金利2〜4.5%、返済20〜35年、自己資金1割と3割の早見表と、物件の種類ごとの目安を、計算の前提つきで示します。',
  'rate-rise':
    '不動産投資ローンの金利が上がると、毎月の返済はいくら増えるか。1,000万円あたりの返済額の早見表と、3つの見本の物件が何ポイントで赤字に変わるかの計算結果、借りる前に確かめることをまとめました。',
  contact:
    '不動産投資の判定ツール「大家さんになる前に」へのお問い合わせ。使い方・不具合・ご意見などを受け付けます。投資判断・税務の個別の相談には答えられません。',
  external:
    '「大家さんになる前に」が外部に送る情報の一覧。判定ツールに入力した数字や文章は送りません。送るのは、開いた画面の種類（アクセス解析）と、お問い合わせのフォームに書いた内容だけです。',
  privacy:
    '「大家さんになる前に」のプライバシーポリシー。判定ツールの入力は端末の中だけに保存し、外に送りません。お問い合わせで受け取る情報の扱いも説明します。',
  guide:
    '不動産投資の判定ツール「大家さんになる前に」の使い方。背景・あなた・物件・お金を入れて「適正・条件つき・見送り」の判定、未来の年表、助言を見るまでの7つの手順。',
  criteria:
    '不動産投資の判定ツール「大家さんになる前に」が「適正・条件つき・見送り」を分ける条件と、DSCR・純利回り・収益還元法・IRR など7つの計算式、見本の計算例、税金の考え方と国税庁の出典。',
  faq: '「大家さんになる前に」のよくある質問。入力した内容は送られるか、判定のとおりにすればもうかるか、税金の計算の前提など、判定ツールについての疑問に答えます。',
  about:
    '「大家さんになる前に」は、不動産投資がはじめての人が、物件を買う前にその投資が自分に合っているかを確かめる無料の判定ツールです。物件の販売や紹介はしていません。',
  terms:
    '不動産投資の判定ツール「大家さんになる前に」の利用について。判定の位置づけ、利用のお願い、内容の変更について説明します。',
  settings: '「大家さんになる前に」の設定。画面の色（昼・夜）を選べます。',
};

/** 内容の更新日を示すページ（YYYY-MM-DD）。計算ルールか文章を変えたら、ここと sitemap.xml の lastmod を直す（DEC-032） */
export const PAGE_DATES = {
  criteria: '2026-12-25',
  'monthly-deficit': '2026-12-27',
  yield: '2026-12-27',
  'rate-rise': '2026-12-27',
} as const satisfies Partial<Record<Page, string>>;

/** 2026-12-24 →「2026年12月24日」 */
export const jaDate = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return `${y}年${m}月${d}日`;
};

/** 「計算でわかること」の3ページを公開した日（構造化データの datePublished） */
export const READ_PUBLISHED = '2026-12-27';

/** 検索エンジンに載せないページ */
export const NOINDEX_PAGES: readonly Page[] = ['settings'];

export const isPage = (v: string): v is Page => (PAGES as readonly string[]).includes(v);

export const pageHref = (p: Page) => `/${p}`;
export const stepHref = (id: string) => `/#${id}`;
export const pageUrl = (p: Page) => `${SITE_URL}${pageHref(p)}`;

export interface Route {
  step: number;
  page: Page | null;
}

/** パス（/faq、/faq.html）から案内のページを読む */
export function pageOfPath(pathname: string): Page | null {
  const name = pathname.replace(/^\/+|\/+$/g, '').replace(/\.html$/, '');
  return isPage(name) ? name : null;
}

/**
 * 今の場所を読む。「#」に画面・ページの名前があれば、それを優先する（以前のリンクを生かすため）。
 * なければパスの案内ページ、どちらでもなければ背景の画面。
 */
export function readRoute(pathname: string, hash: string): Route {
  const h = hash.replace(/^#/, '');
  if (isPage(h)) return { step: -1, page: h };
  const step = STEPS.findIndex((x) => x[0] === h);
  if (step >= 0) return { step, page: null };
  const page = pageOfPath(pathname);
  if (page) return { step: -1, page };
  return { step: 0, page: null };
}
