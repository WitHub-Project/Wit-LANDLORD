import type { Area, BgId, PropType, ScenarioKey, ScenarioMods, Scores, Struct } from '../types';

/** 法定耐用年数（年） */
export const LEGAL: Record<Struct, number> = { wood: 22, steel: 34, rc: 47 };

/** 地域ごとの期待利回り（%）。日本不動産研究所 第55回不動産投資家調査を参考にした目安 */
export const CAP: Record<Area, number> = { core: 3.6, metro: 4.3, city: 5.0, local: 6.5 };

/** 物件の種類による期待利回りの上乗せ（ポイント） */
export const CAPADD: Record<PropType, number> = {
  newUnit: 0,
  usedUnit: 0.3,
  newApt: 0.4,
  usedApt: 0.8,
  owned: 0.8,
};

/** 背景ごとの「重く見る点」と、返済のゆとり（DSCR）の合格ライン（設計書6章） */
export const BGW: Record<BgId, { w: Scores; bar: number }> = {
  old: { w: { safe: 3, cash: 2, lev: 1, price: 2, exit: 2, stress: 3, home: 3 }, bar: 1.35 },
  sales: { w: { safe: 3, cash: 3, lev: 1, price: 3, exit: 3, stress: 2, home: 2 }, bar: 1.3 },
  small: { w: { safe: 2, cash: 2, lev: 1, price: 2, exit: 2, stress: 2, home: 3 }, bar: 1.25 },
  grow: { w: { safe: 2, cash: 2, lev: 3, price: 2, exit: 3, stress: 2, home: 2 }, bar: 1.2 },
  tax: { w: { safe: 2, cash: 2, lev: 1, price: 3, exit: 3, stress: 2, home: 2 }, bar: 1.2 },
  move: { w: { safe: 3, cash: 3, lev: 1, price: 2, exit: 2, stress: 2, home: 3 }, bar: 1.3 },
  akiya: { w: { safe: 2, cash: 2, lev: 1, price: 3, exit: 2, stress: 2, home: 2 }, bar: 1.25 },
  heir: { w: { safe: 3, cash: 1, lev: 1, price: 3, exit: 2, stress: 3, home: 2 }, bar: 1.35 },
};

/** 3つの未来（設計書5章「3つの未来」） */
export const SCN: Record<ScenarioKey, ScenarioMods> = {
  good: { drop: 0.3, vacMul: 0.6 },
  base: {},
  bad: { rent: 0.9, vac: 10, rate: 1.5, exit: 0.85 },
};

/** 売るときの手数料（売れる値段に対する割合） */
export const SALE_FEE = 0.04;
