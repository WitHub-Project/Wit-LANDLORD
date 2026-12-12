// Cloudflare Worker の入口。まだデプロイしていない（GitHub Pages 版は送り先を持たない。DEC-004）
import { EmailMessage } from 'cloudflare:email';
import type { ContactInput } from '@ooya/schema';
import { handle } from './app';
import { buildMail } from './mail';
import type { RateLimiter } from './limiter';

export { RateLimiter } from './limiter';

export interface Env {
  ALLOWED_ORIGIN: string;
  /** 解析サービスの受け口（未設定なら捨てる） */
  ANALYTICS_URL?: string;
  /** 秘密の値は wrangler secret で入れる（リポジトリには書かない） */
  IP_HASH_KEY: string;
  MAIL_FROM: string;
  MAIL_TO: string;
  MAILER: SendEmail;
  LIMITER: DurableObjectNamespace<RateLimiter>;
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    return handle(req, {
      allowedOrigin: env.ALLOWED_ORIGIN,
      hashKey: env.IP_HASH_KEY,
      random: (n) => crypto.getRandomValues(new Uint8Array(n)),
      async forward(ev) {
        if (!env.ANALYTICS_URL) return;
        await fetch(env.ANALYTICS_URL, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(ev),
        });
      },
      async sendMail(input: ContactInput, receipt: string) {
        const raw = buildMail(input, receipt, { from: env.MAIL_FROM, to: env.MAIL_TO });
        await env.MAILER.send(new EmailMessage(env.MAIL_FROM, env.MAIL_TO, raw));
      },
      async hit(key) {
        return env.LIMITER.get(env.LIMITER.idFromName(key)).hit();
      },
    });
  },
} satisfies ExportedHandler<Env>;
