// お問い合わせの画面（設計書3章「お問い合わせ画面」）。
// 文面は端末にも保存せず（この画面の中だけで持つ）、送信したら消す。判定ツールの入力は自動では入らない。
import { CONTACT_KINDS, CONTACT_LIMITS, charCount, validateContact, type ContactErrors } from '@ooya/schema';
import { useState } from 'preact/hooks';
import { config } from '../config';
import { contactEnabled, sendContact } from '../net/contact';
import { track } from '../net/analytics';
import { ScreenHeading } from '../ui';

const empty = { name: '', email: '', kind: '', body: '', agree: false, hp: '' };

export function Contact({ back }: { back: () => void }) {
  const [v, setV] = useState(empty);
  const [errors, setErrors] = useState<ContactErrors>({});
  const [phase, setPhase] = useState<'edit' | 'sending' | 'done' | 'failed'>('edit');
  const [receipt, setReceipt] = useState('');
  const enabled = contactEnabled();
  const left = CONTACT_LIMITS.body - charCount(v.body);
  const upd = (k: keyof typeof empty) => (e: Event) => {
    const t = e.currentTarget as HTMLInputElement;
    setV({ ...v, [k]: t.type === 'checkbox' ? t.checked : t.value });
  };
  const submit = async (e: Event) => {
    e.preventDefault();
    if (!enabled || phase === 'sending') return;
    const c = validateContact(v);
    if (!c.ok) {
      setErrors(c.errors);
      const first = Object.keys(c.errors)[0];
      if (first) document.getElementById(`c-${first}`)?.focus();
      return;
    }
    setErrors({});
    setPhase('sending');
    const r = await sendContact({ ...c.value, hp: v.hp });
    if (r.ok) {
      setReceipt(r.receipt);
      setV(empty);
      setPhase('done');
      track('contact_sent');
    } else setPhase('failed');
  };
  const err = (k: keyof ContactErrors) =>
    errors[k] ? (
      <p class="err" id={`e-${k}`}>
        {errors[k]}
      </p>
    ) : null;
  return (
    <section class="st" id="s-contact">
      <ScreenHeading level={1}>お問い合わせ</ScreenHeading>
      <div class="card">
        <p class="eg">
          物件や家計の数字を書かなくても回答できます。判定ツールに入れた内容は、このフォームには自動で入りません。
        </p>
        <p class="sm">ワンルームマンションの販売など、営業のご連絡には使わないでください。</p>
        <ul class="sm sub cnotes">
          <li>
            内容を確認のうえ、必要に応じてご入力のメールアドレスへご返信します。返信までお時間をいただく場合があります。
          </li>
          <li>このサイトでは、投資判断・税務に関する個別のご相談にはお答えできません。</li>
          <li>
            ご入力いただいた情報は<a href="/privacy">プライバシーポリシー</a>に従って取り扱います。
          </li>
        </ul>
        {!enabled ? (
          <div class="note" role="status">
            <b>お問い合わせの受け付けは準備中です。</b>
            <p>いまはフォームから送ることができません。受け付けを始めたら、この画面でお知らせします。</p>
          </div>
        ) : null}
        {phase === 'done' ? (
          <div class="note ok" role="status">
            <b>送信しました。</b>
            {receipt ? (
              <p>
                受付番号は <span class="nw receipt">{receipt}</span> です。{config.replyDays}
                営業日以内に返信します。
              </p>
            ) : (
              <p>お問い合わせを受け付けました。内容を確認のうえ、必要に応じてご連絡いたします。</p>
            )}
          </div>
        ) : null}
        {phase === 'failed' ? (
          <div class="note" role="alert">
            <b>送信できませんでした。</b>
            <p>
              書いた内容は残っています。時間をおいて「もう一度送る」を押してください。
              {config.contactEmail ? <>メールでも受け付けています：{config.contactEmail}</> : null}
            </p>
          </div>
        ) : null}
        <form class="cform" onSubmit={submit} noValidate>
          <fieldset disabled={!enabled}>
            <legend class="vh">お問い合わせの内容</legend>
            <div class="f">
              <label htmlFor="c-name">お名前（ニックネーム可・必須）</label>
              <input
                id="c-name"
                autoComplete="name"
                required
                maxLength={CONTACT_LIMITS.name}
                value={v.name}
                onInput={upd('name')}
                aria-invalid={!!errors.name}
                aria-describedby={errors.name ? 'e-name' : undefined}
              />
              {err('name')}
            </div>
            <div class="f">
              <label htmlFor="c-email">メールアドレス（返信先・必須）</label>
              <input
                id="c-email"
                type="email"
                autoComplete="email"
                required
                maxLength={CONTACT_LIMITS.email}
                value={v.email}
                onInput={upd('email')}
                aria-invalid={!!errors.email}
                aria-describedby={errors.email ? 'e-email' : undefined}
              />
              {err('email')}
            </div>
            <div class="f">
              <label htmlFor="c-kind">お問い合わせの種類（必須）</label>
              <select
                id="c-kind"
                required
                value={v.kind}
                onChange={upd('kind')}
                aria-invalid={!!errors.kind}
                aria-describedby={errors.kind ? 'e-kind' : undefined}
              >
                <option value="">選んでください</option>
                {CONTACT_KINDS.map((k) => (
                  <option value={k} key={k}>
                    {k}
                  </option>
                ))}
              </select>
              {err('kind')}
            </div>
            <div class="f wide">
              <label htmlFor="c-body">
                内容（必須・{CONTACT_LIMITS.body.toLocaleString('ja-JP')}字まで）
              </label>
              <textarea
                id="c-body"
                required
                value={v.body}
                onInput={upd('body')}
                aria-invalid={!!errors.body}
                aria-describedby={`c-left${errors.body ? ' e-body' : ''}`}
              />
              <p class={`sm ${left < 0 ? 'err' : 'sub'}`} id="c-left" aria-live="polite">
                {left >= 0
                  ? `残り${left.toLocaleString('ja-JP')}字`
                  : `${(-left).toLocaleString('ja-JP')}字多すぎます`}
              </p>
              {err('body')}
            </div>
            <div class="hp" aria-hidden="true">
              <label htmlFor="c-hp">この欄は空のままにしてください</label>
              <input id="c-hp" tabIndex={-1} autoComplete="off" value={v.hp} onInput={upd('hp')} />
            </div>
            <div class="f wide">
              <label class="chk">
                <input
                  id="c-agree"
                  type="checkbox"
                  checked={v.agree}
                  onChange={upd('agree')}
                  aria-describedby={errors.agree ? 'e-agree' : undefined}
                />
                <span>
                  <a href="/privacy">プライバシーポリシー</a>に同意します（必須）
                </span>
              </label>
              {err('agree')}
            </div>
            <p class="row">
              <button type="button" class="btn b" onClick={back}>
                戻る
              </button>
              <button type="submit" class="btn" disabled={phase === 'sending'}>
                {phase === 'sending' ? '送信しています' : phase === 'failed' ? 'もう一度送る' : '送信する'}
              </button>
            </p>
          </fieldset>
        </form>
        {!enabled ? (
          <p class="row">
            <button type="button" class="btn b" onClick={back}>
              戻る
            </button>
          </p>
        ) : null}
      </div>
    </section>
  );
}
