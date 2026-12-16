import { describe, expect, it } from 'vitest';
import { RECEIPT_RE } from '@ooya/schema';
import { handle, hashIp, receiptOf, type Deps } from '../src/app';
import { allow, LIMIT, WINDOW_MS } from '../src/limit';
import { buildMail } from '../src/mail';

const ORIGIN = 'https://ooya.example';

function deps(over: Partial<Deps> = {}) {
  const forwarded: Record<string, unknown>[] = [];
  const mails: string[] = [];
  const d: Deps = {
    allowedOrigin: ORIGIN,
    hashKey: 'test-key',
    random: () => new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8]),
    forward: async (e) => void forwarded.push(e),
    sendMail: async (_i, r) => void mails.push(r),
    hit: async () => true,
    ...over,
  };
  return { d, forwarded, mails };
}

const post = (path: string, body: unknown, headers: Record<string, string> = {}) =>
  new Request(`https://api.example${path}`, {
    method: 'POST',
    headers: { origin: ORIGIN, 'content-type': 'application/json', ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });

const CID = '3b241101-e2bb-4255-8caf-4136c566a962';
const goodContact = {
  name: '大家 太郎',
  email: 'taro@example.com',
  kind: '使い方',
  body: '使い方を教えて',
  agree: true,
  hp: '',
};

describe('/collect', () => {
  it('許可リストのイベントだけを転送する', async () => {
    const { d, forwarded } = deps();
    const r = await handle(post('/collect', { e: 'judge_run', device: 'mobile', cid: CID }), d);
    expect(r.status).toBe(204);
    expect(forwarded).toEqual([{ e: 'judge_run', device: 'mobile', cid: CID }]);
  });
  it('リスト外のイベントや項目は、転送せずに捨てる', async () => {
    const { d, forwarded } = deps();
    for (const body of [
      { e: 'evil', device: 'mobile', cid: CID },
      { e: 'judge_run', device: 'mobile', cid: CID, price: 5000 },
      { e: 'judge_run', device: 'mobile', cid: 'not-a-uuid' },
      'not json',
    ])
      expect((await handle(post('/collect', body), d)).status).toBe(204);
    expect(forwarded).toEqual([]);
  });
  it('大きすぎる本文・ほかのサイトからの送信・GET は受けない', async () => {
    const { d } = deps();
    expect((await handle(post('/collect', 'x'.repeat(3000)), d)).status).toBe(413);
    expect((await handle(post('/collect', {}, { origin: 'https://evil.example' }), d)).status).toBe(403);
    expect((await handle(new Request('https://api.example/collect'), d)).status).toBe(405);
  });
});

describe('/contact', () => {
  it('正しい内容なら、メールを送って受付番号を返す', async () => {
    const { d, mails } = deps();
    const r = await handle(post('/contact', goodContact), d);
    expect(r.status).toBe(200);
    const { receipt } = (await r.json()) as { receipt: string };
    expect(receipt).toMatch(RECEIPT_RE);
    expect(mails).toEqual([receipt]);
    expect(r.headers.get('access-control-allow-origin')).toBe(ORIGIN);
  });
  it('ハニーポットに入力があれば、送ったふりをしてメールは送らない', async () => {
    const { d, mails } = deps();
    const r = await handle(post('/contact', { ...goodContact, hp: 'http://spam' }), d);
    expect(r.status).toBe(200);
    expect(mails).toEqual([]);
  });
  it('検証に通らない内容は 400、決めていない項目（判定ツールの入力など）が混ざっても 400', async () => {
    const { d, mails } = deps();
    expect((await handle(post('/contact', { ...goodContact, email: 'x' }), d)).status).toBe(400);
    expect((await handle(post('/contact', { ...goodContact, price: 5000 }), d)).status).toBe(400);
    expect((await handle(post('/contact', '{'), d)).status).toBe(400);
    expect(mails).toEqual([]);
  });
  it('回数の上限を超えたら 429', async () => {
    const { d } = deps({ hit: async () => false });
    const r = await handle(post('/contact', goodContact), d);
    expect(r.status).toBe(429);
    expect(r.headers.get('retry-after')).toBe('3600');
  });
  it('メールが送れなければ 502', async () => {
    const { d } = deps({ sendMail: async () => Promise.reject(new Error('x')) });
    expect((await handle(post('/contact', goodContact), d)).status).toBe(502);
  });
  it('回数は IP そのものではなくハッシュで数える', async () => {
    const keys: string[] = [];
    const { d } = deps({ hit: async (k) => (keys.push(k), true) });
    await handle(post('/contact', goodContact, { 'cf-connecting-ip': '203.0.113.7' }), d);
    expect(keys[0]).toMatch(/^[0-9a-f]{32}$/);
    expect(keys[0]).not.toContain('203');
    expect(keys[0]).toBe(await hashIp('203.0.113.7', 'test-key'));
  });
  it('CORS の事前確認に答える', async () => {
    const { d } = deps();
    const r = await handle(new Request('https://api.example/contact', { method: 'OPTIONS' }), d);
    expect(r.status).toBe(204);
    expect(r.headers.get('access-control-allow-methods')).toBe('POST');
  });
});

describe('部品', () => {
  it('受付番号は8文字（読みまちがえやすい文字を使わない）', () => {
    expect(receiptOf(new Uint8Array([0, 31, 8, 18, 21, 26, 255, 1]))).toMatch(RECEIPT_RE);
  });
  it('回数制限: 1時間に5件まで、時間がたてば戻る', () => {
    let t: number[] = [];
    for (let i = 0; i < LIMIT; i++) {
      const r = allow(t, 1000 + i);
      expect(r.ok).toBe(true);
      t = r.times;
    }
    expect(allow(t, 2000).ok).toBe(false);
    expect(allow(t, 1000 + WINDOW_MS + 10).ok).toBe(true);
  });
  it('メールには、フォームの内容と受付番号だけが入る', () => {
    const raw = buildMail(
      { name: '山田', email: 'taro@example.com', kind: '不具合', body: '表示が変です', agree: true },
      '7K3M9QZ2',
      {
        from: 'noreply@example.invalid',
        to: 'contact@example.invalid',
      },
    );
    expect(raw).toContain('Reply-To: <taro@example.com>');
    expect(raw).toMatch(/Subject: .+/);
    expect(raw).toContain('contact@example.invalid');
  });
});
