import type { RawNum } from '../types';

/** 文字の入力を数にする。カンマは無視し、読めなければ null（試作版の num と同じ） */
export function num(v: RawNum | boolean): number | null {
  const n = parseFloat(String(v ?? '').replace(/,/g, ''));
  return Number.isFinite(n) ? n : null;
}

/** 折れ線（値 → 点）。端より外は端の点（設計書6章） */
export function lerp(x: number, p: readonly (readonly [number, number])[]): number {
  const first = p[0]!;
  if (x <= first[0]) return first[1];
  for (let i = 1; i < p.length; i++) {
    const [c, e] = p[i]!;
    if (x <= c) {
      const [a, b] = p[i - 1]!;
      return b + ((e - b) * (x - a)) / (c - a);
    }
  }
  return p[p.length - 1]![1];
}

/**
 * 内部収益率（%）。−95%〜300% を二分法で90回。答えがその範囲になければ null。
 * 売る年にお金を足す計画（売値よりローンの残りが多い）では −95% の側の符号が逆になるので、
 * 合計がプラスなら 0%〜300% で探す（試作版は「計算できません」になっていた。DEC-035）
 */
export function irr(cf: readonly number[]): number | null {
  const f = (r: number) => cf.reduce((s, c, i) => s + c / (1 + r) ** i, 0);
  let a = -0.95;
  let b = 3;
  if (!(f(a) > 0)) a = 0;
  if (!(f(a) > 0 && f(b) < 0)) return null;
  for (let i = 0; i < 90; i++) {
    const m = (a + b) / 2;
    if (f(m) > 0) a = m;
    else b = m;
  }
  return a * 100;
}

/** 元利均等返済の年間返済額 */
export function pay(L: number, rate: number, y: number): number {
  if (L <= 0) return 0;
  const r = rate / 1200;
  const n = y * 12;
  return (r ? (L * r) / (1 - (1 + r) ** -n) : L / n) * 12;
}

/** 年ごとの表から t 年目（1始まり）を取り出す。範囲外は端に寄せる */
export function at<T>(rows: readonly T[], t: number): T {
  const i = Math.min(rows.length, Math.max(1, Math.floor(t))) - 1;
  return rows[i]!;
}
