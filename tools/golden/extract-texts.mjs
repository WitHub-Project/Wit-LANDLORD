// 試作版をブラウザ（Playwright の Chromium）で開き、画面に出る文言を「文言のゴールデン」として書き出す。
// 端末内の保存（localStorage の ooya-v1）に入力を入れてから開くので、操作は画面の切りかえだけ。
import { chromium } from '@playwright/test';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const url = pathToFileURL(resolve(root, 'reference/prototype/index.html')).href;
const numbers = JSON.parse(readFileSync(resolve(root, 'packages/core/test/golden/numbers.json'), 'utf8'));

const MEMO_ALL =
  '営業の電話で節税になると言われた。サブリースで頭金なし。子どもの学費と実家の相続もある。転職したばかりで妻は反対。団信が保険がわり。リボもある。住宅ローンで買う話も。不安です。';
const cases = [
  ...numbers.samples.map((s, i) => ({
    id: s.id,
    f: { ...s.input, memo: i === 1 ? MEMO_ALL : i === 4 ? '税金が高いので節税したい。妻には内緒' : '' },
  })),
  ...numbers.synthetic.slice(0, 40).map((s, i) => ({ id: `syn${i}`, f: { ...s.input, memo: '' } })),
];

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1100, height: 900 } });
// 書体の取得は止める（オフラインでも同じ結果にする）
await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());

const texts = (sel) => page.$$eval(sel, (els) => els.map((e) => e.textContent.replace(/\s+/g, ' ').trim()));
const text = (sel) => page.$eval(sel, (e) => e.textContent.replace(/\s+/g, ' ').trim()).catch(() => null);

const out = [];
for (const c of cases) {
  await page.goto('about:blank');
  await page.goto(url + '#why');
  await page.evaluate((f) => {
    localStorage.setItem(
      'ooya-v1',
      JSON.stringify({ f, touched: { age: 1 }, saved: [], checks: {}, seen: 6 }),
    );
  }, c.f);
  const go = async (h) => {
    await page.evaluate((x) => (location.hash = x), h);
    await page.waitForTimeout(20);
  };
  await page.reload();
  const rec = { id: c.id, f: c.f };
  await go('you');
  rec.watchYou = await texts('#g-you li');
  await go('home');
  rec.watchHome = await texts('#g-home li');
  await go('money');
  rec.watchMoney = await texts('#g-money li');
  rec.loan = await texts('#loan td');
  await go('result');
  rec.stamp = await texts('.stamp span, .stamp small');
  rec.lead = await text('#verdict h2');
  rec.stops = await texts('#verdict ul li');
  rec.unsure = await text('#verdict p.sm');
  rec.flowTitle = await text('#verdict .blk h3');
  rec.flowKey = await texts('#verdict .key div');
  rec.heavy = await text('#detail .blk p.sub');
  rec.checks = await page.$$eval('#detail .ck', (els) =>
    els.map((e) => ({
      h3: e.querySelector('h3').textContent.trim(),
      val: e.querySelector('.val').textContent.trim(),
      p: e.querySelectorAll('p')[0].textContent.trim(),
      bar: e.querySelector('.bar').getAttribute('aria-label'),
    })),
  );
  rec.detailRows = await page.$$eval('#detail table.why tr', (els) =>
    els.map((e) => [...e.querySelectorAll('td')].map((td) => td.textContent.trim())),
  );
  rec.yearRows = await page.$$eval('#detail details:nth-of-type(2) tbody tr', (els) =>
    els.map((e) => [...e.querySelectorAll('td')].map((td) => td.textContent.trim())),
  );
  rec.scoring = await text('#detail details:nth-of-type(3) p');
  rec.story = {};
  await go('story');
  for (const s of ['good', 'base', 'bad']) {
    await page.click(`#seg [data-s="${s}"]`);
    rec.story[s] = {
      h: await text('#st-h'),
      sub: await text('#st-s'),
      seg: await text('#seg-n'),
      events: await page.$$eval('#tl li', (els) =>
        els.map((e) => ({
          yr: e.querySelector('.yr').firstChild.textContent.trim(),
          age: e.querySelector('.yr small').textContent.trim(),
          h3: e.querySelector('h3').textContent.trim(),
          p: e.querySelectorAll('p')[0].textContent.trim(),
          num: e.querySelector('p.num')?.textContent.trim() ?? '',
        })),
      ),
      endH: await text('#end h3'),
      endP: await text('#end p'),
      chart: await text('#chart-n'),
    };
  }
  await page.click('#seg [data-s="base"]');
  await go('advice');
  rec.adviceLead = await text('#adv > p.sub');
  rec.tips = await page.$$eval('#adv > ol.ad li', (els) =>
    els.map((e) => [e.querySelector('h3').textContent.trim(), e.querySelector('p').textContent.trim()]),
  );
  rec.memoTips = await page.$$eval('#adv .blk ol.ad li', (els) =>
    els.map((e) => [e.querySelector('h3').textContent.trim(), e.querySelector('p').textContent.trim()]),
  );
  // 「適正」のときの逆算の見出しは、試作版から文言を変えた（DEC-016）
  const h2 = await page.$$eval('#adv .blk h2', (els) => els.map((e) => e.textContent.trim()));
  rec.leverH = h2.map((h) =>
    h === 'どこまで悪くなっても、赤字にならないか' ? '赤字にならない、ボーダーラインは？' : h,
  );
  rec.lev = await page.$$eval('#adv .lev div', (els) =>
    els.map((e) => [
      e.firstChild.textContent.trim(),
      e.querySelector('b').textContent.trim(),
      e.querySelector('span').textContent.trim(),
    ]),
  );
  rec.levP = await page.$$eval('#adv .blk', (els) => {
    const b = els.find((e) => e.querySelector('h2')?.textContent.includes('適正」に届く'));
    return b ? [...b.querySelectorAll(':scope > p')].map((p) => p.textContent.trim()) : [];
  });
  rec.talk = await page.$$eval('#adv details', (els) =>
    els.map((e) => [
      e.querySelector('summary').textContent.trim(),
      e.querySelector('p').textContent.trim(),
      e.open,
    ]),
  );
  rec.checklist = await texts('#adv label.chk');
  rec.checkCount = await text('#cn');
  rec.consult = await page.$$eval('#adv .blk', (els) => {
    const b = els.find((e) => e.querySelector('h2')?.textContent.includes('相談先'));
    return [...b.querySelectorAll('p')].map((p) => p.textContent.trim());
  });
  out.push(rec);
}
await browser.close();
const file = resolve(root, 'packages/core/test/golden/texts.json');
writeFileSync(file, JSON.stringify(out) + '\n');
console.log(`wrote ${file}: ${out.length} cases`);
