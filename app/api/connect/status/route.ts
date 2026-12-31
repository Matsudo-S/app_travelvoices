import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { getStripe } from '@/lib/stripe'
import { deriveConnectStatus } from '@/lib/connect'
import { getConnectState, refreshConnectState } from '@/lib/connect-server'

export async function GET() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  const stripe = getStripe()
  const state = stripe
    ? await refreshConnectState(stripe, user.id).catch(() => getConnectState(user.id))
    : await getConnectState(user.id)
  return NextResponse.json({ status: deriveConnectStatus(state) })
}
