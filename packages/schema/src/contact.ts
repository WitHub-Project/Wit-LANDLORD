// お問い合わせのフォームの定義と検証（設計書3章「お問い合わせ画面」・8章「サーバー機能」）。
// 画面とサーバーが同じ検証を使う。判定ツールの入力・結果は、ここには含めない（INV-1）。

export const CONTACT_KINDS = ['使い方', '計算や判定について', '不具合', '掲載・取材', 'その他'] as const;
export type ContactKind = (typeof CONTACT_KINDS)[number];

// メールアドレスの上限は、ホームページと共用の窓口（Apps Script）に合わせて200字（DEC-017）
export const CONTACT_LIMITS = { name: 50, email: 200, body: 2000 } as const;

export interface ContactInput {
  name: string;
  email: string;
  kind: ContactKind;
  body: string;
  agree: boolean;
}

/** フォームで送るもの。hp は人には見えない空欄（ハニーポット） */
export interface ContactPayload extends ContactInput {
  hp: string;
}

export type ContactField = 'name' | 'email' | 'kind' | 'body' | 'agree';
export type ContactErrors = Partial<Record<ContactField, string>>;

export type ContactCheck =
  { ok: true; value: ContactInput; bot: boolean } | { ok: false; errors: ContactErrors };

// 形式の確認は、実用的な範囲にとどめる（@ の前後があり、ドメインに . がある）
const EMAIL_RE =
  /^[^\s@<>()[\]\\,;:"]{1,64}@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i;
// 制御文字（改行とタブは本文だけ許す）
// eslint-disable-next-line no-control-regex
const CTRL_RE = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/;
// eslint-disable-next-line no-control-regex
const LINE_RE = /[\r\n\u0000-\u001f\u007f\u2028\u2029]/;

/** 文字数は、見た目の1文字を1と数える */
export const charCount = (s: string) => [...s].length;

export function validateContact(input: unknown): ContactCheck {
  const errors: ContactErrors = {};
  if (input === null || typeof input !== 'object' || Array.isArray(input))
    return { ok: false, errors: { body: '送信内容を読み取れませんでした' } };
  const o = input as Record<string, unknown>;
  const allowed = new Set(['name', 'email', 'kind', 'body', 'agree', 'hp']);
  for (const k of Object.keys(o))
    if (!allowed.has(k)) return { ok: false, errors: { body: '送信内容を読み取れませんでした' } };
  const str = (v: unknown) => (typeof v === 'string' ? v : '');
  const name = str(o.name).trim();
  const email = str(o.email).trim();
  const body = str(o.body).replace(/\r\n?/g, '\n').trim();
  const kind = o.kind;
  // お名前は必須（ニックネーム可）。共用の窓口（Apps Script）が名前のない送信を受け付けないため（DEC-017）
  if (o.name !== undefined && typeof o.name !== 'string') errors.name = 'お名前を読み取れませんでした';
  else if (!name) errors.name = 'お名前（ニックネームでもかまいません）を入れてください';
  else if (charCount(name) > CONTACT_LIMITS.name) errors.name = `お名前は${CONTACT_LIMITS.name}字までです`;
  else if (LINE_RE.test(name)) errors.name = 'お名前に使えない文字があります';
  if (!email) errors.email = 'メールアドレスを入れてください';
  else if (email.length > CONTACT_LIMITS.email || LINE_RE.test(email) || !EMAIL_RE.test(email))
    errors.email = 'メールアドレスの形式を確かめてください';
  if (typeof kind !== 'string' || !(CONTACT_KINDS as readonly string[]).includes(kind))
    errors.kind = 'お問い合わせの種類を選んでください';
  if (!body) errors.body = '内容を入れてください';
  else if (charCount(body) > CONTACT_LIMITS.body)
    errors.body = `内容は${CONTACT_LIMITS.body.toLocaleString('ja-JP')}字までです`;
  else if (CTRL_RE.test(body)) errors.body = '内容に使えない文字があります';
  if (o.agree !== true) errors.agree = 'プライバシーポリシーへの同意が必要です';
  if (Object.keys(errors).length) return { ok: false, errors };
  const hp = str(o.hp);
  return {
    ok: true,
    value: { name, email, kind: kind as ContactKind, body, agree: true },
    bot: hp.length > 0,
  };
}

/** 受付番号に使う文字（Crockford Base32。I・L・O・U を除く） */
export const RECEIPT_ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
export const RECEIPT_RE = /^[0-9A-HJKMNP-TV-Z]{8}$/;
