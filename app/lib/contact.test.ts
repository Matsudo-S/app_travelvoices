import { validateContactInput, normalizeContactInput } from './contact'

const valid = {
  name: '松戸',
  email: 'you@example.com',
  category: 'other',
  subject: '質問です',
  message: '内容です',
  agreed: true,
}

describe('contact validation', () => {
  it('正常な入力は通る', () => {
    expect(validateContactInput(valid)).toBeNull()
  })
  it('必須項目が空ならエラー', () => {
    expect(validateContactInput({ ...valid, name: ' ' })).toBe('必須項目をすべて入力してください')
    expect(validateContactInput({ ...valid, message: '' })).toBe('必須項目をすべて入力してください')
  })
  it('メール形式が不正ならエラー', () => {
    expect(validateContactInput({ ...valid, email: 'not-an-email' })).toBe('メールアドレスの形式を確認してください')
  })
  it('種別が不正ならエラー', () => {
    expect(validateContactInput({ ...valid, category: 'unknown' })).toBe('お問い合わせ種別を選んでください')
  })
  it('同意なしはエラー', () => {
    expect(validateContactInput({ ...valid, agreed: false })).toBe('プライバシーポリシーへの同意が必要です')
  })
  it('正規化で空白除去と小文字化', () => {
    expect(normalizeContactInput({ ...valid, email: ' You@Example.COM ' }).email).toBe('you@example.com')
  })
})
