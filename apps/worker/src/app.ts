// /collect と /contact の本体（設計書8章「サーバー機能」）。
// 外とのやりとり（解析への転送・メール・回数の記録）は deps で受け取り、テストで差しかえられるようにする。
import { RECEIPT_ALPHABET, validateContact, validateEvent, type ContactInput } from '@ooya/schema';

export interface Deps {
  /** 画面の配信元（CORS と Origin の確認に使う）。例: https://example.jp */
  allowedOrigin: string;
  /** 許可リストに合った解析イベントを、解析サービスへ渡す。IP アドレスは渡さない */
  forward(event: Record<string, unknown>): Promise<void>;
  /** 担当者にメールで渡す */
  sendMail(input: ContactInput, receipt: string): Promise<void>;
  /** 同じ接続元の回数を数え、上限を超えたら false。key は IP そのものではなくハッシュ */
  hit(key: string): Promise<boolean>;
  /** 接続元のハッシュ用の秘密の鍵 */
  hashKey: string;
  /** 受付番号用の乱数（テストでは固定） */
  random(bytes: number): Uint8Array;
}

const MAX_COLLECT = 2_048;
const MAX_CONTACT = 16_384;

const json = (status: number, body: unknown, headers: HeadersInit = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers },
  });

export function receiptOf(bytes: Uint8Array): string {
  let s = '';
  for (let i = 0; i < 8; i++) s += RECEIPT_ALPHABET[bytes[i]! & 31];
  return s;
}

export async function hashIp(ip: string, key: string): Promise<string> {
  const k = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(key),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(ip)));
  return [...sig.slice(0, 16)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** 本文を上限つきで読む（上限を超えたら null） */
async function readText(req: Request, max: number): Promise<string | null> {
  const len = Number(req.headers.get('content-length') ?? '0');
  if (len > max) return null;
  const text = await req.text();
  return new TextEncoder().encode(text).length > max ? null : text;
}

export async function handle(req: Request, deps: Deps): Promise<Response> {
  const url = new URL(req.url);
  const origin = req.headers.get('origin');
  const cors = { 'access-control-allow-origin': deps.allowedOrigin, vary: 'Origin' };
  if (req.method === 'OPTIONS' && url.pathname === '/contact')
    return new Response(null, {
      status: 204,
      headers: {
        ...cors,
        'access-control-allow-methods': 'POST',
        'access-control-allow-headers': 'content-type',
        'access-control-max-age': '600',
      },
    });
  if (req.method !== 'POST')
    return new Response('Method Not Allowed', { status: 405, headers: { allow: 'POST' } });
  // ほかのサイトからの送信は受けない
  if (origin !== null && origin !== deps.allowedOrigin) return new Response('Forbidden', { status: 403 });

  if (url.pathname === '/collect') {
    const text = await readText(req, MAX_COLLECT);
    if (text === null) return new Response(null, { status: 413 });
    let input: unknown;
    try {
      input = JSON.parse(text);
    } catch {
      return new Response(null, { status: 204 });
    }
    // 許可リストに合わないものは、何も言わずに捨てる。中身は保存しない
    const ev = validateEvent(input);
    if (ev) await deps.forward({ ...ev });
    return new Response(null, { status: 204, headers: cors });
  }

  if (url.pathname === '/contact') {
    if (!(req.headers.get('content-type') ?? '').startsWith('application/json'))
      return json(415, { error: 'type' }, cors);
    const ip = req.headers.get('cf-connecting-ip') ?? '0.0.0.0';
    if (!(await deps.hit(await hashIp(ip, deps.hashKey))))
      return json(429, { error: 'rate' }, { ...cors, 'retry-after': '3600' });
    const text = await readText(req, MAX_CONTACT);
    if (text === null) return json(413, { error: 'size' }, cors);
    let input: unknown;
    try {
      input = JSON.parse(text);
    } catch {
      return json(400, { error: 'invalid' }, cors);
    }
    const c = validateContact(input);
    if (!c.ok) return json(400, { error: 'invalid', fields: Object.keys(c.errors) }, cors);
    const receipt = receiptOf(deps.random(8));
    // ハニーポットに何か入っていたら、送ったふりをして捨てる
    if (!c.bot) {
      try {
        await deps.sendMail(c.value, receipt);
      } catch {
        return json(502, { error: 'mail' }, cors);
      }
    }
    return json(200, { receipt }, cors);
  }
  return new Response('Not Found', { status: 404 });
}
