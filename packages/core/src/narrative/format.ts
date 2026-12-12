// 数字の整形（試作版の man・mon・plus・pct と同じ）
import type { Verdict } from '../types';

export const sg = (n: number) => (n < 0 ? '−' : '');
export const cm = (n: number) => n.toLocaleString('ja-JP');

/** 万円（1万円単位に丸める。1億以上は「○億○万円」） */
export function man(x: number): string {
  const n = Math.round(Math.abs(x));
  const o = Math.floor(n / 10000);
  const m = n % 10000;
  const s = n && x < 0 ? '−' : '';
  return s + (o ? `${o}億${m ? cm(m) + '万' : ''}円` : `${cm(n)}万円`);
}

/** 万円（0.1万円単位。月の額に使う） */
export function mon(x: number): string {
  const n = Math.round(Math.abs(x) * 10) / 10;
  return (n && x < 0 ? '−' : '') + cm(n) + '万円';
}

/** 増減を符号つきで */
export const plus = (x: number) => (x > 0 && Math.round(x) ? '+' : '') + man(x);

export function pct(x: number | null, k = 1): string {
  return x === null || !Number.isFinite(x) ? '—' : sg(+x.toFixed(k)) + Math.abs(x).toFixed(k) + '%';
}

export const VN: Record<Verdict, string> = { go: '適正', fix: '条件つき', stop: '見送り' };
