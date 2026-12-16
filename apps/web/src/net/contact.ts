// お問い合わせの送信（設計書3章・8章）。送るのはフォームに書いた内容だけ（INV-1）。
// 送り先は2通り（DEC-017）:
// - Google Apps Script のウェブアプリ（公開版。ホームページ withub.jp と共用の窓口）
// - 自社の /contact（apps/worker。まだ動かしていない）
import { RECEIPT_RE, type ContactPayload } from '@ooya/schema';
import { config } from '../config';

export const contactEnabled = () => config.contactUrl !== '';

/** 送り先が Google Apps Script のウェブアプリか */
export const isAppsScript = (url: string) => /^https:\/\/script\.google\.com\//.test(url);

/** 共用の窓口で、どのサイトからのお問い合わせかがわかるように、種類の前に付ける */
export const CONTACT_SITE_LABEL = '大家さんになる前に';

export type SendResult =
  { ok: true; receipt: string } | { ok: false; reason: 'network' | 'rate' | 'invalid' | 'server' };

export async function sendContact(p: ContactPayload): Promise<SendResult> {
  if (!contactEnabled()) return { ok: false, reason: 'server' };
  return isAppsScript(config.contactUrl) ? sendToAppsScript(p) : sendToWorker(p);
}

// ホームページのフォームと同じ形で送る。Apps Script のウェブアプリはプリフライト（OPTIONS）に
// 応答できないので、独自のヘッダーを付けず、application/x-www-form-urlencoded で送る。
// 受け取る項目は name・email・topic・message・_gotcha（Wit-Hub の apps-script/contact-form/Code.gs）。
async function sendToAppsScript(p: ContactPayload): Promise<SendResult> {
  try {
    const body = new URLSearchParams({
      name: p.name,
      email: p.email,
      topic: `${CONTACT_SITE_LABEL}：${p.kind}`,
      message: p.body,
      _gotcha: p.hp,
    });
    const res = await fetch(config.contactUrl, {
      method: 'POST',
      body,
      credentials: 'omit',
      cache: 'no-store',
      referrerPolicy: 'strict-origin',
    });
    if (!res.ok) return { ok: false, reason: 'server' };
    // 受信側で失敗しても HTTP 200 が返るので、応答の ok を確かめる
    const data: unknown = await res.json().catch(() => null);
    const d = (data ?? {}) as { ok?: unknown; error?: unknown };
    if (d.ok === true) return { ok: true, receipt: '' };
    if (d.error === 'too_many_requests') return { ok: false, reason: 'rate' };
    if (d.error === 'missing_fields' || d.error === 'invalid_email') return { ok: false, reason: 'invalid' };
    return { ok: false, reason: 'server' };
  } catch {
    return { ok: false, reason: 'network' };
  }
}

async function sendToWorker(p: ContactPayload): Promise<SendResult> {
  try {
    const res = await fetch(config.contactUrl, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(p),
      credentials: 'omit',
      cache: 'no-store',
      referrerPolicy: 'strict-origin',
    });
    if (res.status === 429) return { ok: false, reason: 'rate' };
    if (res.status === 400) return { ok: false, reason: 'invalid' };
    if (!res.ok) return { ok: false, reason: 'server' };
    const body: unknown = await res.json();
    const receipt = (body as { receipt?: unknown })?.receipt;
    return typeof receipt === 'string' && RECEIPT_RE.test(receipt)
      ? { ok: true, receipt }
      : { ok: false, reason: 'server' };
  } catch {
    return { ok: false, reason: 'network' };
  }
}
