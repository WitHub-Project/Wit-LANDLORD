// 画面の色（設定画面で選ぶ）。auto は端末の設定に合わせる。CSS は :root[data-theme] で切りかわる
export const THEMES = ['auto', 'light', 'dark'] as const;
export type Theme = (typeof THEMES)[number];

export const isTheme = (v: unknown): v is Theme => (THEMES as readonly unknown[]).includes(v);

export function applyTheme(t: Theme) {
  const root = document.documentElement;
  if (t === 'auto') delete root.dataset.theme;
  else root.dataset.theme = t;
}
