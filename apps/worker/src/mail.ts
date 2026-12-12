// 担当者あてのメールの文面（mimetext）。送るのは利用者がフォームに書いた内容だけ
import { Mailbox, createMimeMessage } from 'mimetext/browser';
import type { ContactInput } from '@ooya/schema';

export interface MailAddrs {
  from: string;
  to: string;
}

export function buildMail(input: ContactInput, receipt: string, a: MailAddrs): string {
  const msg = createMimeMessage();
  msg.setSender({ name: '大家さんになる前に', addr: a.from });
  msg.setRecipient(a.to);
  // 返信先は利用者のアドレス（改行は検証で弾いている）
  msg.setHeader('Reply-To', new Mailbox(input.email));
  msg.setSubject(`[お問い合わせ ${receipt}] ${input.kind}`);
  msg.addMessage({
    contentType: 'text/plain',
    data: [
      `受付番号: ${receipt}`,
      `種類: ${input.kind}`,
      `お名前: ${input.name || '（なし）'}`,
      `メール: ${input.email}`,
      '',
      input.body,
    ].join('\n'),
  });
  return msg.asRaw();
}
