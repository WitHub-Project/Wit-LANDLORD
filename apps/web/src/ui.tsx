// 画面に共通の小さな部品
import type { ComponentChildren } from 'preact';
import { track } from './net/analytics';

/** 画面の見出し。画面を切りかえたら、ここにフォーカスを移す（読み上げで現在地がわかるように） */
export function ScreenHeading({ level = 2, children }: { level?: 1 | 2; children: ComponentChildren }) {
  const H = level === 1 ? 'h1' : 'h2';
  return (
    <H tabIndex={-1} data-screen-heading="">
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
