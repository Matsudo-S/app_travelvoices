import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { getStripe } from '@/lib/stripe'
import { ConnectDbError, getConnectStateStrict } from '@/lib/connect-server'

// Express ダッシュボードへのログインリンクを発行する。
export async function POST() {
  const stripe = getStripe()
  if (!stripe) {
    console.error('[connect] dashboard failed: kind=stripe_unavailable hint=STRIPE_SECRET_KEY is not set')
    return NextResponse.json({ error: 'stripe_unavailable' }, { status: 503 })
  }

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })

  try {
    const state = await getConnectStateStrict(user.id)
    if (!state?.accountId) return NextResponse.json({ error: 'not_started' }, { status: 400 })
    const link = await stripe.accounts.createLoginLink(state.accountId)
    return NextResponse.json({ url: link.url })
  } catch (e) {
    if (e instanceof ConnectDbError) {
      console.error(`[connect] dashboard failed: kind=${e.kind} code=${e.code ?? 'unknown'}`)
      return NextResponse.json({ error: e.kind }, { status: 503 })
    }
    const err = e as { type?: string; code?: string; message?: string }
    console.error(
      `[connect] dashboard failed: kind=stripe_error type=${err.type ?? 'unknown'} code=${err.code ?? 'unknown'} message=${err.message ?? 'unknown'}`
    )
    return NextResponse.json({ error: 'stripe_error', code: err.code ?? null }, { status: 502 })
  }
}
