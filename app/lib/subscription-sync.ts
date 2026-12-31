import type Stripe from 'stripe'
import { createServiceClient } from '@/lib/supabase/service'
import { isPlatformMembershipMetadata } from '@/lib/membership'

function periodEndIso(sub: Stripe.Subscription): string | null {
  const periodEnd = (sub as unknown as { current_period_end?: number }).current_period_end
    ?? sub.items.data[0]?.current_period_end
  return periodEnd ? new Date(periodEnd * 1000).toISOString() : null
}

// サーバー専用: 有料会員（プラットフォーム全体）の状態をDBへ同期する
export async function syncPlatformMembership(sub: Stripe.Subscription) {
  const service = createServiceClient()
  if (!service) return
  const userId = sub.metadata?.user_id
  const price = Number(sub.metadata?.price ?? sub.items.data[0]?.price?.unit_amount ?? 0)
  if (!userId || !price) return
  await service.from('platform_memberships').upsert(
    {
      user_id: userId,
      stripe_subscription_id: sub.id,
      stripe_customer_id: typeof sub.customer === 'string' ? sub.customer : sub.customer?.id ?? null,
      status: sub.status,
      price,
      current_period_end: periodEndIso(sub),
      cancel_at_period_end: sub.cancel_at_period_end ?? false,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'stripe_subscription_id' },
  )
}

// サーバー専用: Stripeサブスクリプションの状態をDBへ同期する
// metadata.kind が platform_membership なら有料会員、それ以外は作者サブスク
export async function syncStripeSubscription(sub: Stripe.Subscription) {
  if (isPlatformMembershipMetadata(sub.metadata)) {
    await syncPlatformMembership(sub)
    return
  }
  const service = createServiceClient()
  if (!service) return
  const subscriberId = sub.metadata?.subscriber_id
  const authorId = sub.metadata?.author_id
  const price = Number(sub.metadata?.price ?? sub.items.data[0]?.price?.unit_amount ?? 0)
  if (!subscriberId || !authorId || !price) return
  await service.from('subscriptions').upsert(
    {
      subscriber_id: subscriberId,
      author_id: authorId,
      stripe_subscription_id: sub.id,
      stripe_customer_id: typeof sub.customer === 'string' ? sub.customer : sub.customer?.id ?? null,
      status: sub.status,
      price,
      current_period_end: periodEndIso(sub),
      cancel_at_period_end: sub.cancel_at_period_end ?? false,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'stripe_subscription_id' },
  )
}

export async function syncSubscriptionFromSession(stripe: Stripe, session: Stripe.Checkout.Session) {
  if (session.mode !== 'subscription' || !session.subscription) return
  const subId = typeof session.subscription === 'string' ? session.subscription : session.subscription.id
  const sub = await stripe.subscriptions.retrieve(subId)
  // metadataはsubscription_data経由で引き継がれるが、念のためsession側で補う
  sub.metadata = { ...session.metadata, ...sub.metadata }
  await syncStripeSubscription(sub)
}
