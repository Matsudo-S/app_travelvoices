import Link from 'next/link'
import { notFound } from 'next/navigation'
import Layout from '../../components/layout/Layout'
import { createClient } from '@/lib/supabase/server'
import { getStripe } from '@/lib/stripe'
import { formatPrice } from '@/lib/price'
import BuyButton from './BuyButton'
import PurchaseToast from './PurchaseToast'
import styles from './lesson-detail.module.css'

export default async function LessonDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ purchase?: string; session_id?: string }>
}) {
  const { id } = await params
  const { purchase, session_id } = await searchParams
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const { data: post } = await supabase
    .from('post')
    .select('id, title, description, price, author_id, created_at')
    .eq('id', id)
    .maybeSingle()
  if (!post) notFound()

  // 購入完了で戻ってきた場合、Stripeで支払いを確認して記録する（webhookの保険）
  if (purchase === 'success' && session_id && user) {
    const stripe = getStripe()
    if (stripe) {
      try {
        const session = await stripe.checkout.sessions.retrieve(session_id)
        if (
          session.payment_status === 'paid' &&
          session.metadata?.post_id === String(post.id) &&
          session.metadata?.user_id === user.id
        ) {
          await supabase.rpc('record_purchase', {
            p_post_id: String(post.id),
            p_session_id: session.id,
            p_amount: session.amount_total ?? post.price,
          })
        }
      } catch {
        // webhook側で記録される場合もあるため、画面は壊さない
      }
    }
  }

  const { data: body } = await supabase.rpc('get_post_body', { p_post_id: String(post.id) })
  const canRead = typeof body === 'string' && body.length > 0
  const isAuthor = !!user && post.author_id === user.id

  let authorName = ''
  if (post.author_id) {
    const { data: profile } = await supabase
      .from('profiles').select('display_name').eq('user_id', post.author_id).maybeSingle()
    authorName = profile?.display_name ?? ''
  }

  return (
    <Layout>
      <main className={styles.page}>
        <article className={styles.article}>
          <Link href="/" className={styles.backLink}>← 記事一覧に戻る</Link>
          <p className={styles.eyebrow}>{post.price > 0 ? `有料記事・${formatPrice(post.price)}` : '無料記事'}</p>
          <h1 className={styles.title}>{post.title || '無題の旅'}</h1>
          <p className={styles.meta}>
            {authorName && <span>{authorName}</span>}
            {post.created_at && (
              <time dateTime={post.created_at}>
                {new Date(post.created_at).toLocaleDateString('ja-JP')}
              </time>
            )}
            {isAuthor && <span>あなたの記事です</span>}
          </p>
          {post.description && <p className={styles.description}>{post.description}</p>}
          {canRead ? (
            <div className={styles.body}>
              {(body as string).split(/\n{2,}/).map((para, i) => <p key={i}>{para}</p>)}
            </div>
          ) : (
            <BuyButton postId={String(post.id)} price={post.price} loggedIn={!!user} />
          )}
        </article>
        <PurchaseToast status={purchase} />
      </main>
    </Layout>
  )
}
