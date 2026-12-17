# 決定記録

設計書・計画と違う判断や、計画の決定ゲート（D-xx）で決まったことを、新しいものから順に書く。

## DEC-020 2026-12-17 同じ運営のほかのサイトへのリンクを置く
- ユーザーの指示（「3サイトを互いにリンクして、SEO対策をしてください。」。ホームページ Wit-Hub の SEO 対策の案の1つ）で、ホームページ Wit-Hub（`https://withub.jp/`）と寄り添いノート（`https://welfare.withub.jp/`）へのリンクを置いた。試作版にはない。
  - **フッター**: 案内のメニューの下に「Wit-Hub のサイト」という名前のナビ（`.foot-sites`）を置き、2つのサイトへのふつうのリンク（`nofollow` なし）を並べる。フッターはどの画面にも出るので、ビルドで作るページごとの HTML（DEC-019）にも入る。
  - **このサイトについて**: 「運営」の下に「ほかのツール」を足し、同じ2つのサイトを文の中でリンクする。
- リンクは押したときに移るだけで、読み込みや送信はしない。外部の送信先・CSP の許可先は増やしていない。

## DEC-019 2026-12-17 案内のページに自分の URL を持たせ、本文を入れた HTML をビルドで作る（計画 B-07）
- ユーザーの指示（SEO 対策の提案から「ページごとの URL と事前 HTML」「構造化データを足す」を選んだ）で、次のようにした。設計書3章の「画面は URL の # で決まる」と違う。
  - **URL**: 案内の8ページ（使い方・よくある質問・このサイトについて・サイト利用について・プライバシーポリシー・外部送信について・お問い合わせ・設定）を `/guide`・`/faq` などで開けるようにした。判定ツールの7画面は、これまでどおり「/」の中の `#why`〜`#advice`。以前の `/#faq` のようなリンクも、そのまま「/」の中で開ける（「#」に画面の名前があれば、それを優先する。`apps/web/src/routes.ts`）。
  - **リンク**: フッター・ページ内の案内へのリンクは `/faq` などのパスに、ヘッダーと手順バーのリンクは `/#why` などにした。案内のページの「戻る」は、同じサイトから来たときはブラウザの戻ると同じ動き、そうでなければ背景の画面へ。
  - **本文入りの HTML**: ビルドのあと `apps/web/scripts/prerender.mjs` が、画面の部品を preact-render-to-string で文字列にして、`dist/index.html`（背景の画面）と `dist/<ページ>.html` に入れる。Cloudflare は `guide.html` を `/guide` で配る。端末に保存した入力は使わず見本の入力のまま描き、画面を開くと `main.tsx` が描き直す。`/#money` のように「#」でほかの画面を開くときは、描き直すまで入れておいた本文を隠す（index.html の先頭の小さなスクリプト）。
  - **ページごとの情報**: 題名「◯◯｜大家さんになる前に」・説明・canonical・`og:url`・`og:title`・`og:description` をページごとに書く。設定のページは `noindex`。sitemap.xml に7ページを足した。
  - **構造化データ**: ホームは `WebSite` に加えて `WebApplication`（無料・FinanceApplication・Web）を `@graph` で置く。案内のページはパンくず（`BreadcrumbList`）。よくある質問の `FAQPage` は、Google の表示が政府・医療系に限られているので置かない。
  - **CSP**: postbuild.mjs は、すべての HTML のスクリプト・スタイルのハッシュを合わせて、どのページにも同じ CSP を書く（`_headers` は全ページ共通のため）。HTML のキャッシュを止める指定も、ページごとの URL に付けた。
- 外部の送信先・CSP の許可先は増やしていない。端末に保存するデータも増やしていない。

## DEC-018 2026-12-16 背景の画面に、入力を送らないことを書く
- ユーザーの指示で、背景の画面（`Why`）のリード文の下に「入力した家計や年収などの機微なデータは一切サーバーへ送信せず、ブラウザ内のみで完結して計算します。」を、リード文と同じ見た目の段落で加えた（3案からユーザーが選んだ「本文の段落」の案）。試作版にはない文言。
- 判定ツールの入力・結果は外に送らない（計画 1.3 INV-1）ので事実と合う。外への通信はお問い合わせ（フォームに書いた内容だけ）と書体の取得だけで、背景の画面に置くので判定ツールについての文言として読める。

## DEC-017 2026-12-16 お問い合わせを、ホームページと共用の Google Apps Script で受け付ける
- ユーザーの指示（「ホームページのお問い合わせフォームを使用して landlord.withub.jp のお問い合わせを作成して」）で、準備中だったお問い合わせ画面を、ホームページ Wit-Hub（withub.jp。リポジトリ `WitHub-Project/Wit-Hub`）と同じ送り先で動かす。送り先は Wit-Hub の `apps-script/contact-form/Code.gs` を動かしている Google Apps Script のウェブアプリで、送った内容は運営者の Google スプレッドシート「Wit-Hub お問い合わせ管理」に記録され、運営者に通知メールが届く。自社の `/contact`（apps/worker）は使わない（コードとテストは残す）。
- **外部の送信先を増やした**（計画 1.3 INV-3・0.4）。ユーザーの指示によるもの。設計書（3章・8章）・CSP・「外部送信について」・プライバシーポリシーを同時に書きかえた。
  - CSP の `connect-src` に `https://script.google.com` と `https://script.googleusercontent.com` を許す（Apps Script は POST の応答を後者へ転送するため。`apps/web/scripts/csp.mjs` の `REDIRECTS`）。
  - 送り先は `apps/web/.env.production` の `VITE_CONTACT_URL` に書く（公開版のビルドだけが読む。開発中と単体テストでは読まないので、手元で触っても記録は残らない）。Cloudflare の Build variables には、これまでどおり何も入れない（DEC-014）。
- **送り方**はホームページのフォームと同じ: `application/x-www-form-urlencoded` で `name`・`email`・`topic`・`message`・`_gotcha`（ハニーポット）を送り、応答の `ok` を確かめる（Apps Script はプリフライトに応答できないので独自ヘッダーを付けない）。`too_many_requests` は回数制限として扱う。
- **どのサイトからか**: 共用の窓口なので、種類の前にサイト名を付けて `topic` に入れる（例: 「大家さんになる前に：使い方」）。スプレッドシートの「種別」の列と、通知メールの件名でわかる。Apps Script とスプレッドシートは変えていない。
- **画面の変更**（設計書3章を変更）:
  - お名前を必須（ニックネーム可）にした。Apps Script が名前のない送信を受け付けないため。メールアドレスの上限を254字→200字にした（Apps Script とホームページのフォームの上限）。`@ooya/schema` の検証を変えたので、Worker の `/contact` も同じになる。
  - 注意書きに、ホームページのフォームと同じ3項目を足した。ユーザーの指示で、「投資判断・税務・医療・介護に関する個別のご相談には…」から「医療・介護」を外し、「このサイトでは、投資判断・税務に関する個別のご相談にはお答えできません。」とした。
  - Apps Script は受付番号を返さないので、成功したときは「お問い合わせを受け付けました。内容を確認のうえ、必要に応じてご連絡いたします。」と出す（ホームページと同じ文）。返信の目安（○営業日。D-06）は出さない。
- **プライバシーポリシー**: 受け取るもの・使い道・記録のしかた（Apps Script・スプレッドシート・通知メール）・保管期間を、ホームページのプライバシーポリシー（4章「お問い合わせで取得する個人情報」）の内容に合わせて書いた。Worker 用だった「IPアドレスを仮名にして1時間数える」は、Apps Script では行わないので出さない。D-06（保管期間・返信の目安・自動返信）は未決のまま。
- **送信の確かめ**: 本物の送り先には送っていない（スプレッドシートに記録が残るため）。E2E では送り先をまねて、送る項目と中身を確かめる。

## DEC-016 2026-12-16 助言の画面の逆算の見出しを変える
- ユーザーの指示で、判定が「適正」のときの助言の画面の見出しを「どこまで悪くなっても、赤字にならないか」→「赤字にならない、ボーダーラインは？」に変えた（`leverHeading`）。試作版の文言とは違う。
- 試作版は変えない。文言のゴールデン（`texts.json`）は新しい見出しに直し、`tools/golden/extract-texts.mjs` でも試作版の見出しを新しい見出しに置きかえるので、`pnpm golden` で作り直しても同じになる。

## DEC-015 2026-12-16 検索向けの情報を足し、Google Search Console に登録する
- ユーザーの指示（Search Console で SEO 対策）で、次のようにした。
  - **ページの題名**: 「大家さんになる前に」→「大家さんになる前に｜不動産投資の判定ツール」（ホームの画面だけ。ほかの画面は従来どおり「◯◯｜大家さんになる前に」）。検索結果で何のサイトかわかるようにするため。試作版の題名とは違う。
  - **index.html**: canonical（`https://landlord.withub.jp/`）、`og:url`・`og:site_name`・`og:locale`、OGP 画像を絶対 URL にし大きさ（1200×630）を書く、`twitter:card` を `summary_large_image` に。検索結果のサイト名用に、構造化データ（JSON-LD の `WebSite`）を置く。JSON-LD は実行されないデータだが、postbuild がほかのスクリプトと同じくハッシュを CSP に入れる（害はない）。
  - **robots.txt・sitemap.xml**（`apps/web/public`）: すべて許可し、sitemap は「/」だけを載せる。画面の切り替えは「#」のあとの部分なので、Google は別の URL として扱わない。Cloudflare が robots.txt の先頭に自分の注意書き（Content Signals）を足すが、許可の内容は変わらない。
  - **所有権の確認**: Search Console の確認は、DNS（withub.jp のドメイン プロパティ）か、確認用の meta タグで行う。Google アナリティクス・タグ マネージャーによる確認は使わない（送信先が増えるため。計画 1.3）。
- 外部の送信先・CSP の許可先は増やしていない。

## DEC-014 2026-12-15 デプロイを Cloudflare の Workers Builds（GitHub 連携）に切り替える（DEC-013 のデプロイの方法を変更）
- ユーザーの指示で、main に push するたびに **Cloudflare が自分でビルドしてデプロイする** 形にした。GitHub Actions の `deploy.yml` は消した（二重のデプロイを避ける）。
- **Cloudflare 側の設定**（ダッシュボードの Workers & Pages → `wit-landlord` → Settings → Builds。GitHub との接続はユーザーが行う）:
  - リポジトリ `WitHub-Project/Wit-LANDLORD`、ブランチ `main`
  - Root directory: `apps/web`（`wrangler.jsonc` の name `wit-landlord` とダッシュボードの Worker 名が同じでないとビルドが失敗する）
  - Build command: `pnpm -w run check && pnpm run build`（lint・型・単体テストが通らなければビルドしない）
  - Deploy command: `npx wrangler deploy`（既定のまま。`apps/web` の開発用依存の wrangler を使う）
  - Branch control: 本番のブランチは `main`。「Enable Preview Builds」のチェックを外し、main 以外（Dependabot などの PR のブランチ）ではビルドしない
  - Build variables: **何も設定しない**。とくに `VITE_COLLECT_URL`・`VITE_CONTACT_URL`・`VITE_AD_ORIGIN`・`VITE_CONTACT_EMAIL` を入れると外部送信が始まるので入れない（DEC-004・DEC-013）
  - Node は Cloudflare のビルド環境の既定（24 系）、pnpm はリポジトリ直下の `packageManager`（corepack）で決まる。依存は自動で入る
- **検査が落ちたときにデプロイされないこと**: Cloudflare の文書には、ビルドコマンドが失敗したら Deploy command を動かさない、とは書かれていない。ただ `dist/` はコミットしないので、検査が落ちると `dist` ができず、`wrangler deploy` は「assets.directory がない」で失敗する（手元で確認）。
- **初回のビルドで確かめること**（文書に書かれていないもの）: Root directory が `apps/web` のとき、リポジトリ直下の `pnpm-lock.yaml` でワークスペース全体の依存が入るか。入らなければ、Build variables に `SKIP_DEPENDENCY_INSTALL=1` を入れ、Build command を `cd ../.. && pnpm install --frozen-lockfile && pnpm run check && pnpm --filter @ooya/web build` に変えて、ここを直す。手元では、まっさらな複製の `apps/web` で `pnpm install --frozen-lockfile` → Build command → `npx wrangler deploy --dry-run` が通り、ワークスペース全体に依存が入るのを確かめた（2026-12-16）。
- **トークン**: デプロイ用の API トークンは Cloudflare 側で持つ。GitHub の Secrets（`CLOUDFLARE_API_TOKEN`・`CLOUDFLARE_ACCOUNT_ID`）は要らなくなった。接続のとき（2026-12-16）は、同じアカウントにあった既存のビルド用トークン（別のプロジェクトと共用）を選んだ。このプロジェクト専用にしたいときは、Settings → Builds → API token で「Create new token」に変える。
- **接続（2026-12-16）**: ダッシュボードで上の設定のとおり接続した（Preview builds はオフ、Build variables は空、Build watch paths は既定の `*`）。なお、リポジトリは非公開に変わっていて、makomo-oss では取得できない。
- **失ったもの**: これまでの「main の CI（E2E を含む）が通ったら公開」という条件はなくなった。ビルドコマンドで lint・型・単体テストは通るが、E2E（Playwright）は Cloudflare では走らないので、E2E が落ちても公開される。GitHub の CI は今までどおり走るので、落ちたら直して push しなおす。
- 計画 T5-08 の「PR ごとのプレビュー」「本番は手動承認」「ロールバックの手順」はまだ入れていない（ロールバックはダッシュボードの Deployments から前の版に戻せる）。

## DEC-013 2026-12-15 公開先を Cloudflare Workers（landlord.withub.jp）に移す（D-02 の本体ドメインを決定）
- ユーザーの指示で、本体を `https://landlord.withub.jp/`（withub.jp のサブドメイン。Workers のカスタムドメイン）で公開する。D-02 のうち本体のドメインはこれで決定。広告用のドメインは未決のまま。
- **出す範囲は画面だけ**（2026-12-15 ユーザーが選択）。GitHub Pages 版と同じビルドを Workers の Static Assets で配る（`apps/web/wrangler.jsonc`。Worker のコードは持たない）。解析 `/collect`・お問い合わせ `/contact`・広告は、これまでどおり送り先を設定しないので動かず、通信もしない。外部送信の先は増えないので、設計書・CSP・「外部送信について」は変えない。`apps/worker` はデプロイしない（D-04・D-06 が決まったら、assets を持たせて同じ名前で出しかえる）。
- **ヘッダー**: CSP（meta では使えない `frame-ancestors 'none'` を含む）・HSTS などを `dist/_headers` で付ける。Workers では index.html を `/` で配るので、`Cache-Control: no-cache` を `/` にも付けた。meta の CSP も残す。
- **デプロイ**: GitHub Actions（`.github/workflows/deploy.yml`）が、main の CI が通ったら `wrangler deploy` する（2026-12-15 ユーザーが「GitHub から自動で」を選択）。`workers.dev` とプレビュー URL は使わない。Cloudflare の API トークンとアカウント ID は GitHub の Secrets（`CLOUDFLARE_API_TOKEN`・`CLOUDFLARE_ACCOUNT_ID`）に置き、リポジトリには書かない（D-03 の一部）。計画 T5-08 の「PR ごとのプレビュー」と「本番は手動承認」はまだ入れていない（承認が要るなら GitHub の environment `production` に承認者を設定する）。
- **GitHub Pages は止める**（ユーザーの指示）。`pages.yml` を `deploy.yml` に置きかえ、Cloudflare 版が動くのを確かめてから Pages の公開を外す。→ 2026-12-16 ユーザーが「GitHub Pages はもう使わない」と決めた。Pages のサイトはすでに外れていた（API で 404、`withub-project.github.io/Wit-LANDLORD/` も 404。リポジトリを非公開にしたため）。公開先は `https://landlord.withub.jp/` だけ。
- ゾーンの設定（P-06: Rocket Loader・Email Address Obfuscation など、ページにスクリプトを差しこむ機能）は、公開後に配られた index.html がビルドと同じかどうかで確かめる。確かめるときは、ブラウザの User-Agent を付けて取る（付けないと差しこまれないことがある）。
- **初回のデプロイ（2026-12-15）**: 手元から `wrangler deploy` で出し、`https://landlord.withub.jp/` が 200 で返り、ヘッダー（CSP・HSTS など）が付くのを確かめた。ただし、ブラウザで開くと Cloudflare Web Analytics のビーコン（`static.cloudflareinsights.com` のスクリプト）が index.html に差しこまれていた。CSP が読みこみを止めるので送信は起きないが、P-06 の確認は不合格。CSP に許可を足すのではなく、Cloudflare 側で Web Analytics の自動差しこみを切る（ユーザーが行う）。切ったら、User-Agent を付けて取った index.html がビルドと同じかをもう一度確かめる。
- GitHub Actions からの自動デプロイは、`CLOUDFLARE_API_TOKEN`・`CLOUDFLARE_ACCOUNT_ID` が Secrets に登録されるまで、デプロイを飛ばして警告を出す。→ DEC-014 で Workers Builds に切り替え、`deploy.yml` は消した。

## DEC-012 2026-12-15 Issue #10（修正2）: ヘッダーの高さ・昼の配色・フッターの出典・文言・大きな出費の「その他」
- ユーザーの Issue #10 の指示で、次のように変えた。設計書もあわせて書きかえた。
  - **ヘッダーの高さ**: 上に固定するヘッダー（サイト名とロゴの行＋手順バー）を以前の1.5倍にした（PC 98px → 147px、スマホ 89px → 134px）。サイト名の文字は PC 23px → 30px、スマホ 18px → 幅に合わせて 18〜22px（幅360pxでもロゴと並べて横にはみ出さない大きさ）。ロゴは PC 32px → 44px（スマホは 25px のまま）。手順バーのボタンも少し高くした（PC 40px → 46px、スマホ 40px → 52px）。見出しへ移るときの上の余白（scroll-padding-top）もあわせて広げた。
  - **昼の配色**: 背景を真っ白 #fff から生成り色 #f5f3ee に、うすい面（--soft）を #f3f4f2 から #ebe8e1 にした。文字・判定・たたみなどの色は変えない（axe のコントラスト検査で確認）。
  - **フッターの出典の段落を削除**: 「金利の初期値と地域別の利回りは2026年12月時点の公表値を参考にした…税理士の確認前です。」の段落を消した。設計書8章の「初期値の出典と時点をフッターに書く」も外した。出典と時点は画面には出なくなった（記録は仕様書・`packages/core/src/engine/constants.ts` のコメントに残る）。
  - **ローン金利の説明**: 「投資用ローンは住宅ローンよりも高めです。予定している金融機関の金利を入れてください。」に変えた（DEC-010 の文言をさらに変更。よくある質問の答えと同じ文言）。
  - **よくある質問「税金の計算は正確ですか。」の答え**: 「どの名義でも概算です。2026年分・2027年分の制度をもとにした仮の値です。」に変えた（「税理士の確認前です」を外した）。
  - **これからの大きな出費**: 選択肢の最後に「その他」を足した（6種 → 7種）。選ぶと助言・未来の年表に「その他」として出る。

## DEC-011 2026-12-15 アイコン（ファビコン・ホーム画面用）を新しいロゴにする
- ユーザーの指示で、ファビコン（`apps/web/public/favicon.png`、64×64）とホーム画面用のアイコン（`apple-touch-icon.png`、180×180）を、受け取ったロゴ（「Wit」の下に「LANDLORD」）に替えた。原本は `assets/brand/wit-landlord-logo-icon.png` に無変更で置いた。
- 原本は背景が透明なので、ロゴを切り抜いて白地の正方形（余白はロゴの幅の約6%ずつ）に置いてから縮めた。iPhone のホーム画面は透明の部分を黒く塗るので、従来と同じく白地で不透明にしている。
- ヘッダー・フッターのロゴ（`logo.png`）と OGP 画像は変えていない。

## DEC-010 2026-12-13 Issue #8（修正1）: ヘッダー・案内のページ・設定・夜の配色・文字の太さ
- ユーザーの Issue #8 の指示で、設計書3章「画面の共通ルール」「見た目」と違う形にした。設計書もあわせて書きかえた。
  - **ヘッダー**: 左に「大家さんになる前に」（文字を 17px → 23px、スマホは 18px）、右に Wit LANDLORD のロゴ（高さ 32px、スマホは 25px）。ロゴを押すとホーム（背景 #why）へ移る。プライバシーの一文はサイト名の右に残す（スマホでは従来どおり隠す）。右上の「お問い合わせ」は外した（フッターから開ける）。手順バーとあわせ、どの画面でも上に固定するのは従来どおり。
  - **ロゴ**: ユーザーから受け取った PNG（2000×2000）を `assets/brand/wit-landlord-logo.png` に置き、白地を透明にして切り抜いたもの（549×96）を `apps/web/public/logo.png` にした。夜の配色ではロゴを少し明るく表示する（`filter: brightness(1.25)`）。D-10 はこれで決定とする。
  - **案内のページ**: 使い方（#guide）・よくある質問（#faq）・このサイトについて（#about）・サイト利用について（#terms）・設定（#settings）を、手順バーとは別の画面として足した。フッターの先頭に、これらとプライバシーポリシー・お問い合わせ・外部送信についての8つの案内を並べる（ホーム画面の下にも出る）。新しい画面では解析の screen_view を送らない（送る項目を増やさない）。文面は設計書・仕様書・フッターの注意書きから作った下書きで、とくに「サイト利用について」は人の確認が要る。
  - **設定**: 画面の色（自動（端末に合わせる）／昼／夜）だけを置く（2026-12-13 ユーザーが選択）。選んだ値は localStorage の ooya-v1 の `theme` に保存する（端末に保存する項目が1つ増える。外には送らない。ユーザーが保存を了承）。
  - **夜の配色**: 背景 #14171c → #1f2329、文字 #eef0f2 → #e1e4e8 など、真っ黒と真っ白の差をやわらげた。判定の色・たたみなどの色は試作版のまま。
  - **文字の太さ**: 本文を 400 → 500、「次へ」のボタン（手順を進めるボタン）を 700 → 900 にした。読みこむ書体の太さ（400・500・700・900）は変えない。
  - **ローンの金利の説明**: 「投資用ローンは住宅ローンよりも高めです。予定してある金融機関の金利を適用してください。」に変えた（試作版の文言と違う）。

## DEC-009 2026-12-12 E2E のテスト用サーバー
- Vite 8 の preview は同じプロジェクトで2つ同時に動かせないので、E2E は小さな静的サーバー（`e2e/serve.mjs`）で配る。4173 が GitHub Pages と同じビルド、4174 が解析・お問い合わせを有効にしたビルド（送り先はテストの中でまねる）。
- http で配るテストでは、WebKit が CSP の `upgrade-insecure-requests` により「#」だけの移動まで https に変えて失敗する。テスト用サーバーでだけ、この1語を外して配る。本番（https）では起きない。

## DEC-008 2026-12-12 「外部送信について」とプライバシーポリシーは画面の中のページにする
- 設計書は別の静的ページを想定しているが、単一の index.html にまとめるため、`#external`・`#privacy` の画面として置く。中身は `packages/schema` のイベント定義とビルド時の設定から作るので、実際の送信と食いちがわない。
- 背景の画面の自由記入欄に「この欄の文章も、端末の外には送りません。」を加えた（試作版にはない）。

## DEC-007 2026-12-12 入力の大きさに上限を設ける
- 性質テストで、極端な入力（金利 14,597% など）で計算があふれ、文章に「Infinity」が出ることがわかった。また年収0のとき、返済比率の文章が「−Infinity%」になった。
- `norm` で、数字の大きさを ±1,000億円（1e7 万円）に、金利を 0〜30% に収める。返済比率の割り算は年収を1以上として計算する。ふつうの入力では試作版と同じ結果になる（ゴールデンのテストで確認）。

## DEC-006 2026-12-12 年の位置が小数のときは切り捨てる
- 試作版は「大きな出費が何年後か」などに小数（例: 2.5）が入ると、年ごとの表の範囲外を読んで止まる。
- `at()`（`packages/core/src/engine/util.ts`）で、年を切り捨てて 1〜表の長さに収める。整数のときは試作版と同じ。

## DEC-005 2026-12-12 TypeScript は 6.0 系を使う
- 計画では TypeScript の版を決めていなかった。最新の 7.0 は typescript-eslint（8.75）がまだ対応していない（対応範囲は 6.1 未満）。
- 6.0.3 に固定する。typescript-eslint が対応したら上げる。

## DEC-004 2026-12-12 公開先は GitHub Pages（D-02 の一部を決定）
- ユーザーの指示で、まず GitHub Pages（`https://withub-project.github.io/Wit-LANDLORD/`）で公開する。
- GitHub Pages は静的ファイルしか置けず、レスポンスヘッダーも付けられない。そのため次のようにする。
  - **CSP** はヘッダーではなく `<meta http-equiv="Content-Security-Policy">` で付ける。meta では `frame-ancestors` が使えないので、ほかのサイトの枠の中に表示されることは止められない（判定ツールは入力を外に出さないので、被害は表示の乗っ取りにとどまる）。Cloudflare に移したときは `_headers` で付ける。
  - **アクセス解析・お問い合わせ・広告** は、送り先（`/collect`・`/contact`・広告用ドメイン）がビルド時に設定されたときだけ動く。GitHub Pages 版では設定しないので、どれも動かず、通信もしない。「外部送信について」のページも、この状態（書体の取得だけ）を書く。
  - サーバー機能（`apps/worker`）と広告用ページ（`apps/ad-frame`）のコードとテストは作っておき、D-02・D-03 が決まったら Cloudflare に出せるようにする。
- お問い合わせ画面は「準備中」と表示し、フォームは送れない状態で置く（窓口のメールアドレスは D-06 で未決）。

## DEC-003 2026-12-12 解析の送信先などはビルド時の設定にする
- `VITE_COLLECT_URL`・`VITE_CONTACT_URL`・`VITE_AD_ORIGIN` が空なら、その機能を無効にする。CSP の `connect-src`・`frame-src` も、設定したものだけを許す（設定がなければ `'none'`）。

## DEC-002 2026-12-12 D-01 決定: 資料を公開リポジトリに置く
- 設計書・仕様書・試作版・ロゴを `docs/source/`・`reference/`・`assets/` に置いてよい（ユーザーがコミット・プッシュを許可）。

## DEC-001 2026-12-12 ゴールデンの比べ方
- 試作版の判断エンジンを `node:vm` で動かした結果と、相対誤差 1e-9 で比べる（`tools/golden/extract-numbers.mjs`）。
- 設計書9章の表の NPV と「売る年の通算」は、小数点以下を0の方向に切り捨てた値（計画 R-01）。テストでも `Math.trunc` で比べる。
