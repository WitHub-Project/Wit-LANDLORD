# 入力資料（docs/source）

開発のもとにした資料の写しです。原本は担当者の手元にあります。原本が更新されたら同じ手順で取り込み直し、変わった点を `docs/decisions.md` に記録してから `docs/PLAN.md` に反映してください。

## 優先順位

1. **サイト設計書**（[design.md](design.md)）— 正。計算式・判定・画面・外部送信の決まり
2. **サイト仕様書**（[spec.md](spec.md)）— 目的と画面の流れ。設計書と違うときは設計書に従う
3. **動く試作版**（[reference/prototype/index.html](../../reference/prototype/index.html)）— 設計書のいう「現行版」。数値と文言の基準（ゴールデン）。**変更しない**

## 資料の一覧

| 写し | 元の資料 | 版 | 取り込み方 |
|---|---|---|---|
| `design.md`、`img/system.png` | 「大家さんになる前に」サイト設計書.docx | 2026-12-12 | pandoc（`-t gfm --wrap=none --extract-media`）で変換。変換後に手を入れたのは次の3点だけ: 図を Markdown の画像に、数式2つを ```` ```math ```` ブロックに（pandoc が `\ ` を `\\ ` にしていたのを原文に戻した）、Claude の共有リンク2つをリポジトリ内の写しへのリンクに |
| `spec.md` | 「大家さんになる前に」サイト仕様書.pdf（4ページ） | 2026-12-10 | 文字を書き起こし、表を Markdown の表にした。リンク先は PDF のリンク情報から取り出した（試作版へのリンクはリポジトリ内の写しに置きかえ） |
| `reference/prototype/index.html` | 大家さんになる前に.html | 2026-12-12 受け取り | 無変更でコピー（改行は LF のまま。`.gitattributes` で変換しない設定） |
| `assets/brand/wit-landlord-logo.jpg` | IMG_1899.JPG | 2026-12-12 受け取り | 無変更でコピー（1024×1024 の JPG。ベクター形式の原本は計画の D-10） |

## 同一性の確認用ハッシュ（SHA-256）

| ファイル | SHA-256 |
|---|---|
| `reference/prototype/index.html` | `d32f8a2a5794c4ead1101f160bc6c6413135cea7ebce30a9b52a3f8c08408453` |
| `assets/brand/wit-landlord-logo.jpg` | `969740f8ae569a939eb8da09039b458356da9af89dbfbdcbd09e1701dcd86a8a` |
| `docs/source/img/system.png` | `ad69a831ae244949aa66fc58b769422c117a82762c611fd489135de3a37b201b` |

## メモ

- 設計書9章の回帰テストの表は、この試作版で計算された値です。NPV と「売る年の通算」は小数点以下を0の方向に切り捨てた値で載っています（計画の 8章 R-01）。
