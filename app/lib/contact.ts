export const CONTACT_CATEGORIES = [
  { value: 'technical', label: '技術的な問題' },
  { value: 'payment', label: '支払い・決済について' },
  { value: 'account', label: 'アカウントについて' },
  { value: 'content', label: 'コンテンツについて' },
  { value: 'other', label: 'その他' },
] as const

export interface ContactInput {
  name: string
  email: string
  category: string
  subject: string
  message: string
  agreed: boolean
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// 問題があればシンプルなエラーメッセージ、なければnullを返す
export function validateContactInput(input: Partial<ContactInput>): string | null {
  const name = (input.name ?? '').trim()
  const email = (input.email ?? '').trim()
  const category = (input.category ?? '').trim()
  const subject = (input.subject ?? '').trim()
  const message = (input.message ?? '').trim()

  if (!name || !email || !category || !subject || !message) {
    return '必須項目をすべて入力してください'
  }
  if (!EMAIL_PATTERN.test(email)) {
    return 'メールアドレスの形式を確認してください'
  }
  if (!CONTACT_CATEGORIES.some((c) => c.value === category)) {
    return 'お問い合わせ種別を選んでください'
  }
  if (name.length > 100 || email.length > 254 || subject.length > 200 || message.length > 5000) {
    return '入力が長すぎます'
  }
  if (!input.agreed) {
    return 'プライバシーポリシーへの同意が必要です'
  }
  return null
}

export function normalizeContactInput(input: Partial<ContactInput>): ContactInput {
  return {
    name: (input.name ?? '').trim(),
    email: (input.email ?? '').trim().toLowerCase(),
    category: (input.category ?? '').trim(),
    subject: (input.subject ?? '').trim(),
    message: (input.message ?? '').trim(),
    agreed: !!input.agreed,
  }
}
