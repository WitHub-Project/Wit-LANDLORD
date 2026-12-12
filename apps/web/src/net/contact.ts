// お問い合わせの送信（設計書3章・8章）。送るのはフォームに書いた内容だけ（INV-1）。
import { RECEIPT_RE, type ContactPayload } from '@ooya/schema';
import { config } from '../config';

export const contactEnabled = () => config.contactUrl !== '';

export type SendResult =
  { ok: true; receipt: string } | { ok: false; reason: 'network' | 'rate' | 'invalid' | 'server' };

export async function sendContact(p: ContactPayload): Promise<SendResult> {
  if (!contactEnabled()) return { ok: false, reason: 'server' };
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
