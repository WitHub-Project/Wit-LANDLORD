// E2E 用の小さな静的サーバー: node e2e/serve.mjs <フォルダ> <ポート>
import { createReadStream, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve } from 'node:path';

const root = resolve(process.argv[2] ?? 'apps/web/dist');
const port = Number(process.argv[3] ?? 4173);
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname);
  let file = join(root, normalize(path === '/' ? '/index.html' : path));
  if (!file.startsWith(root)) return res.writeHead(403).end();
  // Cloudflare と同じく、「/guide」で guide.html を配る（DEC-019）
  const isFile = (f) => {
    try {
      return statSync(f).isFile();
    } catch {
      return false;
    }
  };
  if (!isFile(file) && !extname(file) && isFile(`${file}.html`)) file = `${file}.html`;
  if (!isFile(file)) return res.writeHead(404).end();
  if (extname(file) === '.html') {
    // http で配るテストでは、WebKit が「#」の移動まで https に変えてしまうので、この1語だけ外す（本番は https）
    const html = readFileSync(file, 'utf8').replace('; upgrade-insecure-requests', '');
    return res.writeHead(200, { 'content-type': TYPES['.html'], 'cache-control': 'no-store' }).end(html);
  }
  res.writeHead(200, {
    'content-type': TYPES[extname(file)] ?? 'application/octet-stream',
    'cache-control': 'no-store',
  });
  createReadStream(file).pipe(res);
}).listen(port, '127.0.0.1');
