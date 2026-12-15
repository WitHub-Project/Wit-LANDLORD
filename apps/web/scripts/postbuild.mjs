// ビルド後に、index.html に埋め込まれたスクリプトとスタイルの SHA-256 を計算し、
// Content-Security-Policy を meta として書き込む（ヘッダーを付けられない配信先でも効くように。DEC-004）。
// Cloudflare で配るときは、同じ内容（meta では使えない frame-ancestors も含む）を _headers で付ける（DEC-013）。
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEnv } from 'vite';
import { buildCsp } from './csp.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const dist = resolve(here, '..', process.env.OUT_DIR || 'dist');
const file = resolve(dist, 'index.html');
let html = readFileSync(file, 'utf8');
const env = { ...loadEnv('production', resolve(here, '..'), 'VITE_'), ...Object.fromEntries(Object.entries(process.env).filter(([k]) => k.startsWith('VITE_'))) };

const sha = (s) => `'sha256-${createHash('sha256').update(s, 'utf8').digest('base64')}'`;
const scripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)];
const styles = [...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/g)];
if (scripts.some((m) => /\bsrc=/.test(m[0])))
  throw new Error('外部ファイルのスクリプトがある（単一ファイルにまとまっていない）');
if (/\son[a-z]+=/i.test(html.replace(/<script[\s\S]*?<\/script>/g, '')))
  throw new Error('インラインのイベント属性がある');
if (/\sstyle="/.test(html.replace(/<noscript>[\s\S]*?<\/noscript>/g, '')))
  throw new Error('style 属性がある（CSP で止まる）');

const csp = buildCsp({
  scriptHashes: scripts.map((m) => sha(m[1])),
  styleHashes: styles.map((m) => sha(m[1])),
  collectUrl: env.VITE_COLLECT_URL,
  contactUrl: env.VITE_CONTACT_URL,
  adOrigin: env.VITE_AD_ORIGIN,
});
const meta = `<meta http-equiv="Content-Security-Policy" content="${csp.meta}">`;
html = html.replace(/<meta charset="utf-8"\s*\/?>/, (m) => `${m}\n    ${meta}`);
if (!html.includes(meta)) throw new Error('CSP を書き込めなかった');
writeFileSync(file, html);

const headers = [
  '/*',
  `  Content-Security-Policy: ${csp.header}`,
  '  Strict-Transport-Security: max-age=31536000; includeSubDomains',
  '  X-Content-Type-Options: nosniff',
  '  Referrer-Policy: strict-origin',
  '  Cross-Origin-Opener-Policy: same-origin',
  '  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()',
  // Cloudflare では index.html を「/」で配るので、両方に付ける
  '/',
  '  Cache-Control: no-cache',
  '/index.html',
  '  Cache-Control: no-cache',
  '',
].join('\n');
writeFileSync(resolve(dist, '_headers'), headers);
console.log(`CSP: ${csp.meta}`);
console.log(`index.html: ${(Buffer.byteLength(html) / 1024).toFixed(1)} KiB`);
