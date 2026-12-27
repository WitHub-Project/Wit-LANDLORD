// 「外部送信について」と「プライバシーポリシー」（設計書8章「公表」）。
// 送信先と送る中身は、実際の設定（config）と解析の定義（@ooya/schema）から作るので、実際の通信と食い違わない。
import { COMMON_FIELDS_DOC, EVENT_DOCS } from '@ooya/schema';
import { config } from '../config';
import { analyticsEnabled } from '../net/analytics';
import { contactEnabled, isAppsScript } from '../net/contact';
import { gaConfigured } from '../net/ga';
import { ScreenHeading } from '../ui';

export function BackRow({ back }: { back: () => void }) {
  return (
    <p class="row blk">
      <button type="button" class="btn b" onClick={back}>
        戻る
      </button>
    </p>
  );
}

export function External({ back }: { back: () => void }) {
  const a = analyticsEnabled();
  const ga = gaConfigured();
  const ad = config.adOrigin !== '';
  const c = contactEnabled();
  const gas = isAppsScript(config.contactUrl);
  return (
    <section class="st doc" id="s-external">
      <ScreenHeading level={1}>外部送信について</ScreenHeading>
      <div class="card">
        <p>
          このサイトが、利用者の端末から外部へ送る情報を、送信先・情報の中身・使う目的に分けて示します（電気通信事業法の外部送信規律に沿った公表）。
          <b>判定ツールに入れた数字・選択肢・自由記入と、判定・点数・助言は、どこにも送りません。</b>
          計算はすべて、あなたの端末の中で行います。
        </p>
        {a || ga || ad || c ? (
          <div class="scroll">
            <table class="doc-t">
              <thead>
                <tr>
                  <th>送信先</th>
                  <th>送る情報</th>
                  <th>目的</th>
                </tr>
              </thead>
              <tbody>
                {ga ? (
                  <tr>
                    <td>Google アナリティクス（Google LLC）</td>
                    <td>
                      開いた画面の種類（「あなた」「判断」「よくある質問」など）、開いた日時、このサイトに来る前のサイトのドメイン、端末ごと・開いた回ごとのランダムな番号と、通信に必ず付く情報（IPアドレスやブラウザの種類など）。Cookie
                      は使わず、Google のスクリプトも読みこみません
                    </td>
                    <td>どの画面がどれくらい使われているかを知り、サイトを良くするため</td>
                  </tr>
                ) : null}
                {a ? (
                  <tr>
                    <td>
                      このサイトの解析の窓口（/collect）。受け取ったあと、許可した項目だけを解析サービスに渡します
                    </td>
                    <td>下の「アクセス解析で送る情報」の表のとおり。IPアドレスは解析サービスに渡しません</td>
                    <td>どの画面がどれくらい使われているかを知り、サイトを良くするため</td>
                  </tr>
                ) : null}
                {ad ? (
                  <tr>
                    <td>広告用のページ（{config.adOrigin}）と、そこで広告を出す広告会社</td>
                    <td>
                      広告の枠の中で広告会社が集める閲覧情報。ページ本体の情報（入力・結果・画面の名前）は渡しません
                    </td>
                    <td>広告を表示し、サイトの運営費をまかなうため</td>
                  </tr>
                ) : null}
                {c && gas ? (
                  <tr>
                    <td>
                      Google Apps Script（Google
                      LLC）。ホームページ「Wit-Hub」（withub.jp）と共用のお問い合わせ窓口で、運営者が管理する
                      Google スプレッドシートに記録します
                    </td>
                    <td>
                      お問い合わせのフォームに書いた内容だけ（お名前・メールアドレス・種類・内容。送信ボタンを押したとき）と、通信に必ず付く情報（IPアドレスなど）
                    </td>
                    <td>お問い合わせを記録し、返信するため</td>
                  </tr>
                ) : null}
                {c && !gas ? (
                  <tr>
                    <td>このサイトのお問い合わせ窓口（/contact）</td>
                    <td>お問い合わせのフォームに書いた内容だけ（送信ボタンを押したとき）</td>
                    <td>お問い合わせに返信するため</td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        ) : null}
        {(!a && !ga) || !ad || !c ? (
          <p class="sm sub">
            {[!a && !ga ? 'アクセス解析' : '', !ad ? '広告' : '', !c ? 'お問い合わせの送信' : '']
              .filter(Boolean)
              .join('・')}
            は、いまは行っていません。始めるときは、この表を先に書きかえます。
          </p>
        ) : null}
        {a ? (
          <>
            <h2 class="blk-s">アクセス解析で送る情報</h2>
            <div class="scroll">
              <table class="doc-t">
                <thead>
                  <tr>
                    <th>イベント</th>
                    <th>送るとき</th>
                    <th>一緒に送る値</th>
                  </tr>
                </thead>
                <tbody>
                  {EVENT_DOCS.map((e) => (
                    <tr key={e.name}>
                      <td>{e.name}</td>
                      <td>{e.when}</td>
                      <td>{e.values}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p>どのイベントにも、次の情報が付きます。</p>
            <ul>
              {COMMON_FIELDS_DOC.map((x) => (
                <li key={x.key}>
                  <b>{x.key}</b>：{x.desc}
                </li>
              ))}
            </ul>
          </>
        ) : null}
        {a || ga || ad ? (
          <>
            <h2 class="blk-s">送信を止めたいとき</h2>
            <ul>
              {ga ? (
                <li>
                  Google アナリティクス：<a href="/settings">設定</a>
                  の「アクセス解析に協力する」を外すと、この端末からは送りません。ランダムな番号も消します。Google
                  での情報の扱いは
                  <a
                    href="https://policies.google.com/privacy?hl=ja"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Google プライバシーポリシー
                  </a>
                  をご覧ください。
                </li>
              ) : null}
              {a ? (
                <li>
                  アクセス解析：ブラウザの設定でこのサイトの保存データ（Cookie
                  とサイトデータ）を消すと、ランダムなIDも消えます。広告ブロックなどの拡張機能でも止められます。
                </li>
              ) : null}
              {ad ? (
                <li>広告：各広告会社の停止ページや、ブラウザの「トラッキング防止」の設定で止められます。</li>
              ) : null}
            </ul>
          </>
        ) : null}
        <p class="sm sub">
          上の表にない相手への送信は、ページのセキュリティ設定（Content-Security-Policy）で、ブラウザが止めます。
        </p>
        <BackRow back={back} />
      </div>
    </section>
  );
}

export function Privacy({ back }: { back: () => void }) {
  const c = contactEnabled();
  return (
    <section class="st doc" id="s-privacy">
      <ScreenHeading level={1}>プライバシーポリシー</ScreenHeading>
      <div class="card">
        <h2 class="blk-s">判定ツールに入れた内容</h2>
        <p>
          数字・選択肢・自由記入は、あなたの端末のブラウザの中（localStorage
          の「ooya-v1」）にだけ保存します。設定で選んだ画面の色も、同じ場所に保存します。サーバーには送らず、運営者も見ることができません。消したいときは、ブラウザの設定でこのサイトのデータを消してください。
        </p>
        <h2 class="blk-s">外部への送信</h2>
        <p>
          <a href="/external">外部送信について</a>のページに、送信先・送る情報・目的をまとめています。
        </p>
        <h2 class="blk-s">お問い合わせで受け取る情報</h2>
        {c && isAppsScript(config.contactUrl) ? (
          <ul>
            <li>受け取るもの：お名前（ニックネーム可）、メールアドレス、お問い合わせの種類、内容</li>
            <li>
              使い道：お問い合わせへの回答と、必要なご連絡のためだけに使います。ほかの目的には使わず、第三者に渡しません（法令にもとづく場合を除く）
            </li>
            <li>
              記録のしかた：フォームの送信内容は、Google LLC が提供する Google Apps Script
              を通じて、運営者が管理する Google
              スプレッドシートに記録し、あわせて運営者あてに通知メールとして送ります（ホームページ「Wit-Hub」のお問い合わせと同じ窓口です）
            </li>
            <li>保管期間：目的を果たしたあと、適切に削除します</li>
          </ul>
        ) : c ? (
          <ul>
            <li>受け取るもの：お名前（任意）、メールアドレス、お問い合わせの種類、内容</li>
            <li>
              使い道：お問い合わせへの返信と、そのための記録だけに使います。ほかの目的には使わず、第三者に渡しません（法令にもとづく場合を除く）
            </li>
            <li>保管期間：返信が終わったあと、決められた期間がすぎたら消します</li>
            <li>いたずら対策のため、送信元のIPアドレスを、元に戻せない形に変えて1時間だけ数えます</li>
          </ul>
        ) : (
          <p>
            いまは、お問い合わせの受け付けを行っていません。受け付けを始めるときに、受け取る情報・使い道・保管期間をここに書きます。
          </p>
        )}
        <h2 class="blk-s">このページの変更</h2>
        <p>送信先や扱いを変えるときは、先にこのページと「外部送信について」を書きかえます。</p>
        <BackRow back={back} />
      </div>
    </section>
  );
}
