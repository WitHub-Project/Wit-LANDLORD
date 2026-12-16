import { describe, expect, it } from 'vitest';
import { RECEIPT_RE, deviceOf, refDomain, validateContact, validateEvent } from '../src/index';

const cid = '3f2b8c1e-9a4d-4e5f-8a7b-1c2d3e4f5a6b';

describe('validateEvent（許可リスト）', () => {
  it('決められたイベントだけを通す', () => {
    expect(validateEvent({ e: 'screen_view', screen: 'result', device: 'mobile', cid })).toEqual({
      e: 'screen_view',
      screen: 'result',
      device: 'mobile',
      cid,
    });
    expect(validateEvent({ e: 'judge_run', device: 'desktop', cid, ref: 'example.com' })?.ref).toBe(
      'example.com',
    );
    expect(validateEvent({ e: 'scenario_switch', scenario: 'bad', device: 'tablet', cid })?.scenario).toBe(
      'bad',
    );
  });
  it('リスト外のイベント・項目・値は捨てる', () => {
    expect(validateEvent({ e: 'purchase', device: 'mobile', cid })).toBeNull();
    expect(validateEvent({ e: 'judge_run', device: 'mobile', cid, price: 5000 })).toBeNull();
    expect(validateEvent({ e: 'judge_run', device: 'mobile', cid, screen: 'result' })).toBeNull();
    expect(validateEvent({ e: 'screen_view', screen: 'admin', device: 'mobile', cid })).toBeNull();
    expect(validateEvent({ e: 'screen_view', device: 'mobile', cid })).toBeNull();
    expect(validateEvent({ e: 'judge_run', device: 'tv', cid })).toBeNull();
    expect(validateEvent({ e: 'judge_run', device: 'mobile', cid: 'my-name' })).toBeNull();
    expect(
      validateEvent({ e: 'judge_run', device: 'mobile', cid, ref: 'https://example.com/?q=5000' }),
    ).toBeNull();
    expect(validateEvent({ e: 'slider_use', device: 'mobile', cid, scenario: 'bad' })).toBeNull();
    expect(validateEvent(null)).toBeNull();
    expect(validateEvent([1])).toBeNull();
    expect(validateEvent('judge_run')).toBeNull();
  });
});

describe('refDomain', () => {
  it('ドメインだけを返す', () => {
    expect(refDomain('https://www.google.com/search?q=%E5%AE%B6', 'ooya.example')).toBe('www.google.com');
    expect(refDomain('https://ooya.example/#result', 'ooya.example')).toBeUndefined();
    expect(refDomain('', 'ooya.example')).toBeUndefined();
    expect(refDomain('android-app://x', 'ooya.example')).toBeUndefined();
    expect(refDomain('not a url', 'ooya.example')).toBeUndefined();
  });
  it('端末の種類', () => {
    expect(deviceOf(390)).toBe('mobile');
    expect(deviceOf(800)).toBe('tablet');
    expect(deviceOf(1280)).toBe('desktop');
  });
});

describe('validateContact', () => {
  const good = {
    name: '大家 太郎',
    email: 'taro@example.com',
    kind: '使い方',
    body: '質問です。\nよろしくお願いします。',
    agree: true,
    hp: '',
  };
  it('正しい入力を通す', () => {
    const r = validateContact(good);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.bot).toBe(false);
      expect(r.value.email).toBe('taro@example.com');
    }
  });
  it('名前は必須（空白だけも不可）', () => {
    expect(validateContact({ ...good, name: '' }).ok).toBe(false);
    expect(validateContact({ ...good, name: '   ' }).ok).toBe(false);
    expect(validateContact({ ...good, name: 'たろう' }).ok).toBe(true);
  });
  it('メールアドレスは200字まで', () => {
    const mail = (n: number) => `${'a'.repeat(64)}@${'b'.repeat(63)}.${'c'.repeat(63)}.${'d'.repeat(n)}.jp`;
    expect(mail(4)).toHaveLength(200);
    expect(validateContact({ ...good, email: mail(4) }).ok).toBe(true);
    expect(validateContact({ ...good, email: mail(5) }).ok).toBe(false);
  });
  it('ハニーポットに何か入っていたら bot', () => {
    const r = validateContact({ ...good, hp: 'http://spam' });
    expect(r.ok && r.bot).toBe(true);
  });
  it('必須・文字数・形式を確かめる', () => {
    const r = validateContact({
      name: 'あ'.repeat(51),
      email: 'bad',
      kind: '営業',
      body: '',
      agree: false,
      hp: '',
    });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(Object.keys(r.errors).sort()).toEqual(['agree', 'body', 'email', 'kind', 'name']);
    expect(validateContact({ ...good, body: 'あ'.repeat(2000) }).ok).toBe(true);
    expect(validateContact({ ...good, body: 'あ'.repeat(2001) }).ok).toBe(false);
    expect(validateContact({ ...good, body: '😀'.repeat(2000) }).ok).toBe(true);
  });
  it('ヘッダーに入る値の改行を拒む（ヘッダーインジェクション対策）', () => {
    expect(validateContact({ ...good, email: 'a@example.com\nBcc: x@evil.test' }).ok).toBe(false);
    expect(validateContact({ ...good, name: '太郎\r\nBcc: x@evil.test' }).ok).toBe(false);
  });
  it('余分な項目（判定ツールの入力など）があれば受け付けない', () => {
    expect(validateContact({ ...good, price: 5000 }).ok).toBe(false);
  });
  it('受付番号の形式', () => {
    expect(RECEIPT_RE.test('7K3M9QZ2')).toBe(true);
    expect(RECEIPT_RE.test('7K3M9QZI')).toBe(false);
  });
});
