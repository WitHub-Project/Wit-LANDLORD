// ビルドのあとに、本文を入れた HTML を作る（DEC-019。計画 B-07）。
// - dist/index.html: 背景の画面（#why）の本文を入れる。
// - dist/<ページ>.html: 案内のページ（/guide など）。題名・説明・canonical・OGP・構造化データをページごとに直す。
//   Cloudflare は dist/guide.html を「/guide」で配る（Static Assets の html_handling の既定）。
// 画面の部品は Vite で読みこんで、preact-render-to-string で文字列にする。
// このあとに postbuild.mjs が、すべての HTML に CSP を書きこむ。
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

process.env.NODE_ENV = 'production';
const web = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = resolve(web, process.env.OUT_DIR || 'dist');
const template = readFileSync(resolve(dist, 'index.html'), 'utf8');

const vite = await createServer({
  root: web,
  mode: 'production',
  logLevel: 'warn',
  server: { middlewareMode: true, hmr: false },
  appType: 'custom',
});

const attr = (s) =>
  s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** 決まった場所を1か所だけ置きかえる。見つからなければビルドを止める */
function swap(html, re, to, what) {
  const n = [...html.matchAll(new RegExp(re.source, re.flags.includes('g') ? re.flags : re.flags + 'g'))]
    .length;
  if (n !== 1) throw new Error(`prerender: ${what} が ${n} か所ある（1か所のはず）`);
  return html.replace(re, to);
}

/** 本文を入れる。style 属性は CSP で止まるので外す（画面を開けば main.tsx が描き直す） */
const withBody = (html, body) =>
  swap(
    html,
    /<div id="app"><\/div>/,
    () => `<div id="app">${body.replace(/\sstyle="[^"]*"/g, '')}</div>`,
    '#app',
  );

try {
  const m = await vite.ssrLoadModule('/src/prerender.tsx');

  // ホーム（背景の画面）
  // いちばん大きく出る写真（DEC-025）を、本文やスクリプトより先に読みはじめるよう、head の早いところで先読みする（DEC-029）。
  // 値は img と同じ（同じ値でないと、先読みした写真が使われずに2回読む）
  const preload =
    `<link rel="preload" as="image" href="${attr(m.HERO_SRC)}" imagesrcset="${attr(m.HERO_SRCSET)}"` +
    ` imagesizes="${attr(m.HERO_SIZES)}" fetchpriority="high" />`;
  let home = swap(
    template,
    /<link rel="canonical" href="[^"]*"\s*\/?>/,
    (c) => `${c}\n    ${preload}`,
    'canonical',
  );
  home = withBody(home, m.renderRoute({ step: 0, page: null }));
  writeFileSync(resolve(dist, 'index.html'), home);
  console.log('prerender: index.html');

  for (const page of m.PAGES) {
    const title = m.headTitle(page);
    const url = `${m.SITE_URL}/${page}`;
    const desc = m.PAGE_DESCRIPTIONS[page];
    const crumbs = {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: m.SITE_NAME, item: `${m.SITE_URL}/` },
        { '@type': 'ListItem', position: 2, name: m.PAGE_TITLES[page], item: url },
      ],
    };
    // 更新日のあるページは、ページそのものの説明と更新日も書く（DEC-032）。「計算でわかること」は記事（Article）にする（DEC-033）
    const date = m.PAGE_DATES[page];
    const { '@context': context, ...crumbList } = crumbs;
    const site = {
      '@type': 'WebSite',
      '@id': `${m.SITE_URL}/#website`,
      name: m.SITE_NAME,
      url: `${m.SITE_URL}/`,
    };
    const org = { '@type': 'Organization', name: 'Wit LANDLORD', url: `${m.SITE_URL}/` };
    const article = m.READS.includes(page)
      ? {
          headline: m.PAGE_TITLES[page],
          datePublished: m.READ_PUBLISHED,
          image: `${m.SITE_URL}/ogp.png`,
          author: org,
          publisher: org,
        }
      : null;
    const ld = date
      ? {
          '@context': context,
          '@graph': [
            {
              '@type': article ? 'Article' : 'WebPage',
              '@id': url,
              url,
              name: m.PAGE_TITLES[page],
              description: desc,
              inLanguage: 'ja',
              dateModified: date,
              isPartOf: site,
              ...article,
            },
            crumbList,
          ],
        }
      : crumbs;
    let html = template;
    html = swap(html, /<title>[^<]*<\/title>/, () => `<title>${attr(title)}</title>`, 'title');
    const robots = m.NOINDEX_PAGES.includes(page) ? '\n    <meta name="robots" content="noindex" />' : '';
    html = swap(
      html,
      /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/,
      () => `<meta name="description" content="${attr(desc)}" />${robots}`,
      'description',
    );
    html = swap(
      html,
      /<link rel="canonical" href="[^"]*"\s*\/?>/,
      () => `<link rel="canonical" href="${url}" />`,
      'canonical',
    );
    html = swap(
      html,
      /<meta property="og:url" content="[^"]*"\s*\/?>/,
      () => `<meta property="og:url" content="${url}" />`,
      'og:url',
    );
    html = swap(
      html,
      /<meta property="og:title" content="[^"]*"\s*\/?>/,
      () => `<meta property="og:title" content="${attr(title)}" />`,
      'og:title',
    );
    html = swap(
      html,
      /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/,
      () => `<meta property="og:description" content="${attr(desc)}" />`,
      'og:description',
    );
    // ホームの構造化データ（WebSite・WebApplication）は、ページではパンくずに置きかえる
    html = swap(
      html,
      /<script type="application\/ld\+json">[\s\S]*?<\/script>/,
      () => `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>`,
      'JSON-LD',
    );
    html = withBody(html, m.renderRoute({ step: -1, page }));
    writeFileSync(resolve(dist, `${page}.html`), html);
    console.log(`prerender: ${page}.html`);
  }
} finally {
  await vite.close();
}
