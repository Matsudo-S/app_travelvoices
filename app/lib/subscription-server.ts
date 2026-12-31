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

