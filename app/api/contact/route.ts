import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/service'
import { validateContactInput, normalizeContactInput } from '@/lib/contact'
import { sendContactEmails } from '@/lib/contact-mail'

// お問い合わせをDBへ保存し、運営宛メールとユーザー宛控えメールを送る。ログインは任意。
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null)
  if (!body) return NextResponse.json({ error: '入力内容を確認してください' }, { status: 400 })

  const error = validateContactInput(body)
  if (error) return NextResponse.json({ error }, { status: 400 })
  const input = normalizeContactInput(body)

  let userId: string | null = null
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    userId = user?.id ?? null
  } catch {
    userId = null
  }

  let saved = false
  const service = createServiceClient()
  if (service) {
    const { error: insertError } = await service.from('contact_messages').insert({
      user_id: userId,
      name: input.name,
      email: input.email,
      category: input.category,
      subject: input.subject,
      message: input.message,
    })
    saved = !insertError
  }

  // GMAIL_APP_PASSWORD未設定時は 'skipped' でDB保存のみ
  const mail = await sendContactEmails(input)

  if (!saved && mail !== 'sent') {
    return NextResponse.json(
      { error: '送信できませんでした。時間をおいてお試しください' },
      { status: 503 },
    )
  }
  return NextResponse.json({ ok: true, mail })
}
