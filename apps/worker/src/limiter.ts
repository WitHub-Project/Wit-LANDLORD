// 回数制限（同じ接続元から1時間に5件まで）。Durable Object で数える。記録するのは IP のハッシュと時刻だけ
import { DurableObject } from 'cloudflare:workers';
import { WINDOW_MS, allow } from './limit';

export class RateLimiter extends DurableObject {
  async hit(): Promise<boolean> {
    const now = Date.now();
    const times = (await this.ctx.storage.get<number[]>('t')) ?? [];
    const r = allow(times, now);
    await this.ctx.storage.put('t', r.times);
    // 1時間たったら記録を消す
    await this.ctx.storage.setAlarm(now + WINDOW_MS);
    return r.ok;
  }
  override async alarm(): Promise<void> {
    await this.ctx.storage.deleteAll();
  }
}
