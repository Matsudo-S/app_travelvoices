import {
  CONTACT_TO_EMAIL,
  buildOperatorEmail,
  buildReceiptEmail,
  normalizeAppPassword,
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
    expect(mail.replyTo).toBe('you@example.com')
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
  it('アプリパスワードの空白（4文字区切り）を除去する', () => {
    expect(normalizeAppPassword('abcd efgh ijkl mnop')).toBe('abcdefghijklmnop')
    expect(normalizeAppPassword(' abcd\tefgh\n')).toBe('abcdefgh')
    expect(normalizeAppPassword(undefined)).toBe('')
    expect(normalizeAppPassword('   ')).toBe('')
  })
  it('GMAIL_APP_PASSWORD未設定ならskipped', async () => {
    const prev = process.env.GMAIL_APP_PASSWORD
    delete process.env.GMAIL_APP_PASSWORD
    await expect(sendContactEmails(input)).resolves.toBe('skipped')
    if (prev) process.env.GMAIL_APP_PASSWORD = prev
  })
  it('Gmail SMTPで2通送信しsent、失敗でfailed', async () => {
    const sendMail = jest.fn().mockResolvedValue({})
    await expect(sendContactEmails(input, { sendMail })).resolves.toBe('sent')
    expect(sendMail).toHaveBeenCalledTimes(2)
    expect(sendMail.mock.calls[0][0].from).toBe(
      'travelvoices <travel.voices.mail@gmail.com>',
    )
    expect(sendMail.mock.calls[0][0].to).toBe('travel.voices.mail@gmail.com')
    expect(sendMail.mock.calls[1][0].to).toBe('you@example.com')
    const ng = jest.fn().mockRejectedValue(new Error('smtp error'))
    await expect(sendContactEmails(input, { sendMail: ng })).resolves.toBe('failed')
  })
})
