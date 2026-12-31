import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { getStripe } from '@/lib/stripe'
import { PREMIUM_MEMBERSHIP_PRICE, PLATFORM_MEMBERSHIP_KIND, isMembershipActive } from '@/lib/membership'
import { getPlatformMembership } from '@/lib/subscription-server'

// 有料会員（月額5000円）への加入Checkoutを開始する
export async function POST(req: NextRequest) {
  const stripe = getStripe()
  if (!stripe) return NextResponse.json({ error: 'unavailable' }, { status: 503 })

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })

  const existing = await getPlatformMembership(supabase, user.id)
  if (isMembershipActive(existing)) {
    return NextResponse.json({ error: 'already member' }, { status: 400 })
  }

  const origin = req.nextUrl.origin
  const metadata = {
    kind: PLATFORM_MEMBERSHIP_KIND,
    user_id: user.id,
    price: String(PREMIUM_MEMBERSHIP_PRICE),
  }
  try {
    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      payment_method_types: ['card'],
      customer_email: user.email ?? undefined,
      line_items: [{
        quantity: 1,
        price_data: {
          currency: 'jpy',
          unit_amount: PREMIUM_MEMBERSHIP_PRICE,
          recurring: { interval: 'month' },
          product_data: { name: 'travelvoices 有料会員' },
        },
      }],
      metadata,
      subscription_data: { metadata },
      success_url: `${origin}/price?membership=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/price?membership=cancel`,
    })
    return NextResponse.json({ url: session.url })
  } catch {
    return NextResponse.json({ error: 'checkout failed' }, { status: 502 })
  }
}
