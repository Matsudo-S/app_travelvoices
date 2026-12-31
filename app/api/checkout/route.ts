import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { getStripe } from '@/lib/stripe'
import { isValidPrice } from '@/lib/price'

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
  if (!post || !isValidPrice(post.price) || post.price === 0) {
    return NextResponse.json({ error: 'not purchasable' }, { status: 400 })
  }
  if (post.author_id === user.id) {
    return NextResponse.json({ error: 'own post' }, { status: 400 })
  }
  const { data: purchased } = await supabase
    .from('purchases').select('id').eq('user_id', user.id).eq('post_id', post.id).maybeSingle()
  if (purchased) return NextResponse.json({ error: 'already purchased' }, { status: 400 })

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
    metadata: { post_id: String(post.id), user_id: user.id },
    success_url: `${origin}/lesson/${post.id}?purchase=success&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}/lesson/${post.id}?purchase=cancel`,
  })
  return NextResponse.json({ url: session.url })
}
