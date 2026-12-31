import Layout from '../components/layout/Layout'
import LoginButton from '@/components/ui/login-button/LoginButton'
import styles from './mypage.module.css'
import { createClient } from '@/lib/supabase/server'
import ProfileEditor from './ProfileEditor'
import MyPageShell from './MyPageShell'
import SubscriptionSection, { MySubscription } from './SubscriptionSection'
import { getPlatformMembership } from '@/lib/subscription-server'
import { deriveConnectStatus } from '@/lib/connect'
import { getConnectState, refreshConnectState } from '@/lib/connect-server'
import { getStripe } from '@/lib/stripe'

const MyPage = async () => {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return (
      <Layout>
        <div className={styles.pageWrapper}>
          <div className={styles.pageContainer}>
            <h1 className={styles.pageTitle}>マイページ</h1>
            <div className={styles.loginNotice}>
              <h2 className={styles.loginTitle}>マイページを利用するにはログインが必要です</h2>
              <p className={styles.loginDescription}>
                ログインすると、他のユーザーに表示されるプロフィールを編集できます。
              </p>
              <div className={styles.loginButtonWrap}>
                <LoginButton />
              </div>
            </div>
          </div>
        </div>
      </Layout>
    )
  }

  let { data: profile } = await supabase
    .from('profiles')
    .select('user_id, display_name, avatar_url, bio, subscription_price')
    .eq('user_id', user.id)
    .maybeSingle()
  if (!profile) {
    const fallback = await supabase
      .from('profiles')
      .select('user_id, display_name, avatar_url, bio')
      .eq('user_id', user.id)
      .maybeSingle()
    profile = fallback.data ? { ...fallback.data, subscription_price: null } : null
  }

  const { data: subscriptionRows } = await supabase
    .from('subscriptions')
    .select('id, author_id, price, status, current_period_end, cancel_at_period_end')
    .eq('subscriber_id', user.id)
    .in('status', ['active', 'trialing'])
    .order('created_at', { ascending: false })
  const mySubscriptions: MySubscription[] = []
  for (const row of subscriptionRows ?? []) {
    const { data: authorProfile } = await supabase
      .from('profiles').select('display_name').eq('user_id', row.author_id).maybeSingle()
    mySubscriptions.push({
      id: row.id,
      authorId: row.author_id,
      authorName: authorProfile?.display_name || '表示名未設定',
      price: row.price,
      status: row.status,
      currentPeriodEnd: row.current_period_end,
      cancelAtPeriodEnd: row.cancel_at_period_end ?? false,
    })
  }
  const { count: subscriberCount } = await supabase
    .from('subscriptions')
    .select('id', { count: 'exact', head: true })
    .eq('author_id', user.id)
    .in('status', ['active', 'trialing'])

  const membership = await getPlatformMembership(supabase, user.id)

  const stripe = getStripe()
  const connectState = stripe
    ? await refreshConnectState(stripe, user.id).catch(() => getConnectState(user.id))
    : await getConnectState(user.id)
  const { count: paidPostCount } = await supabase
    .from('post')
    .select('id', { count: 'exact', head: true })
    .eq('author_id', user.id)
    .gt('price', 0)

  const { data: purchaseRows } = await supabase
    .from('purchases')
    .select('post_id, amount, created_at')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
  const purchasedPosts = []
  for (const row of purchaseRows ?? []) {
    const { data: post } = await supabase
      .from('post').select('id, title').eq('id', row.post_id).maybeSingle()
    if (post) purchasedPosts.push({ id: String(post.id), title: post.title ?? '無題の旅', amount: row.amount })
  }

  const displayName =
    profile?.display_name || user.user_metadata?.full_name || user.user_metadata?.name || ''
  const avatarUrl = profile?.avatar_url || user.user_metadata?.avatar_url || ''

  return (
    <Layout>
      <div className={styles.pageWrapper}>
        <div className={styles.pageContainer}>
          <h1 className={styles.pageTitle}>マイページ</h1>
          <MyPageShell purchases={purchasedPosts} subscriptionSection={(
          <SubscriptionSection
            userId={user.id}
            subscriptionPrice={profile?.subscription_price ?? null}
            subscriberCount={subscriberCount ?? 0}
            subscriptions={mySubscriptions}
            membership={membership}
            connectStatus={deriveConnectStatus(connectState)}
            hasPaidPosts={(paidPostCount ?? 0) > 0}
          />
          )} profileEditor={(
          <section className={styles.section}>
            <div className={styles.sectionHeader}>
              <h2 className={styles.sectionTitle}>プロフィール</h2>
              <p className={styles.sectionNote}>
                ここで登録した名前・画像・自己紹介が、他のユーザーに表示されます。
              </p>
            </div>
            <ProfileEditor
              userId={user.id}
              displayName={displayName}
              bio={profile?.bio ?? ''}
              email={user.email ?? ''}
              avatarUrl={avatarUrl}
            />
          </section>
          )} />
        </div>
      </div>
    </Layout>
  )
}

export default MyPage
