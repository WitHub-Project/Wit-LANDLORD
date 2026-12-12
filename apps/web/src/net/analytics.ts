// アクセス解析の送信（設計書8章「アクセス解析の設計」）。通信してよいのはこのフォルダの中だけ（lint で強制）。
// 送るのは @ooya/schema の許可リストにある項目だけ。判定ツールの入力・結果は、引数にも取らない（INV-1）。
import {
  deviceOf,
  refDomain,
  validateEvent,
  type AnalyticsEvent,
  type EventName,
  type Scenario,
  type ScreenId,
} from '@ooya/schema';
import { config } from '../config';

const CID_KEY = 'ooya-cid';
let refSent = false;

function clientId(): string | null {
  try {
    let id = localStorage.getItem(CID_KEY);
    if (!id || !/^[0-9a-f-]{36}$/.test(id)) {
      id = crypto.randomUUID();
      localStorage.setItem(CID_KEY, id);
    }
    return id;
  } catch {
    return null;
  }
}

/** 解析が有効か（送り先が設定されているときだけ） */
export const analyticsEnabled = () => config.collectUrl !== '';

export function track(e: EventName, extra: { screen?: ScreenId; scenario?: Scenario } = {}): void {
  if (!analyticsEnabled()) return;
  const cid = clientId();
  if (!cid) return;
  const ev: AnalyticsEvent = { e, device: deviceOf(window.innerWidth), cid, ...extra };
  if (!refSent) {
    refSent = true;
    const ref = refDomain(document.referrer, location.hostname);
    if (ref) ev.ref = ref;
  }
  // 送る直前にも許可リストで確かめる（合わなければ送らない）
  const ok = validateEvent(ev);
  if (!ok) return;
  try {
    navigator.sendBeacon(config.collectUrl, new Blob([JSON.stringify(ok)], { type: 'text/plain' }));
  } catch {
    // 解析が失敗しても判定ツールは動き続ける
  }
}
