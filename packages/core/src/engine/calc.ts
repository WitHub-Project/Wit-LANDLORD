import type { CalcResult, Norm, ScenarioKey, ScenarioMods, YearRow } from '../types';
import type { TaxFactory } from '../tax/model';
import { defaultTax } from '../tax/default';
import { LEGAL, SALE_FEE, SCN } from './constants';
import { irr, pay } from './util';

export interface CalcOptions {
  /** 税の計算方式。省略時は名義ごとの新方式（設計書5章） */
  tax?: TaxFactory;
}

/** 償却年数（設計書5章） */
export function lifeOf(d: Pick<Norm, 'struct' | 'builtAge'>): number {
  const L = LEGAL[d.struct] ?? 22;
  return d.builtAge <= 0
    ? L
    : Math.max(2, Math.floor(d.builtAge >= L ? L * 0.2 : L - d.builtAge + d.builtAge * 0.2));
}

/** 1年目の指標と、年ごとの収支（設計書5章）。sc はシナリオ・試算の差しかえ */
export function calc(d: Norm, sc: ScenarioMods = {}, opt: CalcOptions = {}): CalcResult {
  const rentM = Math.min(d.rent, d.market) * (sc.rent ?? 1);
  const vac = Math.max(0, Math.min(100, d.vac * (sc.vacMul ?? 1) + (sc.vac ?? 0))) / 100;
  const rate = Math.max(0, d.rate + (sc.rate ?? 0));
  const drop = (d.rentDrop * (sc.drop ?? 1)) / 100;
  const cost = d.price + d.fees + d.extra;
  const need = d.owned ? d.fees + d.extra : cost;
  const cash = Math.max(0, Math.min(d.equity, need));
  const loan = Math.max(0, need - cash);
  const E = (d.owned ? d.price : 0) + cash;
  const ads = pay(loan, rate, d.years);
  const K = loan ? (ads / loan) * 100 : 0;
  const life = lifeOf(d);
  const bld = d.owned ? d.extra : d.price * (1 - d.landPct / 100) + d.extra;
  const land = d.owned ? 0 : d.landPct / 100;
  // 法人を新しくつくる場合の、実際に出ていく費用（手残り・耐久力・IRR にも入れる）
  const corpYearly = d.buyer === 'corp' && d.corpNew ? d.corpCost : 0;
  const corpFirst = d.buyer === 'corp' && d.corpNew ? d.corpSetup : 0;
  const tax = (opt.tax ?? defaultTax)(d);

  const noiAt = (t: number) => rentM * 12 * (1 - drop) ** (t - 1) * (1 - vac) - d.opex * 1.01 ** (t - 1);
  const T = Math.max(d.hold, d.years, 35) + 1;
  const Y: YearRow[] = [];
  let bal = loan;
  let cum = 0;
  let cumT = 0;
  let acc = 0;
  const mr = rate / 1200;
  const mp = ads / 12;
  for (let t = 1; t <= T; t++) {
    let it = 0;
    const on = t <= d.years && loan > 0;
    if (on)
      for (let m = 0; m < 12; m++) {
        const i = bal * mr;
        it += i;
        bal = Math.max(0, bal - (mp - i));
      }
    if (t >= d.years) bal = 0;
    const extraCost = corpYearly + (t === 1 ? corpFirst : 0);
    const noi = noiAt(t);
    const cf = noi - (on ? ads : 0) - extraCost;
    const dep = t <= life ? bld / life : 0;
    acc += dep;
    const tx = tax.annual({ t, noi, it, dep, land, extraCost });
    cum += cf;
    cumT += cf - tx;
    const capX = d.cap + 0.03 * t;
    let gross =
      d.exitPrice !== null && d.exitPrice > 0
        ? d.price + ((d.exitPrice - d.price) * t) / d.hold
        : Math.max(0, noiAt(t + 1)) / (capX / 100);
    if (d.owned && !d.exitPrice) gross = Math.max(gross, d.price * (1 - 0.01 * t));
    gross = Math.max(0, gross) * (sc.exit ?? 1);
    const net = gross * (1 - SALE_FEE) - bal;
    const gain = gross * (1 - SALE_FEE) - (cost - acc);
    const saleTax = tax.sale(t, gain);
    Y.push({
      t,
      noi,
      cf,
      it,
      dep,
      tax: tx,
      bal,
      cum,
      cumT,
      gross,
      net,
      total: cum + net - E,
      totalT: cumT + net - saleTax - E,
      saleTax,
    });
  }
  const y1 = Y[0]!;
  const h = Y[d.hold - 1]!;
  const flows = [-E, ...Y.slice(0, d.hold).map((y) => y.cf)];
  flows[d.hold] = flows[d.hold]! + h.net;
  const egi = rentM * 12 * (1 - vac);
  const noi = y1.noi;
  const gr = d.goalRate / 100;
  return {
    rentM,
    vac,
    rate,
    cost,
    need,
    cash,
    loan,
    E,
    ads,
    K,
    life,
    Y,
    h,
    egi,
    noi,
    cf: y1.cf,
    cfM: y1.cf / 12,
    adYield: d.price ? ((d.rent * 12) / d.price) * 100 : 0,
    gross: cost ? (egi / cost) * 100 : 0,
    fcr: cost ? (noi / cost) * 100 : 0,
    roi: cost ? ((noi - bld / life) / cost) * 100 : 0,
    ccr: E ? (y1.cf / E) * 100 : null,
    dscr: loan ? noi / ads : null,
    ltv: d.price ? (loan / d.price) * 100 : 0,
    fair: Math.max(0, noi) / (d.cap / 100),
    be: rentM ? 100 - ((ads + d.opex + corpYearly) / (rentM * 12)) * 100 : 0,
    irr: E > 0 ? irr(flows) : null,
    npv: flows.reduce((s, c, i) => s + c / (1 + gr) ** i, 0),
    tcr: d.price ? ((noi + y1.gross - d.price) / d.price) * 100 : 0,
    corpYearly,
    corpFirst,
  };
}

/** シナリオの差しかえ。固定金利なら「きびしければ」でも金利を変えない */
export function scen(d: Pick<Norm, 'rateType'>, k: ScenarioKey): ScenarioMods {
  return { ...SCN[k], ...(k === 'bad' && d.rateType === 'fixed' ? { rate: 0 } : {}) };
}
