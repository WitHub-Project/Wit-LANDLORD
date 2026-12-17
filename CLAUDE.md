# CLAUDE.md

「大家さんになる前に」（Wit LANDLORD）: 不動産投資がはじめての人のための判定ツール。判定はすべてブラウザの中で計算する。

## まず読むもの
- 計画: `docs/PLAN.md`（0章のルール、5章のタスク、6章の決定ゲート）
- 設計書（正）: `docs/source/design.md`。仕様書: `docs/source/spec.md`
- 試作版（数値と文言の基準・変更しない）: `reference/prototype/index.html`
- 決定記録: `docs/decisions.md`

## 構成
- `packages/core` 判断エンジン（norm → calc → judge → levers・margins）、税（`src/tax`）、文章（`src/narrative`）、見本データ。DOM・時刻・乱数を使わない
- `packages/schema` 解析イベントとお問い合わせの定義と検証（画面・サーバー・公表ページが共有）
- `apps/web` 画面（Preact + Vite、単一の index.html に出力し、ビルド後に本文入りの index.html と案内のページの HTML（guide.html など）を作る。DEC-019。CSP は meta と `_headers` で付ける）。`https://landlord.withub.jp/` に Cloudflare Workers（Static Assets、`apps/web/wrangler.jsonc`）で公開。main に push すると Cloudflare の Workers Builds が `apps/web` でビルドしてデプロイする（DEC-014。Cloudflare のビルド変数に `VITE_*` を入れない）
- `apps/worker` Cloudflare Worker（/collect・/contact・回数制限）。まだデプロイしていない
- `apps/ad-frame` 広告用ページ（別ドメイン用）。まだ使っていない
- `e2e` Playwright。`tools/golden` 試作版から基準値を取り出す道具

## コマンド
- `pnpm check`（lint・型・単体テスト）、`pnpm build`、`pnpm e2e`、`pnpm dev`
- `pnpm golden` 試作版から数値と文言のゴールデンを作り直す（試作版は変えないので、ふつうは不要）

## 守ること（計画 1.3）
- 判定ツールの入力・結果を外に送らない。通信は `apps/web/src/net` と `apps/worker` だけ（lint で強制）
- innerHTML・dangerouslySetInnerHTML・eval・Math.random を使わない（lint で強制）
- 外部の送信先・CSP の許可先を増やすときは、設計書・CSP・「外部送信について」を同時に変える。勝手に増やさず人に聞く
- リポジトリは公開。秘密情報・個人の端末のパス・窓口の実アドレスをコミットしない
- 文書・コミット・報告は日本語
