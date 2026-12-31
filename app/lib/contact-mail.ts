import nodemailer from 'nodemailer'
import { CONTACT_CATEGORIES, type ContactInput } from './contact'

// お問い合わせの運営宛先
export const CONTACT_TO_EMAIL = 'travel.voices.mail@gmail.com'

export interface ContactEmail {
  from: string
  to: string
  replyTo?: string
  subject: string
  text: string
}

function categoryLabel(value: string): string {
  return CONTACT_CATEGORIES.find((c) => c.value === value)?.label ?? value
}

function bodyLines(input: ContactInput): string[] {
  return [
    `お名前: ${input.name}`,
    `メールアドレス: ${input.email}`,
    `お問い合わせ種別: ${categoryLabel(input.category)}`,
    `件名: ${input.subject}`,
    '',
    'お問い合わせ内容:',
    input.message,
  ]
}

// 運営宛メール（返信先はユーザー入力アドレス）
export function buildOperatorEmail(input: ContactInput, from: string): ContactEmail {
  return {
    from,
    to: CONTACT_TO_EMAIL,
    replyTo: input.email,
    subject: `【travelvoices お問い合わせ】${input.subject}`,
    text: ['travelvoicesへお問い合わせがありました。', '', ...bodyLines(input)].join('\n'),
  }
}

// ユーザー宛の控えメール（自動返信）
export function buildReceiptEmail(input: ContactInput, from: string): ContactEmail {
  return {
    from,
    to: input.email,
    subject: '【travelvoices】お問い合わせを受け付けました',
    text: [
      `${input.name} 様`,
      '',
      'travelvoicesへのお問い合わせありがとうございます。',
      '以下の内容で受け付けました。内容を確認のうえ、担当者よりご連絡いたします。',
      '',
      '----- お問い合わせ内容の控え -----',
      ...bodyLines(input),
      '----------------------------------',
      '',
      '※このメールは自動送信です。このメールへの返信でもご連絡いただけます。',
      'travelvoices',
    ].join('\n'),
  }
}

export type ContactMailResult = 'sent' | 'skipped' | 'failed'

// 送信に使うGmailアドレス（環境変数で上書き可）
export function contactGmailAddress(): string {
  return process.env.CONTACT_GMAIL_ADDRESS || CONTACT_TO_EMAIL
}

export interface MailTransporter {
  sendMail: (mail: ContactEmail) => Promise<unknown>
}

// Gmail SMTP（アプリパスワード）で運営宛＋ユーザー控えを送信する。
// GMAIL_APP_PASSWORD未設定時は 'skipped'（DB保存のみで画面は壊さない）。
export async function sendContactEmails(
  input: ContactInput,
  transporter?: MailTransporter,
): Promise<ContactMailResult> {
  const appPassword = process.env.GMAIL_APP_PASSWORD
  if (!transporter && !appPassword) return 'skipped'
  const address = contactGmailAddress()
  const from = `travelvoices <${address}>`
  const mailer =
    transporter ??
    nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 465,
      secure: true,
      auth: { user: address, pass: appPassword },
    })
  const emails = [buildOperatorEmail(input, from), buildReceiptEmail(input, from)]
  try {
    for (const email of emails) {
      await mailer.sendMail(email)
    }
    return 'sent'
  } catch {
    return 'failed'
  }
}
