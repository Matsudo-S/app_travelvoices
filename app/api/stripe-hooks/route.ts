import { NextRequest, NextResponse } from 'next/server'
import { getStripe } from '@/lib/stripe'
import { createServiceClient } from '@/lib/supabase/service'

export async function POST(req: NextRequest) {
  const stripe = getStripe()
  const secret = process.env.STRIPE_SIGNING_SECRET || process.env.STRIPE_WEBHOOK_SECRET
  if (!stripe || !secret) return NextResponse.json({ error: 'unavailable' }, { status: 503 })

  const signature = req.headers.get('stripe-signature')
  if (!signature) return NextResponse.json({ error: 'no signature' }, { status: 400 })

  let event
  try {
    event = stripe.webhooks.constructEvent(Buffer.from(await req.arrayBuffer()), signature, secret)
  } catch {
    return NextResponse.json({ error: 'invalid signature' }, { status: 401 })
  }

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object
    const postId = session.metadata?.post_id
    const userId = session.metadata?.user_id
    if (session.payment_status === 'paid' && postId && userId) {
      const service = createServiceClient()
      if (service) {
        // stripe_session_id unique により冪等
        await service.from('purchases').upsert(
          {
            user_id: userId,
            post_id: postId,
            stripe_session_id: session.id,
            amount: session.amount_total ?? 0,
          },
          { onConflict: 'stripe_session_id', ignoreDuplicates: true },
        )
      }
    }
  }
  return NextResponse.json({ received: true })
}
