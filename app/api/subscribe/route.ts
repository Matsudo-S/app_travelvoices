import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { getStripe } from '@/lib/stripe'
import { isSubscribablePrice } from '@/lib/price'
import { PLATFORM_FEE_RATE, isConnectEnabled } from '@/lib/connect'
import { getConnectState } from '@/lib/connect-server'

export async function POST(req: NextRequest) {
  const stripe = getStripe()
  if (!stripe) return NextResponse.json({ error: 'unavailable' }, { status: 503 })

  const { authorId, returnPath } = await req.json().catch(() => ({}))
  if (!authorId) return NextResponse.json({ error: 'bad request' }, { status: 400 })

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  if (authorId === user.id) return NextResponse.json({ error: 'own subscription' }, { status: 400 })

  const { data: profile } = await supabase
    .from('profiles')
    .select('display_name, subscription_price')
    .eq('user_id', authorId)
    .maybeSingle()
  const price = profile?.subscription_price
  if (!price || !isSubscribablePrice(price)) {
    return NextResponse.json({ error: 'not subscribable' }, { status: 400 })
  }

  const { data: existing } = await supabase
    .from('subscriptions')
    .select('id, status, current_period_end')
    .eq('subscriber_id', user.id)
    .eq('author_id', authorId)
    .in('status', ['active', 'trialing'])
    .maybeSingle()
  if (existing && (!existing.current_period_end || new Date(existing.current_period_end) > new Date())) {
    return NextResponse.json({ error: 'already subscribed' }, { status: 400 })
  }

  const safePath = typeof returnPath === 'string' && returnPath.startsWith('/') && !returnPath.startsWith('//')
    ? returnPath
    : `/profile/${authorId}`
  // 作者の受け取り設定が有効なら destination charge で80%を作者へ分配する。
  // 未完了の間は運営受取のまま購読できる（デモ段階の扱い。マイページで警告表示）。
  const connectState = await getConnectState(authorId)
  const destination = isConnectEnabled(connectState) ? connectState!.accountId : null

  const origin = req.nextUrl.origin
  const metadata = { subscriber_id: user.id, author_id: authorId, price: String(price) }
  const session = await stripe.checkout.sessions.create({
    mode: 'subscription',
    payment_method_types: ['card'],
    customer_email: user.email ?? undefined,
    line_items: [{
      quantity: 1,
      price_data: {
        currency: 'jpy',
        unit_amount: price,
        recurring: { interval: 'month' },
        product_data: { name: `${profile?.display_name || '作者'}の月額プラン` },
      },
    }],
    metadata,
    subscription_data: {
      metadata,
      ...(destination
        ? {
            application_fee_percent: PLATFORM_FEE_RATE * 100,
            transfer_data: { destination },
          }
        : {}),
    },
    success_url: `${origin}${safePath}?subscribe=success&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}${safePath}?subscribe=cancel`,
  })
  return NextResponse.json({ url: session.url })
}
