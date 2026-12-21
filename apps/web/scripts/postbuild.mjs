// ビルド後に、HTML（index.html と、prerender.mjs が作った案内のページ）に埋め込まれたスクリプトとスタイルの SHA-256 を計算し、
// Content-Security-Policy を meta として書き込む（ヘッダーを付けられない配信先でも効くように。DEC-004）。
// Cloudflare で配るときは、同じ内容（meta では使えない frame-ancestors も含む）を _headers で付ける（DEC-013）。
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEnv } from 'vite';
import { buildCsp } from './csp.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const dist = resolve(here, '..', process.env.OUT_DIR || 'dist');
const files = readdirSync(dist).filter((f) => f.endsWith('.html'));
if (!files.includes('index.html')) throw new Error('index.html がない');
if (!existsSync(resolve(dist, 'fonts.css'))) throw new Error('書体の fonts.css がない（DEC-030）');
const pages = Object.fromEntries(files.map((f) => [f, readFileSync(resolve(dist, f), 'utf8')]));
const env = { ...loadEnv('production', resolve(here, '..'), 'VITE_'), ...Object.fromEntries(Object.entries(process.env).filter(([k]) => k.startsWith('VITE_'))) };

const sha = (s) => `'sha256-${createHash('sha256').update(s, 'utf8').digest('base64')}'`;
const scriptHashes = new Set();
const styleHashes = new Set();
for (const [f, html] of Object.entries(pages)) {
  const scripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)];
  const styles = [...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/g)];
  if (scripts.some((m) => /\bsrc=/.test(m[0])))
    throw new Error(`${f}: 外部ファイルのスクリプトがある（単一ファイルにまとまっていない）`);
  if (/\son[a-z]+=/i.test(html.replace(/<script[\s\S]*?<\/script>/g, '')))
    throw new Error(`${f}: インラインのイベント属性がある`);
  if (/\sstyle="/.test(html.replace(/<noscript>[\s\S]*?<\/noscript>/g, '')))
    throw new Error(`${f}: style 属性がある（CSP で止まる）`);
  // 書体の CSS は埋めこまずに読む（埋めこむと、どの HTML も 400KB あまり重くなる。DEC-030）
  if (/@font-face/.test(html) || !/<link rel="stylesheet" href="(\.)?\/fonts\.css"/.test(html))
    throw new Error(`${f}: 書体の CSS（/fonts.css）の読み込みが思っていた形ではない`);
  for (const m of scripts) scriptHashes.add(sha(m[1]));
  for (const m of styles) styleHashes.add(sha(m[1]));
}

// どの HTML も同じ CSP にする（_headers は全ページ共通なので、全ページのハッシュを合わせる）
const csp = buildCsp({
  scriptHashes: [...scriptHashes],
  styleHashes: [...styleHashes],
  collectUrl: env.VITE_COLLECT_URL,
  contactUrl: env.VITE_CONTACT_URL,
  adOrigin: env.VITE_AD_ORIGIN,
  gaId: env.VITE_GA_ID,
});
const meta = `<meta http-equiv="Content-Security-Policy" content="${csp.meta}">`;
for (const [f, html] of Object.entries(pages)) {
  const out = html.replace(/<meta charset="utf-8"\s*\/?>/, (m) => `${m}\n    ${meta}`);
  if (!out.includes(meta)) throw new Error(`${f}: CSP を書き込めなかった`);
  writeFileSync(resolve(dist, f), out);
  console.log(`${f}: ${(Buffer.byteLength(out) / 1024).toFixed(1)} KiB`);
}

// HTML は毎回確かめさせる。Cloudflare は index.html を「/」、guide.html を「/guide」で配るので、両方に付ける
const noCache = files.flatMap((f) => {
  const name = f.replace(/\.html$/, '');
  const path = name === 'index' ? '/' : `/${name}`;
  return [path, '  Cache-Control: no-cache', `/${f}`, '  Cache-Control: no-cache'];
});
// 写真とロゴなどの画像は、ファイル名にハッシュがないので長くは持たせないが、1日はそのまま使わせ、
// そのあと1週間は古いものを出しながら裏で確かめさせる（再訪問のたびに確かめる往復を減らす。DEC-029）。
// 中身を替えるときに、すぐ反映したい画像はファイル名を変える
const images = ['/hero/*', '/logo.png', '/ogp.png', '/favicon.png', '/apple-touch-icon.png'].flatMap((p) => [
  p,
  '  Cache-Control: public, max-age=86400, stale-while-revalidate=604800',
]);
// 書体（DEC-030）: /fonts/ の書体ファイルは、名前に Google の版と元の名前が入り、中身が変われば名前も変わるので長く持たせる。
// どの書体ファイルを使うかを書いた fonts.css は、画像と同じ1日にする
const fonts = [
  '/fonts/*',
  '  Cache-Control: public, max-age=31536000, immutable',
  '/fonts.css',
  '  Cache-Control: public, max-age=86400, stale-while-revalidate=604800',
];
const headers = [
  '/*',
  `  Content-Security-Policy: ${csp.header}`,
  '  Strict-Transport-Security: max-age=31536000; includeSubDomains',
  '  X-Content-Type-Options: nosniff',
  '  Referrer-Policy: strict-origin',
  '  Cross-Origin-Opener-Policy: same-origin',
  '  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()',
  ...noCache,
  ...images,
  ...fonts,
  '',
].join('\n');
writeFileSync(resolve(dist, '_headers'), headers);
console.log(`CSP: ${csp.meta}`);
