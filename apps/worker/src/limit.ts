// 回数制限の計算（Durable Object から切り離して、テストできるようにする）
export const LIMIT = 5;
export const WINDOW_MS = 60 * 60 * 1000;

/** 時刻の並びから、窓の外を捨てて、まだ送れるかを返す */
export function allow(
  times: number[],
  now: number,
  limit = LIMIT,
  windowMs = WINDOW_MS,
): { ok: boolean; times: number[] } {
  const kept = times.filter((t) => now - t < windowMs);
  if (kept.length >= limit) return { ok: false, times: kept };
  return { ok: true, times: [...kept, now] };
}
