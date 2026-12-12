// アクセス解析で送ってよいもの（許可リスト）。設計書8章「アクセス解析の設計」の表と同じ。
// 画面の track()・サーバーの /collect・「外部送信について」のページが、すべてこの定義を使う。
// ここにない項目は送らない・転送しない。イベントや項目を増やすときは、設計書と CSP と公表ページを同時に更新する（INV-3）。

export const SCREEN_IDS = ['why', 'you', 'home', 'money', 'result', 'story', 'advice', 'contact'] as const;
export type ScreenId = (typeof SCREEN_IDS)[number];

export const SCENARIOS = ['good', 'base', 'bad'] as const;
export type Scenario = (typeof SCENARIOS)[number];

export const DEVICES = ['mobile', 'tablet', 'desktop'] as const;
export type Device = (typeof DEVICES)[number];

export const EVENT_NAMES = [
  'screen_view',
  'judge_run',
  'slider_use',
  'scenario_switch',
  'result_copy',
  'contact_sent',
] as const;
export type EventName = (typeof EVENT_NAMES)[number];

/** 公表ページに載せる説明（設計書8章の表） */
export const EVENT_DOCS: readonly { name: EventName; when: string; values: string }[] = [
  { name: 'screen_view', when: '画面を開いた', values: '画面ID（why〜advice、contact）' },
  { name: 'judge_run', when: '「判断する」を押した', values: 'なし' },
  { name: 'slider_use', when: 'つまみを初めて動かした', values: 'なし（どのつまみかも送らない）' },
  { name: 'scenario_switch', when: '未来の想定を切りかえた', values: 'good／base／bad' },
  { name: 'result_copy', when: '結果をコピーした', values: 'なし' },
  { name: 'contact_sent', when: 'お問い合わせの送信が完了した', values: 'なし' },
];

/** どのイベントにも付く共通の項目の説明 */
export const COMMON_FIELDS_DOC: readonly { key: string; desc: string }[] = [
  { key: 'イベント名', desc: '上の表のどれか' },
  { key: '端末の種類', desc: 'スマートフォン・タブレット・パソコンの3つのどれか（画面の幅から判断）' },
  {
    key: '参照元のドメイン',
    desc: 'このサイトに来る前のサイトのドメインだけ（例: example.com）。ページのアドレスは送らない',
  },
  {
    key: 'ランダムなID',
    desc: 'この端末で作った、意味のない乱数のID（ooya-cid）。同じ人の重複を数えないためだけに使う',
  },
];

export interface AnalyticsEvent {
  /** イベント名 */
  e: EventName;
  /** 画面ID（screen_view のときだけ） */
  screen?: ScreenId;
  /** 未来の想定（scenario_switch のときだけ） */
  scenario?: Scenario;
  device: Device;
  /** 参照元のドメイン（なければ省く） */
  ref?: string;
  /** 端末で作るランダムな ID（UUID v4） */
  cid: string;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const DOMAIN_RE = /^(?=.{1,253}$)(?!-)[a-z0-9-]{1,63}(?<!-)(\.(?!-)[a-z0-9-]{1,63}(?<!-))*$/;

const isOneOf = <T extends string>(list: readonly T[], v: unknown): v is T =>
  typeof v === 'string' && (list as readonly string[]).includes(v);

/**
 * 受け取ったものを許可リストと照らす。合わなければ null（捨てる）。
 * 余分な項目・型ちがい・長すぎる文字があれば、イベントごと捨てる。
 */
export function validateEvent(input: unknown): AnalyticsEvent | null {
  if (input === null || typeof input !== 'object' || Array.isArray(input)) return null;
  const o = input as Record<string, unknown>;
  const allowed = new Set(['e', 'screen', 'scenario', 'device', 'ref', 'cid']);
  for (const k of Object.keys(o)) if (!allowed.has(k)) return null;
  if (!isOneOf(EVENT_NAMES, o.e) || !isOneOf(DEVICES, o.device)) return null;
  if (typeof o.cid !== 'string' || !UUID_RE.test(o.cid)) return null;
  const ev: AnalyticsEvent = { e: o.e, device: o.device, cid: o.cid };
  if (o.e === 'screen_view') {
    if (!isOneOf(SCREEN_IDS, o.screen)) return null;
    ev.screen = o.screen;
  } else if (o.screen !== undefined) return null;
  if (o.e === 'scenario_switch') {
    if (!isOneOf(SCENARIOS, o.scenario)) return null;
    ev.scenario = o.scenario;
  } else if (o.scenario !== undefined) return null;
  if (o.ref !== undefined) {
    if (typeof o.ref !== 'string' || !DOMAIN_RE.test(o.ref)) return null;
    ev.ref = o.ref;
  }
  return ev;
}

/** 参照元の URL から、ドメインだけを取り出す（同じサイト内や読めないものは省く） */
export function refDomain(referrer: string, selfHost: string): string | undefined {
  if (!referrer) return undefined;
  try {
    const u = new URL(referrer);
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return undefined;
    const host = u.hostname.toLowerCase();
    if (!host || host === selfHost.toLowerCase() || !DOMAIN_RE.test(host)) return undefined;
    return host;
  } catch {
    return undefined;
  }
}

/** 画面の幅から端末の種類を決める */
export function deviceOf(width: number): Device {
  return width < 600 ? 'mobile' : width < 1024 ? 'tablet' : 'desktop';
}
