import { NextRequest, NextResponse } from 'next/server'
import { getStripe } from '@/lib/stripe'
import { createServiceClient } from '@/lib/supabase/service'
import { syncStripeSubscription, syncSubscriptionFromSession } from '@/lib/subscription-sync'
import { syncConnectAccount } from '@/lib/connect-server'

export async function POST(req: NextRequest) {
  const stripe = getStripe()
  // 通常webhookとConnect用webhook（account.updated等）は署名シークレットが別。
  // どちらかで検証できれば受け付ける。
  const secrets = [
    process.env.STRIPE_SIGNING_SECRET || process.env.STRIPE_WEBHOOK_SECRET,
    process.env.STRIPE_CONNECT_SIGNING_SECRET,
  ].filter((s): s is string => Boolean(s))
  if (!stripe || secrets.length === 0) return NextResponse.json({ error: 'unavailable' }, { status: 503 })

  const signature = req.headers.get('stripe-signature')
  if (!signature) return NextResponse.json({ error: 'no signature' }, { status: 400 })

  const payload = Buffer.from(await req.arrayBuffer())
  let event = null
  for (const secret of secrets) {
    try {
      event = stripe.webhooks.constructEvent(payload, signature, secret)
      break
    } catch {
      // 次のシークレットで試す
    }
  }
  if (!event) return NextResponse.json({ error: 'invalid signature' }, { status: 401 })

  if (event.type === 'account.updated') {
    await syncConnectAccount(event.data.object).catch(() => {})
  }

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object
    if (session.mode === 'subscription') {
      await syncSubscriptionFromSession(stripe, session).catch(() => {})
    }
    const postId = session.metadata?.post_id
    const userId = session.metadata?.user_id
    if (session.mode === 'payment' && session.payment_status === 'paid' && postId && userId) {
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
  if (
    event.type === 'customer.subscription.updated' ||
    event.type === 'customer.subscription.deleted' ||
    event.type === 'customer.subscription.created'
  ) {
    await syncStripeSubscription(event.data.object).catch(() => {})
  }
  if (event.type === 'invoice.paid' || event.type === 'invoice.payment_failed') {
    const invoice = event.data.object as { subscription?: string | { id: string } | null }
    const subId = typeof invoice.subscription === 'string' ? invoice.subscription : invoice.subscription?.id
    if (subId) {
      const sub = await stripe.subscriptions.retrieve(subId).catch(() => null)
      if (sub) await syncStripeSubscription(sub).catch(() => {})
    }
  }
  return NextResponse.json({ received: true })
}
