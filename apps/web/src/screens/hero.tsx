// トップページ（背景の画面）の写真入りの大きな見出し（DEC-025）。
// ホームページ Wit-Hub（withub.jp）の最初の見出しと同じ作り: 画面いっぱいの写真の上に、ロゴ・題名・見出し・説明・2つのボタン。
// 下へ進むと、写真が角丸に縮みながら少し引いて、見出しの文字が上へ動きながら薄れていく（動きを減らす設定では動かさない）。
// 写真は画面のいちばん上から始め、上部のヘッダー（サイト名・ロゴ・手順バー）を写真に重ねる（DEC-026）。
// 少しでも下へ進んだら、ヘッダーはふだんの白い地に戻る（html の data-hero="scrolled"。app.css）。
// 写真はこのサイトの中（/hero/）から読むだけで、外への送信は増えない。
import { useEffect, useRef } from 'preact/hooks';
import { pageHref } from '../routes';

export function Hero() {
  const runway = useRef<HTMLElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const img = useRef<HTMLImageElement>(null);
  const text = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const r = runway.current;
    const f = frame.current;
    const i = img.current;
    const t = text.current;
    if (!r || !f || !i || !t) return;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    let pending = false;
    // style 属性ではなく CSSOM で書くので、CSP（style-src にハッシュだけ）でも止まらない
    const root = document.documentElement;
    const header = document.querySelector<HTMLElement>('header.top');
    const mark = () => {
      if (scrollY > 8) root.dataset.hero = 'scrolled';
      else delete root.dataset.hero;
    };
    const update = () => {
      pending = false;
      mark();
      if (reduce.matches) {
        for (const el of [f, i, t]) el.style.removeProperty('transform');
        t.style.removeProperty('opacity');
        f.style.removeProperty('border-radius');
        return;
      }
      const box = r.getBoundingClientRect();
      const stage = f.parentElement?.offsetHeight ?? innerHeight;
      const room = Math.max(1, r.offsetHeight - stage);
      const p = Math.min(1, Math.max(0, -box.top / room));
      t.style.transform = `translateY(${-p * 54}px)`;
      t.style.opacity = String(Math.max(0, 1 - p * 1.15));
      f.style.borderRadius = `${p * 28}px`;
      f.style.transform = `scale(${1 - p * 0.085})`;
      i.style.transform = `scale(${1.06 + p * 0.1}) translateY(${p * 20}px)`;
    };
    const on = () => {
      mark();
      if (pending) return;
      pending = true;
      requestAnimationFrame(update);
    };
    // 写真をヘッダーの高さだけ上へずらすので、実際の高さを測って渡す（書体の読み込みや幅で、高さが変わる）
    const measure = () => {
      if (header) root.style.setProperty('--top-h', `${header.offsetHeight}px`);
    };
    const ro = new ResizeObserver(measure);
    if (header) ro.observe(header);
    measure();
    addEventListener('scroll', on, { passive: true });
    addEventListener('resize', on);
    reduce.addEventListener('change', on);
    update();
    return () => {
      ro.disconnect();
      delete root.dataset.hero;
      root.style.removeProperty('--top-h');
      removeEventListener('scroll', on);
      removeEventListener('resize', on);
      reduce.removeEventListener('change', on);
    };
  }, []);

  // 「判定をはじめる」: 部屋を選ぶカードの見出しへ移る（「#」は画面の切りかえに使うので、URL は変えない）
  const start = () => {
    const h = document.querySelector<HTMLElement>('#s-why [data-screen-heading]');
    if (!h) return;
    const smooth = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    h.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' });
    h.focus({ preventScroll: true });
  };

  return (
    <section class="hero" ref={runway} aria-labelledby="hero-heading">
      <div class="hero-stage">
        <div class="hero-frame" ref={frame}>
          <img
            class="hero-img"
            ref={img}
            src="/hero/hero-1440.webp"
            srcset="/hero/hero-960.webp 960w, /hero/hero-1440.webp 1440w, /hero/hero-1920.webp 1920w"
            sizes="(max-width: 600px) 1300px, 100vw"
            width={1440}
            height={810}
            alt=""
            fetchpriority="high"
            decoding="async"
          />
          <div class="hero-shade" aria-hidden="true" />
          <div class="hero-body">
            <div class="hero-text" ref={text}>
              <p class="hero-brand">
                <span class="hero-logo">
                  <img src="/logo.png" alt="Wit LANDLORD" width={183} height={32} />
                </span>
                <span class="hero-name">大家さんになる前に</span>
              </p>
              <h1 id="hero-heading">
                <span class="hero-kicker">不動産投資をはじめて考える人のための、無料の判定ツール</span>
                <span class="nw">営業トークより、</span>
                <br />
                <span class="nw">自分の家計で決める。</span>
              </h1>
              <p class="hero-lead">
                表面利回りや営業トークに流されず、あなたの家計・属性・ローン条件に照らして、その物件が合うかを冷静に判断するためのシミュレーションツールです。
              </p>
              <div class="hero-go">
                <button type="button" class="hero-btn hero-btn-main" onClick={start}>
                  判定をはじめる
                  <svg viewBox="0 0 16 16" aria-hidden="true">
                    <path d="M8 2v11M3 8l5 5 5-5" />
                  </svg>
                </button>
                <a class="hero-btn hero-btn-sub" href={pageHref('guide')}>
                  使い方を見る
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
