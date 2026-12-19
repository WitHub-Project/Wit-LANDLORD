// 未来の画面（見出し・3つの未来の切りかえ・グラフ・年表・預金との比較）
import { SN, norm, story, type ChartData, type ScenarioKey } from '@ooya/core';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { actions, current, type State } from '../state';
import { track } from '../net/analytics';
import { GoButton, ScreenHeading } from '../ui';

/** 売れる値段（若草の面）とローン残り（朱の線）のグラフ。試作版の draw と同じ描き方 */
function Chart({ c }: { c: ChartData }) {
  const ref = useRef<SVGSVGElement>(null);
  const [size, setSize] = useState<[number, number]>([0, 0]);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => setSize([el.clientWidth, el.clientHeight]);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const [W, H] = size;
  const label = `売れる値段とローンの残りの移り変わり。${c.note}`;
  if (!W)
    return (
      <div class="fig">
        <svg ref={ref} id="chart" role="img" aria-label={label} />
      </div>
    );
  const { n, points: P, hold, hasLoan } = c;
  const mx = Math.max(...P.map((p) => Math.max(p[1], p[2]))) * 1.12 || 1;
  const l = 8;
  const R = W - 14;
  const tp = 22;
  const bt = H - 30;
  const x = (t: number) => l + ((R - l) * t) / n;
  const y = (v: number) => bt - ((bt - tp) * v) / mx;
  const ln = (i: 1 | 2) =>
    P.map((p, k) => (k ? 'L' : 'M') + x(p[0]).toFixed(1) + ' ' + y(p[i]).toFixed(1)).join('');
  const hy = P[Math.min(hold, P.length - 1)]!;
  const step = n > 24 ? 10 : 5;
  const fit = (t: number, w: number) => Math.min(R - w, Math.max(l, t));
  const a1 = P[Math.round(n * 0.16)] ?? P[0]!;
  const pl = y(a1[1]);
  const ll = hasLoan ? y(a1[2]) : 0;
  const up = pl <= ll || !hasLoan;
  const ticks = Array.from({ length: Math.floor(n / step) + 1 }, (_, i) => i * step);
  return (
    <div class="fig">
      <svg ref={ref} id="chart" role="img" aria-label={label}>
        <path d={`${ln(1)}L${x(n)} ${bt}L${l} ${bt}Z`} class="c-price-area" />
        {hasLoan ? (
          <>
            <path d={`${ln(2)}L${x(n)} ${bt}L${l} ${bt}Z`} class="c-loan-area" />
            <path d={ln(2)} class="c-loan-line" />
          </>
        ) : null}
        <path d={ln(1)} class="c-price-line" />
        <path d={`M${l} ${bt}H${R}`} class="c-base" />
        {ticks.map((t) => (
          <text key={t} x={fit(x(t) - (t ? 14 : 0), 30)} y={H - 9}>
            {t ? t + '年' : 'いま'}
          </text>
        ))}
        <path d={`M${x(hold)} ${tp - 4}V${bt}`} class="c-hold" />
        <circle cx={x(hold)} cy={y(hy[1])} r="6" class="c-dot" />
        {hasLoan ? <circle cx={x(hold)} cy={y(hy[2])} r="6" class="c-dot-loan" /> : null}
        <text x={fit(x(hold) - 34, 70)} y="13" font-weight="700">
          売る年（{hold}年）
        </text>
        <text
          x={x(a1[0])}
          y={up ? Math.max(tp + 12, Math.min(pl, hasLoan ? ll : pl) - 9) : pl + 22}
          font-weight="700"
        >
          売れる値段
        </text>
        {hasLoan ? (
          <text
            x={x(a1[0])}
            y={up ? ll + 22 : Math.max(tp + 12, ll - 9)}
            font-weight="700"
            class="c-loan-text"
          >
            ローンの残り
          </text>
        ) : null}
      </svg>
    </div>
  );
}

export function Story({ s }: { s: State }) {
  const st = useMemo(
    () => story(norm(current(s)), s.sc, Object.keys(s.trial).length > 0),
    [s.f, s.trial, s.sc],
  );
  const h = st.headline;
  return (
    <section class="st" id="s-story">
      <ScreenHeading>
        {h.age}歳のあなたは、
        {h.win ? (
          <>
            <span class="nw">{h.amount}</span>多く持っています
          </>
        ) : (
          <>
            <span class="nw">{h.amount}</span>を失っています
          </>
        )}
      </ScreenHeading>
      <div class="card">
        <p class="sub" id="st-s">
          {st.sub}
        </p>
        <div class="seg" id="seg" role="group" aria-label="未来の想定">
          {(Object.keys(SN) as ScenarioKey[]).map((k) => (
            <button
              type="button"
              key={k}
              data-s={k}
              aria-pressed={k === s.sc}
              onClick={() => {
                if (k !== s.sc) track('scenario_switch', { scenario: k });
                actions.setScenario(k);
              }}
            >
              {SN[k][0]}
            </button>
          ))}
        </div>
        <p class="sm" id="seg-n" aria-live="polite">
          {st.segNote}
        </p>
        <Chart c={st.chart} />
        <p class="sm sub" id="chart-n">
          {st.chart.note}
        </p>
        <ol class="tl" id="tl">
          {st.events.map((x) => (
            <li key={`${x.t}-${x.title}`}>
              <div class="yr">
                {x.t ? x.t + '年後' : 'いま'}
                <small>{x.age}歳</small>
              </div>
              <div>
                <h3>{x.title}</h3>
                <p>{x.body}</p>
                {x.num ? <p class="num">{x.num}</p> : null}
              </div>
            </li>
          ))}
        </ol>
        <div class="end" id="end">
          <h3>{st.end.title}</h3>
          <p>{st.end.body}</p>
        </div>
        <p class="row">
          <GoButton to="result" back>
            判断に戻る
          </GoButton>
          <GoButton to="advice">次へ：まちがえないための助言</GoButton>
        </p>
      </div>
    </section>
  );
}
