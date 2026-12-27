// 画面の状態と、端末内の保存（localStorage の ooya-v1。設計書4章「端末に保存するデータ」）。
// 保存に失敗しても、保存なしで動き続ける（INV-5）。つまみの値（trial）は保存しない。
import { useEffect, useState } from 'preact/hooks';
import {
  BASE,
  BG,
  NUM_KEYS,
  bgOf,
  sampleForm,
  type BgId,
  type Form,
  type NumKey,
  type ScenarioKey,
  type Verdict,
} from '@ooya/core';
import { isTheme, type Theme } from './theme';

export const STORAGE_KEY = 'ooya-v1';

export interface Saved {
  n: string;
  i: number;
  v: Verdict;
  s: number;
  p: number;
  e: number;
  c: number;
  t: number;
}

export interface State {
  f: Form;
  touched: Record<string, 1>;
  saved: Saved[];
  checks: Record<string, boolean>;
  seen: number;
  trial: Partial<Record<NumKey, number>>;
  sc: ScenarioKey;
  /** 画面の色（設定）。auto は端末に合わせる */
  theme: Theme;
}

const isObj = (v: unknown): v is Record<string, unknown> =>
  v !== null && typeof v === 'object' && !Array.isArray(v);

const FORM_TEXT_KEYS = new Set<string>([
  'bg',
  'memo',
  'type',
  'area',
  'struct',
  'rateType',
  'eventName',
  'buyer',
  'blue',
]);
const FORM_BOOL_KEYS = new Set<string>(['sublease', 'bizScale', 'corpNew']);
const NUMS = new Set<string>(NUM_KEYS);

/** 保存されていた入力を、知っている項目と型だけに絞る（壊れたデータで止まらないように） */
function cleanForm(v: unknown): Form | null {
  if (!isObj(v)) return null;
  const f: Record<string, unknown> = {};
  for (const [k, x] of Object.entries(v)) {
    if (NUMS.has(k) && (typeof x === 'string' || typeof x === 'number'))
      f[k] = typeof x === 'string' ? x.slice(0, 40) : x;
    else if (FORM_TEXT_KEYS.has(k) && (typeof x === 'string' || typeof x === 'number'))
      f[k] = k === 'memo' ? String(x).slice(0, 600) : String(x).slice(0, 40);
    else if (FORM_BOOL_KEYS.has(k) && typeof x === 'boolean') f[k] = x;
  }
  const base = { ...BASE, ...f } as Form;
  if (!BG.some((b) => b.id === base.bg)) base.bg = 'old';
  return base;
}

function cleanSaved(v: unknown): Saved[] {
  if (!Array.isArray(v)) return [];
  return v
    .filter(
      (x): x is Saved =>
        isObj(x) &&
        typeof x.n === 'string' &&
        ['go', 'fix', 'stop'].includes(x.v as string) &&
        ['i', 's', 'p', 'e', 'c', 't'].every((k) => typeof x[k] === 'number' && Number.isFinite(x[k])),
    )
    .slice(-5);
}

function load(): State {
  let mem: Record<string, unknown> = {};
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : {};
    if (isObj(parsed)) mem = parsed;
  } catch {
    // 保存を読めない環境（プライベートブラウズなど）でも動かす
  }
  const touched: Record<string, 1> = {};
  if (isObj(mem.touched))
    for (const k of Object.keys(mem.touched))
      if (NUMS.has(k) || FORM_TEXT_KEYS.has(k) || FORM_BOOL_KEYS.has(k)) touched[k] = 1;
  const checks: Record<string, boolean> = {};
  if (isObj(mem.checks))
    for (const [k, x] of Object.entries(mem.checks)) if (typeof x === 'boolean') checks[k.slice(0, 200)] = x;
  return {
    f: cleanForm(mem.f) ?? sampleForm('old'),
    touched,
    saved: cleanSaved(mem.saved),
    checks,
    seen: typeof mem.seen === 'number' && Number.isInteger(mem.seen) ? Math.max(0, Math.min(6, mem.seen)) : 0,
    trial: {},
    sc: 'base',
    theme: isTheme(mem.theme) ? mem.theme : 'auto',
  };
}

let state: State = load();
const listeners = new Set<() => void>();

function keep() {
  try {
    const { f, saved, checks, touched, seen, theme } = state;
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ f, saved, checks, touched, seen, theme }));
  } catch {
    // 保存できなくても続ける（INV-5）
  }
}

function set(next: Partial<State>, persist = true) {
  state = { ...state, ...next };
  if (persist) keep();
  for (const l of listeners) l();
}

export const getState = () => state;

export function useStore(): State {
  const [, force] = useState(0);
  useEffect(() => {
    const l = () => force((n) => n + 1);
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  }, []);
  return state;
}

/** 全角の数字・カンマ・ピリオド・マイナスを半角に直す（設計書4章） */
export function toHalfWidth(s: string): string {
  return s
    .replace(/[０-９．，]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 65248))
    .replace(/[－−ー]/g, '-');
}

export const actions = {
  /** 入力欄を書きかえた */
  setField(k: keyof Form, v: string | boolean) {
    const f: Form = { ...state.f, [k]: typeof v === 'string' && NUMS.has(k) ? toHalfWidth(v) : v };
    const touched = { ...state.touched, [k]: 1 as const };
    // 物件の種類を変えたら、つくりを見本に合わせる（自分で選んでいなければ）
    if (k === 'type') {
      const s = BG.find((b) => b.f.type === f.type);
      if (s && !touched.struct) f.struct = s.f.struct;
    }
    set({ f, touched, trial: {} });
  },
  /** 背景を選び直した。自分で書きかえた欄は残す */
  selectBg(id: BgId) {
    const g = bgOf(id);
    const mine = Object.fromEntries(Object.keys(state.touched).map((k) => [k, state.f[k as keyof Form]]));
    set({
      f: { ...sampleForm(g.id), ...mine, bg: g.id, memo: state.f.memo ?? '' },
      touched: { ...state.touched, bg: 1 },
      trial: {},
    });
  },
  /** 見本の数字を、そのまま自分の数字として使う（見本の印を外す） */
  keepSample(k: keyof Form) {
    set({ touched: { ...state.touched, [k]: 1 } });
  },
  /** 別の物件を判定する: 家計とお金の数字は残し、物件の欄だけ見本に戻す */
  nextHome(keys: readonly (keyof Form)[]) {
    const touched = { ...state.touched };
    const s = sampleForm(state.f.bg as BgId);
    const f: Record<string, unknown> = { ...state.f };
    for (const k of keys) {
      delete touched[k];
      f[k] = s[k];
    }
    set({ f: f as unknown as Form, touched, trial: {} });
  },
  setMemo(memo: string) {
    set({ f: { ...state.f, memo: memo.slice(0, 600) } });
  },
  setTrial(k: NumKey, v: number, extra: Partial<Record<NumKey, number>> = {}) {
    set({ trial: { ...state.trial, [k]: v, ...extra } }, false);
  },
  resetTrial() {
    set({ trial: {} }, false);
  },
  saveCompare(row: Omit<Saved, 'n' | 'i'>) {
    const i = (state.saved.at(-1)?.i ?? 0) + 1;
    set({ saved: [...state.saved, { n: '案' + i, i, ...row }].slice(-5) });
  },
  clearCompare() {
    set({ saved: [] });
  },
  setCheck(label: string, on: boolean) {
    set({ checks: { ...state.checks, [label]: on } });
  },
  setScenario(sc: ScenarioKey) {
    set({ sc }, false);
  },
  setTheme(theme: Theme) {
    set({ theme });
  },
  markSeen(i: number) {
    if (i > state.seen) set({ seen: i });
  },
};

/** 入力に、つまみの値を重ねたもの */
/** 税の設定表を選ぶための、今日の年（判断エンジンは時刻を読まないので、画面が渡す） */
const START_YEAR = new Date().getFullYear();

export const current = (s: State): Form => ({ ...s.f, ...s.trial, startYear: START_YEAR });
