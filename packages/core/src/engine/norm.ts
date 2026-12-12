import type { BlueDeduction, Form, NumKey, Norm } from '../types';
import { CAP, CAPADD } from './constants';
import { num } from './util';

/** 空欄のときの値（設計書4章）。物件の種類で変わるものは norm の中で決める */
const DEFAULTS: [NumKey, number][] = [
  ['age', 40],
  ['income', 500],
  ['savings', 500],
  ['living', 25],
  ['otherDebt', 0],
  ['goalCF', 0],
  ['maxLoss', 1],
  ['goalRate', 3],
  ['hold', 10],
  ['retire', 65],
  ['eventIn', 0],
  ['eventCost', 0],
  ['price', 0],
  ['extra', 0],
  ['rent', 0],
  ['equity', 0],
  ['rate', 3],
  ['years', 25],
  ['vac', 6],
  ['rentDrop', 0.7],
  ['bizIncome', 0],
  ['corpIncome', 0],
];

/** 法人をつくる費用・維持する費用の目安（仮の値。D-07 で税理士の確認後に確定） */
export const CORP_SETUP_DEFAULT = 25;
export const CORP_COST_DEFAULT = 30;

const BLUE: readonly BlueDeduction[] = [0, 10, 65, 75];

/** 計算があふれないよう、数字の大きさに上限を設ける（1,000億円・試作版にはない。DEC-007） */
const MAX_ABS = 1e7;
const clampAbs = (x: number | null) => (x === null ? null : Math.max(-MAX_ABS, Math.min(MAX_ABS, x)));

/** 入力を数字にそろえ、空欄を目安で埋める。埋めた項目は guess に残す（試作版の norm と同じ） */
export function norm(f: Form): Norm {
  const g: Norm['guess'] = {};
  const type = f.type ?? 'usedUnit';
  const owned = type === 'owned';
  const isNew = type === 'newUnit' || type === 'newApt';
  const unit = type === 'newUnit' || type === 'usedUnit';
  const n: Partial<Record<NumKey, number>> = {};
  const set = (k: NumKey, def: number) => {
    const x = clampAbs(num(f[k]));
    if (x === null) {
      n[k] = def;
      g[k] = def;
    } else n[k] = x;
  };
  const v = (k: NumKey) => n[k] ?? 0;

  for (const [k, def] of DEFAULTS) set(k, def);
  set('builtAge', isNew ? 0 : 20);
  if (isNew) {
    n.builtAge = 0;
    delete g.builtAge;
  }
  set('fees', owned ? 0 : Math.round(v('price') * 0.07));
  set('market', +(v('rent') * (isNew ? 0.9 : 0.95)).toFixed(2));
  set('opex', +(v('rent') * 12 * (unit ? 0.25 : 0.22)).toFixed(1));
  set('landPct', unit ? 40 : 50);
  set('cap', +(CAP[f.area ?? 'metro'] + CAPADD[type] + (v('builtAge') > 30 ? 0.5 : 0)).toFixed(1));

  const buyer = f.buyer ?? 'salary';
  const corpNew = buyer === 'corp' && !!f.corpNew;
  // 法人の費用は、新しくつくるときだけ目安で補う（「まだ仮の判定です」の対象）
  if (corpNew) {
    set('corpSetup', CORP_SETUP_DEFAULT);
    set('corpCost', CORP_COST_DEFAULT);
  } else {
    n.corpSetup = num(f.corpSetup) ?? 0;
    n.corpCost = num(f.corpCost) ?? 0;
  }
  const blueRaw = num(f.blue ?? 65);
  const blue = BLUE.find((b) => b === blueRaw) ?? 65;

  const d = {
    ...f,
    ...(n as Record<Exclude<NumKey, 'exitPrice'>, number>),
    bg: f.bg ?? 'old',
    type,
    area: f.area ?? 'metro',
    struct: f.struct ?? 'wood',
    rateType: f.rateType ?? 'var',
    eventName: f.eventName ?? '',
    memo: f.memo ?? '',
    sublease: !!f.sublease,
    buyer,
    blue,
    bizScale: buyer === 'sole' && !!f.bizScale,
    corpNew,
    exitPrice: num(f.exitPrice),
    owned,
    isNew,
    unit,
    guess: g,
  } satisfies Norm;
  d.hold = Math.max(1, Math.min(40, Math.round(d.hold)));
  d.years = Math.max(1, Math.min(50, Math.round(d.years)));
  d.cap = Math.max(1, d.cap);
  // 金利は 0〜30%（試作版にはない上限。DEC-007）
  d.rate = Math.max(0, Math.min(30, d.rate));
  if (d.exitPrice !== null) d.exitPrice = clampAbs(d.exitPrice);
  return d;
}
