import { NextResponse, type NextRequest } from 'next/server'
import type { EmailOtpType } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'

function safeNextPath(value: string | null) {
  if (!value || !value.startsWith('/') || value.startsWith('//')) return '/'
  return value
}

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl
  const code = searchParams.get('code')
  const tokenHash = searchParams.get('token_hash')
  const type = searchParams.get('type') as EmailOtpType | null
  const next = safeNextPath(searchParams.get('next'))
  const providerError = searchParams.get('error_description') || searchParams.get('error')

  if (providerError || (!code && !tokenHash)) {
    console.error('[auth/callback] Missing code/token or provider error', providerError)
    return NextResponse.redirect(`${origin}/?auth_error=1`)
  }

  const supabase = await createClient()
  // メールリンクは token_hash 形式にすると、リンクを送ったブラウザと
  // 別の端末・アプリで開いてもログインできる（PKCEのcodeは同一ブラウザ必須）。
  const { error } = tokenHash
    ? await supabase.auth.verifyOtp({ type: type ?? 'email', token_hash: tokenHash })
    : await supabase.auth.exchangeCodeForSession(code as string)

  if (error) {
    console.error('[auth/callback] session exchange failed', error)
    return NextResponse.redirect(`${origin}/?auth_error=1`)
  }

  return NextResponse.redirect(`${origin}${next}`)
}
