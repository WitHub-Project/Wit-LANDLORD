# 入力資料（docs/source）

開発のもとにした資料の写しです。原本は担当者の手元にあります。原本が更新されたら同じ手順で取り込み直し、変わった点を `docs/decisions.md` に記録してから `docs/PLAN.md` に反映してください。

## 優先順位

1. **サイト設計書**（[design.md](design.md)）— 正。計算式・判定・画面・外部送信の決まり
2. **サイト仕様書**（[spec.md](spec.md)）— 目的と画面の流れ。設計書と違うときは設計書に従う
3. **動く試作版**（[reference/prototype/index.html](../../reference/prototype/index.html)）— 設計書のいう「現行版」。数値と文言の基準（ゴールデン）。**変更しない**

## 資料の一覧

| 写し | 元の資料 | 版 | 取り込み方 |
|---|---|---|---|
| `design.md`、`img/system.png` | 「大家さんになる前に」サイト設計書.docx | 2026-12-12 | pandoc（`-t gfm --wrap=none --extract-media`）で変換。変換後に手を入れたのは次の3点だけ: 図を Markdown の画像に、数式2つを ```` ```math ```` ブロックに（pandoc が `\ ` を `\\ ` にしていたのを原文に戻した）、Claude の共有リンク2つをリポジトリ内の写しへのリンクに。そのあと、ユーザーの指示（Issue #8）で3章・4章の一部を書きかえた（決定記録 DEC-010。変えた行には日付を書いてある） |
| `spec.md` | 「大家さんになる前に」サイト仕様書.pdf（4ページ） | 2026-12-10 | 文字を書き起こし、表を Markdown の表にした。リンク先は PDF のリンク情報から取り出した（試作版へのリンクはリポジトリ内の写しに置きかえ） |
| `reference/prototype/index.html` | 大家さんになる前に.html | 2026-12-12 受け取り | 無変更でコピー（改行は LF のまま。`.gitattributes` で変換しない設定） |
| `assets/brand/wit-landlord-logo.jpg` | IMG_1899.JPG | 2026-12-12 受け取り | 無変更でコピー（1024×1024 の JPG。ベクター形式の原本は計画の D-10） |
| `assets/brand/wit-landlord-logo.png` | IMG_3609.png | 2026-12-13 受け取り（Issue #8） | 無変更でコピー（2000×2000、背景が透明の PNG）。以前の画面用 `apps/web/public/logo.png` は、これを切り抜いて高さ 96px に縮めたもの（2026-12-19 に DEC-027 で新しいロゴに替えた） |
| `assets/brand/wit-landlord-logo-icon.png` | 12BAF2E9-C90F-4401-B21C-9236AB00C564.png | 2026-12-15 受け取り | 無変更でコピー（2720×1530、背景が透明の PNG。「Wit」の下に「LANDLORD」を置いた形）。`apps/web/public/favicon.png`（64×64）と `apple-touch-icon.png`（180×180）は、これを切り抜いて白地の正方形に置き、縮めたもの |
| `assets/brand/wit-landlord-logo-2026-12-19.png` | new-wit-landlord-logo.png | 2026-12-19 受け取り | 無変更でコピー（2048×2048、背景が透明の PNG、約4.3MB。横長の Wit LANDLORD）。画面用の `apps/web/public/logo.png`（758×132、64色の PNG、約10KB）と `ogp.png`（1200×630）は、これを切り抜いて縮めたもの（DEC-027） |

## 同一性の確認用ハッシュ（SHA-256）

| ファイル | SHA-256 |
|---|---|
| `reference/prototype/index.html` | `d32f8a2a5794c4ead1101f160bc6c6413135cea7ebce30a9b52a3f8c08408453` |
| `assets/brand/wit-landlord-logo.jpg` | `969740f8ae569a939eb8da09039b458356da9af89dbfbdcbd09e1701dcd86a8a` |
| `assets/brand/wit-landlord-logo.png` | `5845ca183b47c25b47bccb5578ab5df4a0ff0b12a85fdd6260d781dd35889b76` |
| `assets/brand/wit-landlord-logo-icon.png` | `d7fe87dbc00998c6cf266621cf41237550cbe79d966381462855da1f49535891` |
| `assets/brand/wit-landlord-logo-2026-12-19.png` | `f55fb2f27dca6754be89a8057fbd6568fdf25dbe8fe602397def3a610c96affb` |
| `docs/source/img/system.png` | `ad69a831ae244949aa66fc58b769422c117a82762c611fd489135de3a37b201b` |

## メモ

- 設計書9章の回帰テストの表は、この試作版で計算された値です。NPV と「売る年の通算」は小数点以下を0の方向に切り捨てた値で載っています（計画の 8章 R-01）。
