// 広告枠（設計書8章「広告の設計」）。別ドメインの広告用ページを sandbox つきの iframe で読む。
// allow-same-origin を付けないので、広告のスクリプトは親ページの入力欄や画面を読めない。
// 画面IDは渡さず、親ページは広告からの message を受け取らない。送り先が設定されていなければ何も出さない。
import { config } from './config';

export function AdSlot() {
  if (!config.adOrigin) return null;
  return (
    <aside class="adslot" aria-label="広告">
      <p class="adlabel">広告</p>
      <iframe
        src={`${config.adOrigin}/`}
        title="広告"
        sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"
        referrerpolicy="strict-origin"
        loading="lazy"
        width={320}
        height={100}
      />
    </aside>
  );
}
