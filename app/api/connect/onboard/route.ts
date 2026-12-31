import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { getStripe } from '@/lib/stripe'
import { getConnectState, saveConnectState } from '@/lib/connect-server'

// Stripe Connect Express の受け取り設定（ホスト型オンボーディング）へ送る。
// 口座情報・本人確認・二要素認証はすべてStripe側で完結する。
export async function POST(req: NextRequest) {
  const stripe = getStripe()
  if (!stripe) return NextResponse.json({ error: 'unavailable' }, { status: 503 })

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })

  const state = await getConnectState(user.id)
  let accountId = state?.accountId ?? null
  if (!accountId) {
    const account = await stripe.accounts.create({
      type: 'express',
      country: 'JP',
      email: user.email ?? undefined,
      capabilities: {
        card_payments: { requested: true },
        transfers: { requested: true },
      },
      metadata: { user_id: user.id },
    })
    accountId = account.id
    await saveConnectState(user.id, account)
  }

  const origin = req.nextUrl.origin
  const link = await stripe.accountLinks.create({
    account: accountId,
    type: 'account_onboarding',
    refresh_url: `${origin}/mypage?connect=refresh`,
    return_url: `${origin}/mypage?connect=return`,
  })
  return NextResponse.json({ url: link.url })
}
