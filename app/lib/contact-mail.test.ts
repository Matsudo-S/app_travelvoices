import {
  CONTACT_TO_EMAIL,
  buildOperatorEmail,
  buildReceiptEmail,
  sendContactEmails,
} from './contact-mail'

const input = {
  name: '松戸',
  email: 'you@example.com',
  category: 'payment',
  subject: '決済について',
  message: '質問の本文です',
  agreed: true,
}

describe('contact mail', () => {
  it('運営宛は travel.voices.mail@gmail.com で reply-to がユーザー', () => {
    const mail = buildOperatorEmail(input, 'from@example.com')
    expect(CONTACT_TO_EMAIL).toBe('travel.voices.mail@gmail.com')
    expect(mail.to).toBe('travel.voices.mail@gmail.com')
    expect(mail.reply_to).toBe('you@example.com')
    expect(mail.text).toContain('松戸')
    expect(mail.text).toContain('質問の本文です')
    expect(mail.text).toContain('支払い・決済について')
  })
  it('控えメールはユーザー宛で受付完了と内容を含む', () => {
    const mail = buildReceiptEmail(input, 'from@example.com')
    expect(mail.to).toBe('you@example.com')
    expect(mail.subject).toContain('受け付けました')
    expect(mail.text).toContain('控え')
    expect(mail.text).toContain('質問の本文です')
  })
  it('RESEND_API_KEY未設定ならskipped', async () => {
    const prev = process.env.RESEND_API_KEY
    delete process.env.RESEND_API_KEY
    const fetchFn = jest.fn()
    await expect(sendContactEmails(input, fetchFn as never)).resolves.toBe('skipped')
    expect(fetchFn).not.toHaveBeenCalled()
    if (prev) process.env.RESEND_API_KEY = prev
  })
  it('APIキーありで2通送信しsent、失敗でfailed', async () => {
    process.env.RESEND_API_KEY = 'test-key'
    const okFetch = jest.fn().mockResolvedValue({ ok: true })
    await expect(sendContactEmails(input, okFetch as never)).resolves.toBe('sent')
    expect(okFetch).toHaveBeenCalledTimes(2)
    const ngFetch = jest.fn().mockResolvedValue({ ok: false })
    await expect(sendContactEmails(input, ngFetch as never)).resolves.toBe('failed')
    delete process.env.RESEND_API_KEY
  })
})
