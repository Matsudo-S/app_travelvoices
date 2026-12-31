import Link from 'next/link'
import { notFound } from 'next/navigation'
import Layout from '../../components/layout/Layout'
import { createClient } from '@/lib/supabase/server'
import { getStripe } from '@/lib/stripe'
import { formatPrice, isValidSubscriptionPrice } from '@/lib/price'
import SubscribeButton from '@/components/ui/subscribe-button/SubscribeButton'
import { handleSubscribeReturn, isSubscribedTo } from '@/lib/subscription-server'
import {
  formatNights,
  formatYearMonth,
  mapEmbedUrl,
  normalizePostContent,
  routeMapUrl,
  spotMapUrl,
} from '@/lib/post-content'
import MarkdownBody from '../../components/ui/markdown-body/MarkdownBody'
import BuyButton from './BuyButton'
import CommentsRatings from './CommentsRatings'
import { categoryLabel } from '@/lib/categories'
import PurchaseToast from './PurchaseToast'
import styles from './lesson-detail.module.css'

export default async function LessonDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ purchase?: string; subscribe?: string; session_id?: string }>
}) {
  const { id } = await params
  const { purchase, subscribe, session_id } = await searchParams
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  // 拡張列がまだ無いDBでも壊れないよう、失敗したら旧列だけで取得する
  let post: {
    id: string | number
    title: string | null
    description: string | null
    price: number
    author_id: string | null
    created_at: string | null
    travel_year_month?: string | null
    nights?: number | null
    destination?: string | null
    categories?: string[] | null
    prefectures?: string[] | null
  } | null = null
  const rich = await supabase
    .from('post')
    .select('id, title, description, price, author_id, created_at, travel_year_month, nights, destination, categories, prefectures')
    .eq('id', id)
    .maybeSingle()
  if (rich.data) {
    post = rich.data
  } else if ((await supabase
    .from('post')
    .select('id, title, description, price, author_id, created_at, travel_year_month, nights, destination')
    .eq('id', id)
    .maybeSingle()).data) {
    post = (await supabase
      .from('post')
      .select('id, title, description, price, author_id, created_at, travel_year_month, nights, destination')
      .eq('id', id)
      .maybeSingle()).data
  } else {
    const basic = await supabase
      .from('post')
      .select('id, title, description, price, author_id, created_at')
      .eq('id', id)
      .maybeSingle()
    post = basic.data
  }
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

  // 拡張コンテンツRPCが無いDBでは本文RPCにフォールバックする
  const { data: contentRaw, error: contentError } = await supabase.rpc('get_post_content', {
    p_post_id: String(post.id),
  })
  let content = normalizePostContent(contentRaw)
  if (contentError || !contentRaw) {
    const { data: body } = await supabase.rpc('get_post_body', { p_post_id: String(post.id) })
    content = {
      ...content,
      can_read: typeof body === 'string' && body.length > 0,
      body: typeof body === 'string' ? body : null,
    }
  }
  const canRead = content.can_read
  const isAuthor = !!user && post.author_id === user.id

  await handleSubscribeReturn(subscribe, session_id, user?.id)

  let authorName = ''
  let authorSubscriptionPrice: number | null = null
  if (post.author_id) {
    const { data: profile } = await supabase
      .from('profiles').select('display_name, subscription_price').eq('user_id', post.author_id).maybeSingle()
    if (profile) {
      authorName = profile.display_name ?? ''
      authorSubscriptionPrice = profile.subscription_price ?? null
    } else {
      const { data: fallback } = await supabase
        .from('profiles').select('display_name').eq('user_id', post.author_id).maybeSingle()
      authorName = fallback?.display_name ?? ''
    }
  }
  const subscribed = await isSubscribedTo(supabase, user?.id, post.author_id)

  const summaryItems = [
    { label: '旅行時期', value: formatYearMonth(post.travel_year_month) },
    { label: '日程', value: formatNights(post.nights) },
    { label: '行き先', value: post.destination ?? '' },
    { label: '都道府県', value: post.prefectures?.join('、') ?? '' },
    { label: 'カテゴリ', value: post.categories?.map(categoryLabel).join('、') ?? '' },
    {
      label: '費用の目安',
      value: content.total_cost != null ? `${content.total_cost.toLocaleString('ja-JP')}円` : '',
    },
    { label: '価格', value: post.price > 0 ? formatPrice(post.price) : '無料' },
  ].filter((item) => item.value)

  const routeUrl = routeMapUrl(content.spots)
  const embedQuery = content.spots[0]?.name || post.destination || ''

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

          {summaryItems.length > 1 && (
            <dl className={styles.summaryCard}>
              {summaryItems.map((item) => (
                <div key={item.label} className={styles.summaryItem}>
                  <dt>{item.label}</dt>
                  <dd>{item.value}</dd>
                </div>
              ))}
            </dl>
          )}

          {post.description && <p className={styles.description}>{post.description}</p>}

          {content.highlights.length > 0 && (
            <section className={styles.section}>
              <h2 className={styles.sectionTitle}>この旅のポイント</h2>
              <ul className={styles.highlights}>
                {content.highlights.map((h, i) => <li key={i}>{h}</li>)}
              </ul>
              {!canRead && (
                <p className={styles.lockedNote}>ポイントの続きは購入後に読めます。</p>
              )}
            </section>
          )}

          {canRead ? (
            <>
              {content.image_urls.length > 0 && (
                <section className={styles.section}>
                  <h2 className={styles.sectionTitle}>旅の画像</h2>
                  <div className={styles.gallery}>
                    {content.image_urls.map((url, i) => (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img key={i} src={url} alt={`旅の画像${i + 1}`} className={styles.galleryImage} loading="lazy" />
                    ))}
                  </div>
                </section>
              )}

              {content.itinerary.length > 0 && (
                <section className={styles.section}>
                  <h2 className={styles.sectionTitle}>行程</h2>
                  <ol className={styles.timeline}>
                    {content.itinerary.map((day, i) => (
                      <li key={i} className={styles.timelineItem}>
                        <p className={styles.timelineTitle}>{day.title || `${i + 1}日目`}</p>
                        {day.detail && <div className={styles.timelineDetail}><MarkdownBody>{day.detail}</MarkdownBody></div>}
                      </li>
                    ))}
                  </ol>
                </section>
              )}

              {content.spots.length > 0 && (
                <section className={styles.section}>
                  <h2 className={styles.sectionTitle}>行ったスポット</h2>
                  {embedQuery && (
                    <iframe
                      title="スポットの地図"
                      src={mapEmbedUrl(embedQuery)}
                      className={styles.mapFrame}
                      loading="lazy"
                      referrerPolicy="no-referrer-when-downgrade"
                    />
                  )}
                  <ul className={styles.spotList}>
                    {content.spots.map((spot, i) => (
                      <li key={i} className={styles.spotItem}>
                        {i > 0 && spot.durationText && (
                          <p className={styles.spotNote}>
                            ↓ 前のスポットから{spot.travelMode ? `${spot.travelMode}で` : ''}{spot.durationText}（目安）
                          </p>
                        )}
                        <a href={spotMapUrl(spot)} target="_blank" rel="noreferrer" className={styles.spotLink}>
                          {spot.name}
                          <span className={styles.spotLinkNote}>Googleマップで開く</span>
                        </a>
                        {spot.note && <p className={styles.spotNote}>{spot.note}</p>}
                      </li>
                    ))}
                  </ul>
                  {routeUrl && (
                    <a href={routeUrl} target="_blank" rel="noreferrer" className={styles.routeLink}>
                      スポットを巡るルートをGoogleマップで開く
                    </a>
                  )}
                </section>
              )}

              {content.body && (
                <section className={styles.section}>
                  <h2 className={styles.sectionTitle}>旅の記録</h2>
                  <div className={styles.body}>
                    <MarkdownBody>{content.body}</MarkdownBody>
                  </div>
                </section>
              )}
            </>
          ) : (
            <>
              <BuyButton postId={String(post.id)} price={post.price} loggedIn={!!user} />
              {post.author_id && authorSubscriptionPrice && isValidSubscriptionPrice(authorSubscriptionPrice) && (
                <SubscribeButton
                  authorId={post.author_id}
                  price={authorSubscriptionPrice}
                  loggedIn={!!user}
                  isOwn={isAuthor}
                  isSubscribed={subscribed}
                  returnPath={`/lesson/${post.id}`}
                />
              )}
            </>
          )}

          <CommentsRatings postId={String(post.id)} authorId={post.author_id} />
        </article>
        <PurchaseToast status={purchase ?? (subscribe === 'success' ? 'subscribe-success' : subscribe === 'cancel' ? 'subscribe-cancel' : undefined)} />
      </main>
    </Layout>
  )
}
