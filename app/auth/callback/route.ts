import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'

function safeNextPath(value: string | null) {
  if (!value || !value.startsWith('/') || value.startsWith('//')) return '/'
  return value
}

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl
  const code = searchParams.get('code')
  const next = safeNextPath(searchParams.get('next'))
  const providerError = searchParams.get('error_description') || searchParams.get('error')

  if (providerError || !code) {
    console.error('[auth/callback] Missing code or provider error', providerError)
    return NextResponse.redirect(`${origin}/?auth_error=1`)
  }

  const supabase = await createClient()
  const { error } = await supabase.auth.exchangeCodeForSession(code)

  if (error) {
    console.error('[auth/callback] exchangeCodeForSession failed', error)
    return NextResponse.redirect(`${origin}/?auth_error=1`)
  }

  return NextResponse.redirect(`${origin}${next}`)
}
