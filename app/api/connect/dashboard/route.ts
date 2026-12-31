import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { getStripe } from '@/lib/stripe'
import { getConnectState } from '@/lib/connect-server'

// Express ダッシュボードへのログインリンクを発行する。
export async function POST() {
  const stripe = getStripe()
  if (!stripe) return NextResponse.json({ error: 'unavailable' }, { status: 503 })

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })

  const state = await getConnectState(user.id)
  if (!state?.accountId) return NextResponse.json({ error: 'not started' }, { status: 400 })

  const link = await stripe.accounts.createLoginLink(state.accountId)
  return NextResponse.json({ url: link.url })
}
