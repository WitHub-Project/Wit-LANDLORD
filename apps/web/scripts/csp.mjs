// CSP の組み立て（設計書8章「送信を止める仕組み」、計画 3.4）。
// 送り先が設定されていない機能は、その送り先を許さない（DEC-003）。

const originOf = (u) => {
  if (!u) return null;
  if (u.startsWith('/')) return "'self'";
  const x = new URL(u);
  if (x.protocol !== 'https:') throw new Error(`https ではない送り先: ${u}`);
  return x.origin;
};

// 送り先が応答をほかのオリジンへ転送するとき、その転送先も許す。
// Google Apps Script のウェブアプリは、POST の応答を script.googleusercontent.com へ転送する（DEC-017）。
const REDIRECTS = { 'https://script.google.com': ['https://script.googleusercontent.com'] };

export function buildCsp({ scriptHashes, styleHashes, collectUrl, contactUrl, adOrigin, gaId }) {
  // Google アナリティクスは送り先だけを許す。Google のスクリプト（gtag.js）は許さない（DEC-031）
  const ga = gaId ? 'https://www.google-analytics.com' : null;
  const origins = [originOf(collectUrl), originOf(contactUrl), ga].filter(Boolean);
  const connect = [...new Set(origins.flatMap((o) => [o, ...(REDIRECTS[o] ?? [])]))];
  const frame = adOrigin ? [originOf(adOrigin)] : [];
  const common = [
    "default-src 'none'",
    `script-src ${scriptHashes.join(' ')}`,
    // 書体はこのサイトの /fonts/ から配る（DEC-030）
    `style-src 'self' ${styleHashes.join(' ')}`,
    "font-src 'self'",
    "img-src 'self' data:",
    `connect-src ${connect.length ? connect.join(' ') : "'none'"}`,
    `frame-src ${frame.length ? frame.join(' ') : "'none'"}`,
    "form-action 'self'",
    "base-uri 'none'",
    "object-src 'none'",
    "require-trusted-types-for 'script'",
    "trusted-types 'none'",
    'upgrade-insecure-requests',
  ];
  return {
    // meta では frame-ancestors が使えない（DEC-004）
    meta: common.join('; '),
    header: [...common, "frame-ancestors 'none'"].join('; '),
  };
}
