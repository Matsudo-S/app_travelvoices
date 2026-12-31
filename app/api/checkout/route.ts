import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { getStripe } from '@/lib/stripe'
import { isPurchasablePrice } from '@/lib/price'
import { applicationFeeAmount, isConnectEnabled } from '@/lib/connect'
import { getConnectState } from '@/lib/connect-server'

export async function POST(req: NextRequest) {
  const stripe = getStripe()
  if (!stripe) return NextResponse.json({ error: 'unavailable' }, { status: 503 })

  const { postId } = await req.json().catch(() => ({}))
  if (!postId) return NextResponse.json({ error: 'bad request' }, { status: 400 })

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })

  const { data: post } = await supabase
    .from('post')
    .select('id, title, price, author_id')
    .eq('id', postId)
    .maybeSingle()
  if (!post || !isPurchasablePrice(post.price)) {
    return NextResponse.json({ error: 'not purchasable' }, { status: 400 })
  }
  if (post.author_id === user.id) {
    return NextResponse.json({ error: 'own post' }, { status: 400 })
  }
  const { data: purchased } = await supabase
    .from('purchases').select('id').eq('user_id', user.id).eq('post_id', post.id).maybeSingle()
  if (purchased) return NextResponse.json({ error: 'already purchased' }, { status: 400 })

  // 作者の受け取り設定が有効なら destination charge で80%を作者へ分配する。
  // 未完了の間は運営受取のまま購入できる（デモ段階の扱い。マイページで警告表示）。
  const connectState = post.author_id ? await getConnectState(post.author_id) : null
  const destination = isConnectEnabled(connectState) ? connectState!.accountId : null

  const origin = req.nextUrl.origin
  const session = await stripe.checkout.sessions.create({
    mode: 'payment',
    payment_method_types: ['card'],
    line_items: [{
      quantity: 1,
      price_data: {
        currency: 'jpy',
        unit_amount: post.price,
        product_data: { name: post.title || '旅の記録' },
      },
    }],
    ...(destination
      ? {
          payment_intent_data: {
            application_fee_amount: applicationFeeAmount(post.price),
            transfer_data: { destination },
          },
        }
      : {}),
    metadata: { post_id: String(post.id), user_id: user.id },
    success_url: `${origin}/lesson/${post.id}?purchase=success&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}/lesson/${post.id}?purchase=cancel`,
  })
  return NextResponse.json({ url: session.url })
}
