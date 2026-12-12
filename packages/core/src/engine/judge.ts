import type { CalcOptions } from './calc';
import type { JudgeResult, Norm, ScoreKey, Scores, Verdict } from '../types';
import { BGW } from './constants';
import { calc, scen } from './calc';
import { at, lerp } from './util';

/** 7項目の採点と判定（設計書6章。試作版の judge と同じ） */
export function judge(d: Norm, opt: CalcOptions = {}): JudgeResult {
  const r = calc(d, {}, opt);
  const s = calc(d, scen(d, 'bad'), opt);
  const p = BGW[d.bg] ?? BGW.old;
  const ml = Math.max(1, d.maxLoss);
  const left = d.savings - r.cash;
  const months = d.living ? left / d.living : 99;
  const ev = d.eventIn > 0 && d.eventCost > 0 ? left + at(r.Y, d.eventIn).cumT - d.eventCost : null;
  const ratio = d.price ? (d.price + (d.owned ? d.extra : 0)) / Math.max(1, r.fair) : 1;
  const over = r.loan > 0 && d.age + d.years > Math.max(75, d.retire + 5);
  const sc: Scores = {
    safe:
      r.dscr === null
        ? 100
        : lerp(r.dscr, [
            [0.8, 0],
            [1, 30],
            [p.bar - 0.15, 50],
            [p.bar, 75],
            [p.bar + 0.4, 100],
          ]),
    cash:
      r.cfM >= 0
        ? d.goalCF > 0
          ? lerp(r.cfM / d.goalCF, [
              [0, 50],
              [0.5, 70],
              [1, 100],
            ])
          : 100
        : lerp(r.cfM, [
            [-2 * ml, 0],
            [-ml, 25],
            [0, 50],
          ]),
    lev: r.loan
      ? lerp(r.fcr - r.rate, [
          [0, 10],
          [0.7, 45],
          [1.5, 72],
          [3, 100],
        ])
      : lerp(r.fcr, [
          [0, 0],
          [d.goalRate, 70],
          [d.goalRate + 1.5, 100],
        ]),
    price: lerp(ratio, [
      [1, 100],
      [1.1, 72],
      [1.25, 40],
      [1.5, 0],
    ]),
    exit:
      r.h.total < 0
        ? lerp(r.h.total / Math.max(1, r.E), [
            [-0.5, 0],
            [0, 35],
          ])
        : r.irr === null
          ? 50
          : lerp(r.irr, [
              [0, 38],
              [d.goalRate, 75],
              [d.goalRate + 4, 100],
            ]),
    stress: lerp(s.cfM, [
      [-3 * ml, 0],
      [-ml, 55],
      [0, 80],
      [2, 100],
    ]),
    home:
      left < 0
        ? 0
        : Math.max(
            0,
            lerp(months, [
              [0, 0],
              [3, 42],
              [6, 72],
              [12, 100],
            ]) -
              (ev !== null && ev < 0 ? 30 : 0) -
              (over ? 15 : 0),
          ),
  };
  let W = 0;
  let S = 0;
  for (const k of SCORE_KEYS) {
    W += p.w[k];
    S += sc[k] * p.w[k];
  }
  const score = Math.round(S / W);
  const stops: string[] = [];
  if (!(d.price > 0) || !(d.rent > 0)) stops.push('物件の価格か家賃が入っていません');
  if (left < 0) stops.push('貯金より多い頭金が必要な計画です');
  if (r.dscr !== null && r.dscr < 1) stops.push('家賃だけではローンを返しきれません');
  if (r.h.total < 0) stops.push(`${d.hold}年後に売ると、入れたお金を取り戻せません`);
  if (ratio > 1.3 && !d.owned) stops.push('家賃から見た価値より、かなり高い買値です');
  const bad = SCORE_KEYS.filter((k) => sc[k] < 45);
  const v: Verdict =
    stops.length || score < 48
      ? 'stop'
      : score >= 70 &&
          !bad.length &&
          (r.dscr === null || r.dscr >= p.bar) &&
          r.irr !== null &&
          r.irr >= d.goalRate
        ? 'go'
        : 'fix';
  return { v, score, sc, r, s, stops, bad, left, months, ev, ratio, bar: p.bar, over, w: p.w };
}

export const SCORE_KEYS: readonly ScoreKey[] = ['safe', 'cash', 'lev', 'price', 'exit', 'stress', 'home'];
