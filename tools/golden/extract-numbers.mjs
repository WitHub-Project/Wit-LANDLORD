// 試作版（reference/prototype/index.html）の判断エンジンを node:vm で動かし、
// 見本8件と合成入力200件の計算結果を「数値のゴールデン」として書き出す。
// 試作版はネットワークも DOM も使わない部分（最初の <script>）だけを実行する。
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const html = readFileSync(resolve(root, 'reference/prototype/index.html'), 'utf8');
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
const engine = scripts[0];
if (!engine || !engine.includes('function calc(')) throw new Error('engine script not found');

const ctx = vm.createContext({});
vm.runInContext(
  `${engine}\n;globalThis.__api={norm,calc,judge,levers,margins,scen,irr,pay,taxRate,BG,BASE,SCN};`,
  ctx,
);
const api = ctx.__api;

// JSON にできない値（NaN・Infinity）を見逃さないよう、文字にして残す
const clean = (v) =>
  JSON.parse(
    JSON.stringify(v, (_k, x) => (typeof x === 'number' && !Number.isFinite(x) ? `__${String(x)}` : x)),
  );

const pickCalc = (r, full) => {
  const { Y, h, ...rest } = r;
  return { ...rest, h, ...(full ? { Y } : {}) };
};
const pickJudge = (j, full) => {
  const { r, s, w: _w, ...rest } = j;
  return { ...rest, r: pickCalc(r, full), s: pickCalc(s, full) };
};

function run(f, full) {
  const d = api.norm(f);
  const j = api.judge(d);
  const out = {
    input: f,
    norm: d,
    judge: pickJudge(j, full),
    good: pickCalc(api.calc(d, api.scen(d, 'good')), full),
    levers: api.levers(d),
    margins: api.margins(d),
  };
  return clean(out);
}

// 見本8件（試作版で部屋を選んだときと同じ組み立て方）
const samples = api.BG.map((b) => ({ id: b.id, ...run({ ...api.BASE, ...b.f, bg: b.id }, true) }));

// 合成入力（乱数は種つきで固定）
function mulberry32(a) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rnd = mulberry32(20261212);
const pick = (a) => a[Math.floor(rnd() * a.length)];
const between = (lo, hi, k = 1) => Math.round((lo + rnd() * (hi - lo)) * k) / k;
const maybe = (v, p = 0.15) => (rnd() < p ? '' : v);
const asText = (v) => (rnd() < 0.2 && v !== '' ? String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ',') : v);

const synthetic = [];
for (let i = 0; i < 200; i++) {
  const bg = pick(api.BG);
  const type = pick(['newUnit', 'usedUnit', 'newApt', 'usedApt', 'owned']);
  const unit = type.endsWith('Unit');
  const price = unit ? between(500, 4500) : between(1500, 15000);
  const rent = Math.round(price * between(0.003, 0.009, 10000) * 100) / 100;
  const f = {
    ...api.BASE,
    bg: bg.id,
    age: between(25, 70),
    income: maybe(between(250, 2500)),
    savings: between(100, 6000),
    living: maybe(between(12, 60)),
    goalCF: pick([0, 0, 1, 3, 5, 10]),
    maxLoss: pick([0, 1, 2, 3, 5]),
    goalRate: maybe(pick([2, 3, 4, 5])),
    hold: maybe(pick([3, 5, 7, 10, 15, 20, 30, 45])),
    retire: pick([60, 65, 70]),
    eventIn: pick(['', '', 3, 8, 15, 40]),
    eventCost: pick(['', 200, 800]),
    type,
    area: pick(['core', 'metro', 'city', 'local']),
    struct: pick(['wood', 'steel', 'rc']),
    builtAge: maybe(between(0, 50)),
    price: asText(maybe(price, 0.03)),
    fees: maybe(Math.round(price * 0.07), 0.5),
    extra: pick(['', 0, 100, 400]),
    rent: maybe(rent, 0.03),
    market: maybe(Math.round(rent * between(0.85, 1.05, 100) * 100) / 100, 0.4),
    vac: maybe(pick([0, 3, 6, 10, 20]), 0.3),
    opex: maybe(Math.round(rent * 12 * between(0.15, 0.3, 100)), 0.4),
    landPct: maybe(pick([30, 40, 50, 60]), 0.6),
    cap: maybe(pick([3.5, 4.5, 6]), 0.8),
    rentDrop: pick([0, 0.7, 1.5]),
    exitPrice: rnd() < 0.15 ? Math.round(price * between(0.6, 1.1, 100)) : '',
    equity: Math.round(price * pick([0, 0.05, 0.2, 0.5, 1.2])),
    rate: maybe(pick([0.8, 1.9, 2.9, 3.6, 4.9])),
    years: maybe(pick([10, 20, 25, 35, 45])),
    rateType: pick(['var', 'fixed']),
    otherDebt: pick([0, 0, 60, 150]),
    sublease: rnd() < 0.2,
  };
  synthetic.push(run(f, false));
}

// 下位の関数
const units = {
  irr: [
    [-100, 10, 10, 110],
    [-900, -57.5, -60, -62.5, -65, -67.5, -70, -72.5, 4],
    [-100, -10],
    [0, 0],
  ].map((cf) => ({ cf, irr: api.irr(cf) })),
  pay: [
    [1000, 3, 25],
    [1000, 0, 10],
    [0, 3, 25],
    [3350, 2.7, 40],
  ].map(([L, r, y]) => ({ L, rate: r, years: y, pay: api.pay(L, r, y) })),
  taxRate: [0, 100, 190, 300, 500, 640, 880, 1650, 2500, 5000].map((inc) => ({
    income: inc,
    rate: api.taxRate(inc),
  })),
};

const out = resolve(root, 'packages/core/test/golden/numbers.json');
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, JSON.stringify(clean({ samples, synthetic, units })) + '\n');
console.log(`wrote ${out}: ${samples.length} samples, ${synthetic.length} synthetic`);
