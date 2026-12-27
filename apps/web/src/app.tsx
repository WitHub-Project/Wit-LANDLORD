// 骨組み: ヘッダー・手順バー・画面の切りかえ・フッター（設計書3章「画面の共通ルール」）
import { useEffect, useRef, useState } from 'preact/hooks';
import { actions, useStore } from './state';
import { track } from './net/analytics';
import { sendPageView } from './net/ga';
import { Why, You, Home, Money } from './screens/inputs';
import { Result } from './screens/result';
import { Story } from './screens/story';
import { Advice } from './screens/advice';
import { Contact } from './screens/contact';
import { Criteria } from './screens/criteria';
import { External, Privacy } from './screens/pages';
import { About, Faq, Guide, Settings, Terms } from './screens/info';
import { MonthlyDeficit, RateRise, Yield } from './screens/reads';
import { applyTheme } from './theme';
import {
  HOME_TITLE,
  PAGE_TITLES,
  READS,
  SITE_NAME,
  STEPS,
  headTitle,
  pageHref,
  readRoute,
  stepHref,
  type Page,
  type Route,
} from './routes';

export { STEPS };

/** フッターの案内（ホーム画面の下にも出る）。並びは Issue #8 の順 */
// 同じ運営のほかのサイト（DEC-020）。フッターに置き、案内のページの HTML にも入る
const SITE_LINKS: [string, string][] = [
  ['https://withub.jp/', 'Wit-Hub（無料ツールと解説記事のまとめ）'],
  ['https://welfare.withub.jp/', '寄り添いノート（認知症ケアの声かけ）'],
];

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

const routeNow = (): Route => readRoute(location.pathname, location.hash);

/** initial はビルド時に本文入りの HTML を作るとき（scripts/prerender.mjs）だけ渡す */
export function App({ initial }: { initial?: Route } = {}) {
  const s = useStore();
  const [route, setRoute] = useState<Route>(() => initial ?? routeNow());
  const lastStep = useRef('why');
  const first = useRef(true);

  useEffect(() => {
    const on = () => setRoute(routeNow());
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
    sendPageView(route);
    scrollTo(0, 0);
    if (first.current) first.current = false;
    else
      (document.querySelector('[data-screen-heading]') as HTMLElement | null)?.focus({ preventScroll: true });
  }, [route.step, route.page]);

  // 戻る: 「/」の中なら直前の手順の画面へ。案内のページ（/faq など）から来たときは、前のページに戻る
  const back = () => {
    if (location.pathname === '/') location.hash = lastStep.current;
    else if (history.length > 1 && document.referrer.startsWith(location.origin)) history.back();
    else location.assign(stepHref(lastStep.current));
  };
  const stepId = route.page === null ? STEPS[route.step]![0] : null;
  const title = route.page
    ? headTitle(route.page)
    : route.step === 0
      ? HOME_TITLE
      : `${STEPS[route.step]![1]}｜${SITE_NAME}`;
  useEffect(() => applyTheme(s.theme), [s.theme]);
  useEffect(() => {
    document.title = title;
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
                <a href={stepHref('why')} class="home-link">
                  大家さんになる前に
                </a>
              </b>
              <a href={pageHref('external')} class="sm sub hdr-note">
                入力した内容は、この端末の外に送りません
              </a>
            </div>
            <a href={stepHref('why')} class="brand-logo">
              <img src="logo.png" alt="Wit LANDLORD（ホームへ）" width={184} height={32} />
            </a>
          </div>
          <nav class="halls" id="nav" aria-label="手順">
            {STEPS.map(([id, label], n) => (
              <a
                href={stepHref(id)}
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
        {route.page === 'monthly-deficit' ? <MonthlyDeficit back={back} /> : null}
        {route.page === 'yield' ? <Yield back={back} /> : null}
        {route.page === 'rate-rise' ? <RateRise back={back} /> : null}
        {route.page === 'guide' ? <Guide back={back} /> : null}
        {route.page === 'criteria' ? <Criteria back={back} /> : null}
        {route.page === 'faq' ? <Faq back={back} /> : null}
        {route.page === 'about' ? <About back={back} /> : null}
        {route.page === 'terms' ? <Terms back={back} /> : null}
        {route.page === 'settings' ? <Settings s={s} back={back} /> : null}
        <footer>
          <nav class="foot-menu" aria-label="サイトの案内">
            {FOOT_LINKS.map(([id, label]) => (
              <a href={pageHref(id)} key={id} aria-current={route.page === id ? 'page' : undefined}>
                {label}
              </a>
            ))}
          </nav>
          <nav class="foot-sites" aria-label="計算でわかること">
            {READS.map((id) => (
              <a href={pageHref(id)} key={id} aria-current={route.page === id ? 'page' : undefined}>
                {PAGE_TITLES[id]}
              </a>
            ))}
          </nav>
          <nav class="foot-sites" aria-label="Wit-Hub のサイト">
            {SITE_LINKS.map(([href, label]) => (
              <a href={href} key={href}>
                {label}
              </a>
            ))}
          </nav>
          <p>
            この判定は、入力された数字と決まった計算ルールによる目安です。投資の成果を約束するものではなく、金融・税務・法律の専門的な助言に代わるものでもありません。契約の前に、宅地建物取引士・税理士・ファイナンシャルプランナーなどに確かめてください。税金はどの名義でも概算です。判定の条件と計算式は
            <a href={pageHref('criteria')}>判定の基準と計算の根拠</a>にまとめています。
          </p>
          <p class="brandmark">
            {/* いちばん下にあるので、画面に近づいてから読む */}
            <img
              src="logo.png"
              alt="Wit LANDLORD（運営）"
              width={207}
              height={36}
              loading="lazy"
              decoding="async"
            />
          </p>
        </footer>
      </main>
    </>
  );
}
