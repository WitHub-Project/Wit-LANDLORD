// Google アナリティクス（GA4）へ「どの画面を開いたか」だけを送る（DEC-031）。
// - Google のタグ（gtag.js）は読みこまない。ページに置いた外部スクリプトは、入力欄を読めてしまうため（設計書8章）。
// - 判定ツールの入力・結果は、引数にも取らない（INV-1）。送る項目は buildPageView にあるものだけ。
// - 本番のオリジンのときだけ送る。手元の確認や E2E から、本物のアナリティクスへは送らない。
import { refDomain } from '@ooya/schema';
import { config } from '../config';
import { HOME_TITLE, PAGE_TITLES, SITE_URL, STEPS, type Route } from '../routes';

export const GA_ORIGIN = 'https://www.google-analytics.com';

const CID_KEY = 'ooya-cid';
const SID_KEY = 'ooya-sid';
const OFF_KEY = 'ooya-ga-off';

export interface PageView {
  /** 画面のパス（/you、/faq など）。STEPS と PAGE_TITLES にあるものだけ */
  path: string;
  title: string;
  clientId: string;
  sessionId: string;
  /** この端末で初めて */
  firstVisit: boolean;
  /** この回（タブ）で初めて */
  sessionStart: boolean;
  /** 参照元のドメインだけ */
  ref?: string | undefined;
}

/** 画面の場所から、送るパスと題名を作る（決まった一覧からだけ選ぶ） */
export function screenOf(route: Route): { path: string; title: string } {
  if (route.page) return { path: `/${route.page}`, title: PAGE_TITLES[route.page] };
  const step = STEPS[route.step] ?? STEPS[0]!;
  return step[0] === 'why' ? { path: '/', title: HOME_TITLE } : { path: `/${step[0]}`, title: step[1] };
}

/** 送る URL を作る。_et・_ss・_fv がないと、届いても利用者の数に入らない（2026-12-21 に本物で確かめた） */
export function buildPageView(measurementId: string, v: PageView): string {
  const q = new URLSearchParams({
    v: '2',
    tid: measurementId,
    cid: v.clientId,
    sid: v.sessionId,
    sct: '1',
    seg: v.sessionStart ? '0' : '1',
    en: 'page_view',
    _et: '1',
    dl: `${SITE_URL}${v.path}`,
    dt: v.title,
    npa: '1',
  });
  if (v.ref) q.set('dr', `https://${v.ref}/`);
  if (v.firstVisit) q.set('_fv', '1');
  if (v.sessionStart) {
    q.set('_nsi', '1');
    q.set('_ss', '1');
  }
  return `${GA_ORIGIN}/g/collect?${q.toString()}`;
}

/** 測定 ID が設定されているか（「外部送信について」の表と、設定の項目を出すか） */
export const gaConfigured = () => config.gaId !== '';

export function gaStopped(): boolean {
  try {
    return localStorage.getItem(OFF_KEY) === '1';
  } catch {
    return false;
  }
}

/** 設定で止める・再開する。止めたときは、ランダムな番号も消す */
export function setGaStopped(stop: boolean): void {
  try {
    if (stop) {
      localStorage.setItem(OFF_KEY, '1');
      localStorage.removeItem(CID_KEY);
      sessionStorage.removeItem(SID_KEY);
    } else localStorage.removeItem(OFF_KEY);
  } catch {
    // 保存できない環境では、もともと送らない（下の numbers が null になる）
  }
}

/** 端末ごと・回ごとの番号。保存できない環境では null（送らない） */
function numbers(): Pick<PageView, 'clientId' | 'sessionId' | 'firstVisit' | 'sessionStart'> | null {
  try {
    const cid = localStorage.getItem(CID_KEY);
    const sid = sessionStorage.getItem(SID_KEY);
    const clientId = cid ?? crypto.randomUUID();
    const sessionId = sid ?? String(Math.floor(Date.now() / 1000));
    if (!cid) localStorage.setItem(CID_KEY, clientId);
    if (!sid) sessionStorage.setItem(SID_KEY, sessionId);
    return { clientId, sessionId, firstVisit: !cid, sessionStart: !sid };
  } catch {
    return null;
  }
}

let lastPath: string | null = null;

/** 画面を開いたことを送る。同じ画面は続けて数えない。失敗しても判定ツールは動き続ける */
export function sendPageView(route: Route): void {
  if (!gaConfigured() || location.origin !== SITE_URL || gaStopped()) return;
  const screen = screenOf(route);
  if (screen.path === lastPath) return;
  const n = numbers();
  if (!n) return;
  lastPath = screen.path;
  const ref = n.sessionStart ? refDomain(document.referrer, location.hostname) : undefined;
  void fetch(buildPageView(config.gaId, { ...screen, ...n, ref }), {
    method: 'POST',
    mode: 'no-cors',
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    keepalive: true,
  }).catch(() => undefined);
}
