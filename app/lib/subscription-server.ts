import { getStripe } from '@/lib/stripe'
import { syncSubscriptionFromSession } from '@/lib/subscription-sync'

// 購読完了で戻ってきた場合にStripeで確認して記録する（webhookの保険）
export async function handleSubscribeReturn(
  subscribe: string | undefined,
  sessionId: string | undefined,
  userId: string | undefined,
) {
  if (subscribe !== 'success' || !sessionId || !userId) return
  const stripe = getStripe()
  if (!stripe) return
  try {
    const session = await stripe.checkout.sessions.retrieve(sessionId)
    if (session.mode === 'subscription' && session.metadata?.subscriber_id === userId) {
      await syncSubscriptionFromSession(stripe, session)
    }
  } catch {
    // webhook側で記録される場合もあるため、画面は壊さない
  }
}

export async function isSubscribedTo(
  supabase: { from: (t: string) => any },
  subscriberId: string | undefined,
  authorId: string | null | undefined,
): Promise<boolean> {
  if (!subscriberId || !authorId || subscriberId === authorId) return false
  const { data } = await supabase
    .from('subscriptions')
    .select('id, status, current_period_end')
    .eq('subscriber_id', subscriberId)
    .eq('author_id', authorId)
    .in('status', ['active', 'trialing'])
    .maybeSingle()
  return !!data && (!data.current_period_end || new Date(data.current_period_end) > new Date())
}

import type { PlatformMembership } from '@/lib/membership'

// 有料会員加入完了で戻ってきた場合にStripeで確認して記録する（webhookの保険）
export async function handleMembershipReturn(
  membership: string | undefined,
  sessionId: string | undefined,
  userId: string | undefined,
) {
  if (membership !== 'success' || !sessionId || !userId) return
  const stripe = getStripe()
  if (!stripe) return
  try {
    const session = await stripe.checkout.sessions.retrieve(sessionId)
    if (session.mode === 'subscription' && session.metadata?.user_id === userId) {
      await syncSubscriptionFromSession(stripe, session)
    }
  } catch {
    // webhook側で記録される場合もあるため、画面は壊さない
  }
}

// 現在の有料会員状態。テーブル未作成（SQL未実行）でもnullを返して画面を壊さない
export async function getPlatformMembership(
  supabase: { from: (t: string) => any },
  userId: string | undefined,
): Promise<PlatformMembership | null> {
  if (!userId) return null
  try {
    const { data, error } = await supabase
      .from('platform_memberships')
      .select('id, price, status, current_period_end, cancel_at_period_end')
      .eq('user_id', userId)
      .in('status', ['active', 'trialing'])
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle()
    if (error || !data) return null
    return {
      id: data.id,
      price: data.price,
      status: data.status,
      currentPeriodEnd: data.current_period_end,
      cancelAtPeriodEnd: data.cancel_at_period_end ?? false,
    }
  } catch {
    return null
  }
}
