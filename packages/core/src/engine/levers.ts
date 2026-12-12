import type { CalcOptions } from './calc';
import type { Norm } from '../types';
import { calc } from './calc';
import { judge } from './judge';

export interface Levers {
  price?: number;
  equity?: number;
  rate?: number;
  years?: number;
  rent?: number;
  combo?: { price: number; fees: number; equity: number };
}

/** 1つだけ変えて「適正」に届く値を探す（設計書6章「逆算」。試作版の levers と同じ） */
export function levers(d: Norm, opt: CalcOptions = {}): Levers {
  const ok = (c: Partial<Norm>) => judge({ ...d, ...c }, opt).v === 'go';
  const out: Levers = {};
  let i: number;
  if (!d.owned)
    for (i = 1; i <= 50; i++) {
      const p = d.price * (1 - i / 100);
      if (ok({ price: p, fees: d.fees * (1 - i / 100) })) {
        out.price = p;
        break;
      }
    }
  const base = calc(d, {}, opt);
  const need = base.need;
  for (i = 1; i <= 100; i++) {
    const e = d.equity + ((need - d.equity) * i) / 100;
    if (e > d.savings) break;
    if (ok({ equity: e })) {
      out.equity = e;
      break;
    }
  }
  if (base.loan > 0) {
    for (i = 1; d.rate - i * 0.1 >= 2; i++)
      if (ok({ rate: d.rate - i * 0.1 })) {
        out.rate = d.rate - i * 0.1;
        break;
      }
    for (i = d.years + 1; i <= 35 && d.age + i <= 80; i++)
      if (ok({ years: i })) {
        out.years = i;
        break;
      }
  }
  for (i = 1; i <= 60; i++) {
    const m = Math.min(d.rent, d.market) * (1 + i / 100);
    if (ok({ market: m, rent: Math.max(m, d.rent) })) {
      out.rent = m;
      break;
    }
  }
  if (!Object.keys(out).length && !d.owned) {
    const e = Math.max(d.equity, d.savings - 6 * d.living);
    for (i = 1; i <= 60; i++) {
      const c = { price: d.price * (1 - i / 100), fees: d.fees * (1 - i / 100), equity: e };
      if (ok(c)) {
        out.combo = c;
        break;
      }
    }
  }
  return out;
}

export interface Margins {
  rent: number | null;
  rate: number | null;
  vac: number | null;
}

/** 「適正」のとき、1年目が赤字になる点（設計書6章「逆算」。試作版の margins と同じ） */
export function margins(d: Norm, opt: CalcOptions = {}): Margins {
  const f = (k: 'rent' | 'rate' | 'vac', step: number, max: number) => {
    let x = 0;
    while (x < max) {
      const c = k === 'rent' ? calc(d, { rent: 1 - x / 100 }, opt) : calc(d, { [k]: x }, opt);
      if (c.cf < 0) return x;
      x += step;
    }
    return null;
  };
  return {
    rent: f('rent', 0.5, 90),
    rate: calc(d, {}, opt).loan ? f('rate', 0.05, 12) : null,
    vac: f('vac', 0.5, 95),
  };
}
