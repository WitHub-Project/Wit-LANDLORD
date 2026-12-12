// CSP の組み立て（設計書8章「送信を止める仕組み」、計画 3.4）。
// 送り先が設定されていない機能は、その送り先を許さない（DEC-003）。

const originOf = (u) => {
  if (!u) return null;
  if (u.startsWith('/')) return "'self'";
  const x = new URL(u);
  if (x.protocol !== 'https:') throw new Error(`https ではない送り先: ${u}`);
  return x.origin;
};

export function buildCsp({ scriptHashes, styleHashes, collectUrl, contactUrl, adOrigin }) {
  const connect = [...new Set([originOf(collectUrl), originOf(contactUrl)].filter(Boolean))];
  const frame = adOrigin ? [originOf(adOrigin)] : [];
  const common = [
    "default-src 'none'",
    `script-src ${scriptHashes.join(' ')}`,
    `style-src ${styleHashes.join(' ')} https://fonts.googleapis.com`,
    'font-src https://fonts.gstatic.com',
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
