// ビルド時の設定（DEC-003）。空なら、その機能は動かず、通信もしない。
// 公開版（Cloudflare）では、お問い合わせの送り先（DEC-017）と Google アナリティクスの測定 ID（DEC-031）だけを
// apps/web/.env.production で設定する。自前の解析の窓口と広告は設定しない（DEC-004・DEC-013）。

const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');

export const config = {
  /** 自前のアクセス解析の送り先（例: /collect）。空なら使わない */
  collectUrl: str(import.meta.env.VITE_COLLECT_URL),
  /** Google アナリティクスの測定 ID（G-…）。空なら送らない */
  gaId: str(import.meta.env.VITE_GA_ID),
  /** お問い合わせの送り先（Google Apps Script のウェブアプリ、または /contact）。空なら受け付けない */
  contactUrl: str(import.meta.env.VITE_CONTACT_URL),
  /** 広告用ページのオリジン（例: https://ads.example）。空なら広告を出さない */
  adOrigin: str(import.meta.env.VITE_AD_ORIGIN),
  /** 送信に失敗したときに示す窓口のメールアドレス（D-06） */
  contactEmail: str(import.meta.env.VITE_CONTACT_EMAIL),
  /** 返信の目安（営業日。D-06） */
  replyDays: str(import.meta.env.VITE_REPLY_DAYS) || '3',
};
