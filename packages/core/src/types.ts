// 入力と計算結果の型。金額はすべて万円、金利・利回りは %、期間は年（設計書4章）

export type PropType = 'newUnit' | 'usedUnit' | 'newApt' | 'usedApt' | 'owned';
export type Area = 'core' | 'metro' | 'city' | 'local';
export type Struct = 'wood' | 'steel' | 'rc';
export type BgId = 'old' | 'sales' | 'small' | 'grow' | 'tax' | 'move' | 'akiya' | 'heir';
export type RateType = 'var' | 'fixed';
/** 買う名義: 給与所得の個人・個人事業主・法人（設計書4章「買う名義と税」） */
export type Buyer = 'salary' | 'sole' | 'corp';
/** 青色申告の特別控除（万円）。75 は 2027年分から */
export type BlueDeduction = 0 | 10 | 65 | 75;
export type Verdict = 'go' | 'fix' | 'stop';
export type ScenarioKey = 'good' | 'base' | 'bad';
export type ScoreKey = 'safe' | 'cash' | 'lev' | 'price' | 'exit' | 'stress' | 'home';

/** 数字として受け取る欄（入力は文字のまま。norm で数字にする） */
export const NUM_KEYS = [
  'age',
  'income',
  'savings',
  'living',
  'otherDebt',
  'goalCF',
  'maxLoss',
  'goalRate',
  'hold',
  'retire',
  'eventIn',
  'eventCost',
  'price',
  'extra',
  'rent',
  'equity',
  'rate',
  'years',
  'vac',
  'rentDrop',
  'builtAge',
  'fees',
  'market',
  'opex',
  'landPct',
  'cap',
  'exitPrice',
  'bizIncome',
  'corpIncome',
  'corpSetup',
  'corpCost',
] as const;
export type NumKey = (typeof NUM_KEYS)[number];

export type RawNum = string | number | null | undefined;

/** 画面の入力欄の値そのもの（localStorage の f） */
export type Form = Partial<Record<NumKey, RawNum>> & {
  bg?: BgId;
  memo?: string;
  type?: PropType;
  area?: Area;
  struct?: Struct;
  rateType?: RateType;
  eventName?: string;
  sublease?: boolean;
  buyer?: Buyer;
  blue?: BlueDeduction | string;
  bizScale?: boolean;
  corpNew?: boolean;
  /** 1年目の暦年（税の設定表 TAXP を選ぶ）。画面が今日の年を入れる。省略時は 2026 */
  startYear?: number;
};

/** norm のあと。数字の欄はすべて数（exitPrice だけは空欄なら null） */
export type Norm = Omit<Form, NumKey | 'blue'> &
  Record<Exclude<NumKey, 'exitPrice'>, number> & {
    exitPrice: number | null;
    bg: BgId;
    type: PropType;
    area: Area;
    struct: Struct;
    rateType: RateType;
    eventName: string;
    memo: string;
    sublease: boolean;
    buyer: Buyer;
    blue: BlueDeduction;
    bizScale: boolean;
    corpNew: boolean;
    owned: boolean;
    isNew: boolean;
    unit: boolean;
    /** 空欄を目安で補った項目と、その値 */
    guess: Partial<Record<NumKey, number>>;
  };

/** つまみ・シナリオで一時的に差しかえる倍率や加算 */
export interface ScenarioMods {
  rent?: number;
  vacMul?: number;
  vac?: number;
  rate?: number;
  drop?: number;
  exit?: number;
}

export interface YearRow {
  t: number;
  noi: number;
  /** 税引前キャッシュ・フロー（法人の維持費などを含む） */
  cf: number;
  it: number;
  dep: number;
  tax: number;
  bal: number;
  cum: number;
  cumT: number;
  gross: number;
  net: number;
  total: number;
  totalT: number;
  /** 売った場合の税（その年に売ったとき） */
  saleTax: number;
}

export interface CalcResult {
  rentM: number;
  vac: number;
  rate: number;
  cost: number;
  need: number;
  cash: number;
  loan: number;
  E: number;
  ads: number;
  K: number;
  life: number;
  Y: YearRow[];
  h: YearRow;
  egi: number;
  noi: number;
  cf: number;
  cfM: number;
  adYield: number;
  gross: number;
  fcr: number;
  roi: number;
  ccr: number | null;
  dscr: number | null;
  ltv: number;
  fair: number;
  be: number;
  irr: number | null;
  npv: number;
  tcr: number;
  /** 法人の維持費（年）。法人を新しくつくる場合だけ。それ以外は 0 */
  corpYearly: number;
  /** 法人をつくる費用（1年目だけ）。法人を新しくつくる場合だけ。それ以外は 0 */
  corpFirst: number;
}

export type Scores = Record<ScoreKey, number>;

export interface JudgeResult {
  v: Verdict;
  score: number;
  sc: Scores;
  r: CalcResult;
  s: CalcResult;
  stops: string[];
  bad: ScoreKey[];
  left: number;
  months: number;
  ev: number | null;
  ratio: number;
  bar: number;
  over: boolean;
  w: Scores;
}
