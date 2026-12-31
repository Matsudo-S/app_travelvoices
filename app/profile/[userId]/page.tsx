import { notFound } from 'next/navigation'
import Layout from '../../components/layout/Layout'
import { createClient } from '@/lib/supabase/server'
import styles from './profile.module.css'
import FollowButton from './FollowButton'
import { getFollowCounts } from '@/lib/follows'
import SubscribeButton from '@/components/ui/subscribe-button/SubscribeButton'
import PurchaseToast from '../../lesson/[id]/PurchaseToast'
import { handleSubscribeReturn, isSubscribedTo } from '@/lib/subscription-server'
import { isValidSubscriptionPrice } from '@/lib/price'

export default async function PublicProfilePage({
  params,
  searchParams,
}: {
  params: Promise<{ userId: string }>
  searchParams: Promise<{ subscribe?: string; session_id?: string }>
}) {
  const { userId } = await params
  const { subscribe, session_id } = await searchParams
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  await handleSubscribeReturn(subscribe, session_id, user?.id)
  let { data: profile } = await supabase
    .from('profiles')
    .select('user_id, display_name, avatar_url, bio, subscription_price')
    .eq('user_id', userId)
    .maybeSingle()
  if (!profile) {
    const fallback = await supabase
      .from('profiles')
      .select('user_id, display_name, avatar_url, bio')
      .eq('user_id', userId)
      .maybeSingle()
    profile = fallback.data ? { ...fallback.data, subscription_price: null } : null
  }

  if (!profile) notFound()

  const displayName = profile.display_name?.trim() || '表示名未設定'
  const counts = await getFollowCounts(supabase, userId)
  const subscriptionPrice = profile.subscription_price
  const subscribed = await isSubscribedTo(supabase, user?.id, userId)

  return (
    <Layout>
      <div className={styles.pageWrapper}>
        <article className={styles.card}>
          {profile.avatar_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={profile.avatar_url} alt="" className={styles.avatar} />
          ) : (
            <div className={styles.avatarFallback} aria-hidden="true">
              {displayName.slice(0, 1)}
            </div>
          )}
          <h1 className={styles.name}>{displayName}</h1>
          <p className={styles.bio}>{profile.bio?.trim() || '自己紹介はまだありません。'}</p>
          <p className={styles.counts}>
            <span><strong>{counts.following}</strong> フォロー中</span>
            <span><strong>{counts.followers}</strong> フォロワー</span>
          </p>
          <FollowButton targetUserId={userId} />
          {subscriptionPrice && isValidSubscriptionPrice(subscriptionPrice) && (
            <SubscribeButton
              authorId={userId}
              price={subscriptionPrice}
              loggedIn={!!user}
              isOwn={user?.id === userId}
              isSubscribed={subscribed}
              returnPath={`/profile/${userId}`}
            />
          )}
          <PurchaseToast status={subscribe === 'success' ? 'subscribe-success' : subscribe === 'cancel' ? 'subscribe-cancel' : undefined} />
        </article>
      </div>
    </Layout>
  )
}
