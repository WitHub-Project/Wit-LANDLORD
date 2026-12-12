import type { Norm } from '../types';

/** 1年分の、物件の税務上のもうけ（RE）の材料 */
export interface TaxYearInput {
  /** 何年目か（1始まり） */
  t: number;
  noi: number;
  /** その年の利息 */
  it: number;
  /** 減価償却 */
  dep: number;
  /** 土地の割合（0〜1）。土地を買うための利息にあたる赤字は通算しない */
  land: number;
  /** 法人の維持費・設立費など、実際に出ていく費用（その年） */
  extraCost: number;
}

/** 名義ごとの税の計算。calc の1回の実行につき1つ作る（繰越しの状態を持つため） */
export interface TaxModel {
  /** その年の物件の税（物件を買った場合と買わない場合の差）。年の順に1回ずつ呼ぶ */
  annual(y: TaxYearInput): number;
  /** その年に売った場合に増える税。gain は「売った手取り − 帳簿上の価額」。annual の直後に呼ぶ */
  sale(t: number, gain: number): number;
}

export type TaxFactory = (d: Norm) => TaxModel;
