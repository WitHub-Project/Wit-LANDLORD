// 画面に共通の小さな部品
import type { ComponentChildren } from 'preact';
import { track } from './net/analytics';

/** 画面の見出し。画面を切りかえたら、ここにフォーカスを移す（読み上げで現在地がわかるように） */
export function ScreenHeading({
  level = 2,
  kicker,
  children,
}: {
  level?: 1 | 2;
  /** 見出しの上に小さく出す、いまの位置（入力 1／3 など） */
  kicker?: string;
  children: ComponentChildren;
}) {
  const H = level === 1 ? 'h1' : 'h2';
  return (
    <H tabIndex={-1} data-screen-heading="">
      {kicker ? <span class="kicker">{kicker}</span> : null}
      {children}
    </H>
  );
}

/** 画面を移るボタン */
export function GoButton({
  to,
  back,
  judge,
  children,
}: {
  to: string;
  back?: boolean;
  judge?: boolean;
  children: ComponentChildren;
}) {
  return (
    <button
      type="button"
      class={back ? 'btn b' : 'btn next'}
      data-go={to}
      onClick={() => {
        if (judge) track('judge_run');
        location.hash = to;
      }}
    >
      {children}
    </button>
  );
}
