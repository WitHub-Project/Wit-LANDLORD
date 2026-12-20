// 書体ファイルを Google Fonts から取ってきて、apps/web/public/fonts/ に置く（DEC-030。計画 D-11「自前配信」）。
// 書体の中身は Google Fonts と同じ（Google が文字の範囲ごとに小分けにした woff2 を、そのまま使う）。
// GitHub Actions の「書体ファイルの取得」（.github/workflows/fonts.yml）から動かす。書体を入れ直したいときも、これを動かす。
// - apps/web/public/fonts.css: Google Fonts の CSS の url() を、このサイトの /fonts/ に書きかえたもの
//   （書体ファイルとはキャッシュの長さが違うので、/fonts/ の外に置く）
// - *.woff2: 文字の範囲ごとの書体ファイル。名前に Google の版と元の名前を入れるので、中身が変われば名前も変わる
// - OFL-*.txt: 書体のライセンス（SIL Open Font License。書体と一緒に置く決まり）
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const out = resolve(dirname(fileURLToPath(import.meta.url)), '../../apps/web/public/fonts');
// 読みこむ書体と太さ（DEC-029: Zen Kaku Gothic New は 500・700・900、見出しの Shippori Mincho は 700）
const CSS_URL =
  'https://fonts.googleapis.com/css2?family=Zen+Kaku+Gothic+New:wght@500;700;900&family=Shippori+Mincho:wght@700&display=swap';
const LICENSES = {
  'OFL-ZenKakuGothicNew.txt': 'https://raw.githubusercontent.com/google/fonts/main/ofl/zenkakugothicnew/OFL.txt',
  'OFL-ShipporiMincho.txt': 'https://raw.githubusercontent.com/google/fonts/main/ofl/shipporimincho/OFL.txt',
};
// woff2 と unicode-range を返してもらうため、今のブラウザの名前で頼む
const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

async function get(url, as) {
  const res = await fetch(url, { headers: { 'user-agent': UA } });
  if (!res.ok) throw new Error(`${url}: ${res.status}`);
  return as === 'text' ? res.text() : Buffer.from(await res.arrayBuffer());
}

const css = await get(CSS_URL, 'text');
const urls = [...new Set([...css.matchAll(/url\((https:\/\/fonts\.gstatic\.com\/[^)]+\.woff2)\)/g)].map((m) => m[1]))];
const faces = (css.match(/@font-face/g) ?? []).length;
if (urls.length < 50 || faces !== urls.length || !css.includes('unicode-range'))
  throw new Error(`思っていた CSS ではない（@font-face ${faces}、woff2 ${urls.length}）`);

// 前の書体ファイルを消してから置く（このフォルダには、このスクリプトが作るものだけを置く）
mkdirSync(out, { recursive: true });
for (const f of readdirSync(out)) if (/\.(woff2|css|txt)$/.test(f)) rmSync(resolve(out, f));
const cssFile = resolve(out, '..', 'fonts.css');

const names = new Map();
let bytes = 0;
for (const url of urls) {
  // 例: https://fonts.gstatic.com/s/zenkakugothicnew/v16/gNMVW2drQpDw0GjzrVNFf_valaDBcznOqsk4hVdl.0.woff2
  const m = url.match(/\/s\/([a-z0-9]+)\/(v\d+)\/([A-Za-z0-9_.-]+\.woff2)$/);
  if (!m) throw new Error(`名前が読めない: ${url}`);
  const name = `${m[1]}-${m[2]}-${m[3]}`;
  const buf = await get(url);
  writeFileSync(resolve(out, name), buf);
  names.set(url, name);
  bytes += buf.length;
}
let local = css;
for (const [url, name] of names) local = local.split(`url(${url})`).join(`url(/fonts/${name})`);
if (/fonts\.gstatic\.com/.test(local)) throw new Error('書きかえ残しがある');
writeFileSync(
  cssFile,
  `/* 書体（DEC-030）。tools/fonts/fetch-fonts.mjs が Google Fonts から作った。手で直さない */\n${local}`,
);
for (const [file, url] of Object.entries(LICENSES)) writeFileSync(resolve(out, file), await get(url, 'text'));
console.log(`@font-face ${faces}、woff2 ${urls.length} ファイル、${(bytes / 1024 / 1024).toFixed(2)} MiB`);
