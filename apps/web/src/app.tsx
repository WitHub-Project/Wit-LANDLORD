// 骨組み: ヘッダー・手順バー・画面の切りかえ・フッター（設計書3章「画面の共通ルール」）
import type { ScreenId } from '@ooya/schema';
import { useEffect, useRef, useState } from 'preact/hooks';
import { actions, useStore } from './state';
import { track } from './net/analytics';
import { Why, You, Home, Money } from './screens/inputs';
import { Result } from './screens/result';
import { Story } from './screens/story';
import { Advice } from './screens/advice';
import { Contact } from './screens/contact';
import { External, Privacy } from './screens/pages';
import { About, Faq, Guide, Settings, Terms } from './screens/info';
import { applyTheme } from './theme';

export const STEPS: [ScreenId, string][] = [
  ['why', '背景'],
  ['you', 'あなた'],
  ['home', '物件'],
  ['money', 'お金'],
  ['result', '判断'],
  ['story', '未来'],
  ['advice', '助言'],
];
const PAGES = ['contact', 'external', 'privacy', 'guide', 'faq', 'about', 'terms', 'settings'] as const;
type Page = (typeof PAGES)[number];

const PAGE_TITLES: Record<Page, string> = {
  contact: 'お問い合わせ',
  external: '外部送信について',
  privacy: 'プライバシーポリシー',
  guide: '使い方',
  faq: 'よくある質問',
  about: 'このサイトについて',
  terms: 'サイト利用について',
  settings: '設定',
};

/** フッターの案内（ホーム画面の下にも出る）。並びは Issue #8 の順 */
const FOOT_LINKS: [Page, string][] = [
  ['guide', '使い方'],
  ['faq', 'よくある質問'],
  ['about', 'このサイトについて'],
  ['settings', '設定'],
  ['privacy', 'プライバシーポリシー'],
  ['terms', 'サイト利用について'],
  ['contact', 'お問い合わせ'],
  ['external', '外部送信について'],
];

function readRoute(): { step: number; page: Page | null } {
  const h = location.hash.slice(1);
  if ((PAGES as readonly string[]).includes(h)) return { step: -1, page: h as Page };
  return {
    step: Math.max(
      0,
      STEPS.findIndex((x) => x[0] === h),
    ),
    page: null,
  };
}

export function App() {
  const s = useStore();
  const [route, setRoute] = useState(readRoute);
  const lastStep = useRef('why');
  const first = useRef(true);

  useEffect(() => {
    const on = () => setRoute(readRoute());
    addEventListener('hashchange', on);
    return () => removeEventListener('hashchange', on);
  }, []);

  useEffect(() => {
    if (route.page === null) {
      const id = STEPS[route.step]![0];
      lastStep.current = id;
      actions.markSeen(route.step);
      track('screen_view', { screen: id });
    } else if (route.page === 'contact') track('screen_view', { screen: 'contact' });
    scrollTo(0, 0);
    if (first.current) first.current = false;
    else
      (document.querySelector('[data-screen-heading]') as HTMLElement | null)?.focus({ preventScroll: true });
  }, [route.step, route.page]);

  const back = () => {
    location.hash = lastStep.current;
  };
  const stepId = route.page === null ? STEPS[route.step]![0] : null;
  const title = route.page ? PAGE_TITLES[route.page] : STEPS[route.step]![1];
  useEffect(() => applyTheme(s.theme), [s.theme]);
  useEffect(() => {
    document.title = route.step === 0 && !route.page ? '大家さんになる前に' : `${title}｜大家さんになる前に`;
  }, [title]);

  return (
    <>
      <a class="skip" href="#main">
        本文へ
      </a>
      <header class="top">
        <div class="in">
          <div class="brand">
            <div class="brand-l">
              <b>
                <a href="#why" class="home-link">
                  大家さんになる前に
                </a>
              </b>
              <a href="#external" class="sm sub hdr-note">
                入力した内容は、この端末の外に送りません
              </a>
            </div>
            <a href="#why" class="brand-logo">
              <img src="logo.png" alt="Wit LANDLORD（ホームへ）" width={183} height={32} />
            </a>
          </div>
          <nav class="halls" id="nav" aria-label="手順">
            {STEPS.map(([id, label], n) => (
              <a
                href={`#${id}`}
                key={id}
                aria-current={n === route.step ? 'step' : undefined}
                class={n !== route.step && n <= s.seen ? 'done' : undefined}
              >
                {label}
              </a>
            ))}
          </nav>
        </div>
      </header>
      <main class="in" id="main">
        {stepId === 'why' ? <Why s={s} /> : null}
        {stepId === 'you' ? <You s={s} /> : null}
        {stepId === 'home' ? <Home s={s} /> : null}
        {stepId === 'money' ? <Money s={s} /> : null}
        {stepId === 'result' ? <Result s={s} /> : null}
        {stepId === 'story' ? <Story s={s} /> : null}
        {stepId === 'advice' ? <Advice s={s} /> : null}
        {route.page === 'contact' ? <Contact back={back} /> : null}
        {route.page === 'external' ? <External back={back} /> : null}
        {route.page === 'privacy' ? <Privacy back={back} /> : null}
        {route.page === 'guide' ? <Guide back={back} /> : null}
        {route.page === 'faq' ? <Faq back={back} /> : null}
        {route.page === 'about' ? <About back={back} /> : null}
        {route.page === 'terms' ? <Terms back={back} /> : null}
        {route.page === 'settings' ? <Settings s={s} back={back} /> : null}
        <footer>
          <nav class="foot-menu" aria-label="サイトの案内">
            {FOOT_LINKS.map(([id, label]) => (
              <a href={`#${id}`} key={id} aria-current={route.page === id ? 'page' : undefined}>
                {label}
              </a>
            ))}
          </nav>
          <p>
            この判定は、入力された数字と決まった計算ルールによる目安です。投資の成果を約束するものではなく、金融・税務・法律の専門的な助言に代わるものでもありません。契約の前に、宅地建物取引士・税理士・ファイナンシャルプランナーなどに確かめてください。税金はどの名義でも概算です。
          </p>
          <p>
            金利の初期値と地域別の利回りは2026年12月時点の公表値を参考にした、このサイトの目安です（
            <a href="https://reinet.or.jp/?p=39761" rel="noopener noreferrer">
              日本不動産研究所 第55回不動産投資家調査
            </a>
            、
            <a href="https://www.soico.jp/no1/news/realestate/43184" rel="noopener noreferrer">
              投資用ローンの公表金利のまとめ
            </a>
            ）。地方や小さな物件の利回りは、調査値に上乗せした仮の数字です。税の設定は2026年分・2027年分の制度をもとにした仮の値で、税理士の確認前です。
          </p>
          <p class="brandmark">
            <img src="logo.png" alt="Wit LANDLORD（運営）" width={206} height={36} />
          </p>
        </footer>
      </main>
    </>
  );
}
