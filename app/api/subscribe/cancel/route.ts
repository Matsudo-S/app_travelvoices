import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/service'
import { getStripe } from '@/lib/stripe'

export async function POST(req: NextRequest) {
  const stripe = getStripe()
  if (!stripe) return NextResponse.json({ error: 'unavailable' }, { status: 503 })

  const { subscriptionId } = await req.json().catch(() => ({}))
  if (!subscriptionId) return NextResponse.json({ error: 'bad request' }, { status: 400 })

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })

  const { data: row } = await supabase
    .from('subscriptions')
    .select('id, stripe_subscription_id, subscriber_id')
    .eq('id', subscriptionId)
    .eq('subscriber_id', user.id)
    .maybeSingle()
  if (!row) return NextResponse.json({ error: 'not found' }, { status: 404 })

  try {
    await stripe.subscriptions.update(row.stripe_subscription_id, { cancel_at_period_end: true })
  } catch {
    return NextResponse.json({ error: 'cancel failed' }, { status: 502 })
  }
  const service = createServiceClient()
  if (service) {
    await service.from('subscriptions')
      .update({ cancel_at_period_end: true, updated_at: new Date().toISOString() })
      .eq('id', row.id)
  }
  return NextResponse.json({ ok: true })
}
