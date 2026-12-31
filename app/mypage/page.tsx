import Layout from '../components/layout/Layout'
import LoginButton from '@/components/ui/login-button/LoginButton'
import styles from './mypage.module.css'
import { createClient } from '@/lib/supabase/server'
import ProfileEditor from './ProfileEditor'
import MyPageShell from './MyPageShell'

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

  const { data: profile } = await supabase
    .from('profiles')
    .select('user_id, display_name, avatar_url, bio')
    .eq('user_id', user.id)
    .maybeSingle()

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
          <MyPageShell purchases={purchasedPosts} profileEditor={(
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
