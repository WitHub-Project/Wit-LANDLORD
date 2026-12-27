// ビルドのときに、画面の本文を HTML の文字列にする（scripts/prerender.mjs から呼ぶ。DEC-019）。
// 端末に保存した入力は読めないので、見本の入力のまま描く。画面を開くと main.tsx が描き直す。
import { renderToString } from 'preact-render-to-string';
import { App } from './app';
import type { Route } from './routes';

export { HERO_SIZES, HERO_SRC, HERO_SRCSET } from './screens/hero';
export {
  HOME_TITLE,
  NOINDEX_PAGES,
  PAGES,
  PAGE_DATES,
  PAGE_DESCRIPTIONS,
  PAGE_TITLES,
  READS,
  READ_PUBLISHED,
  SITE_NAME,
  SITE_URL,
  headTitle,
} from './routes';

export const renderRoute = (route: Route): string => renderToString(<App initial={route} />);
