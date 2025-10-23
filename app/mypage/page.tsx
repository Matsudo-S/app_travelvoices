import { cookies } from 'next/headers'
import Layout from '../components/layout/Layout'
import LoginButton from '@/components/ui/login-button/LoginButton'
import styles from './mypage.module.css'
import { createServerComponentClient } from '@supabase/auth-helpers-nextjs'
import { Database } from '../lib/database.types'
import ProfileEditor from './ProfileEditor'

const MyPage = async () => {
  const supabase = createServerComponentClient<Database>({ cookies })
  const {
    data: { session },
  } = await supabase.auth.getSession()

  if (!session) {
    return (
      <Layout>
        <div className={styles.pageWrapper}>
          <div className={styles.pageContainer}>
            <h1 className={styles.pageTitle}>マイページ</h1>
            <div className={styles.loginNotice}>
              <h2 className={styles.loginTitle}>マイページを利用するにはログインが必要です</h2>
              <p className={styles.loginDescription}>
                Travel Voices のすべての機能にアクセスするにはアカウントでサインインしてください。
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
    .select('display_name, avatar_url, email, interval, is_subscription, stripe_customer')
    .eq('id', session.user.id)
    .single()

  const displayName =
    profile?.display_name || session.user.user_metadata?.full_name || 'ゲストユーザー'
  const avatarUrl = profile?.avatar_url || '/avatars/default-avatar.svg'
  const isSubscriptionActive = profile?.is_subscription ?? false
  const subscriptionInterval = profile?.interval ?? '月額'

  return (
    <Layout>
      <div className={styles.pageWrapper}>
        <div className={styles.pageContainer}>
          <h1 className={styles.pageTitle}>マイページ</h1>

          <section className={styles.section}>
            <div className={styles.sectionHeader}>
              <h2 className={styles.sectionTitle}>プロフィール</h2>
            </div>
            <ProfileEditor
              userId={session.user.id}
              displayName={displayName}
              email={session.user.email ?? ''}
              avatarUrl={avatarUrl}
            />
          </section>

          <section className={styles.section}>
            <div className={styles.sectionHeader}>
              <h2 className={styles.sectionTitle}>サブスクリプション</h2>
            </div>
            <div className={styles.subscriptionCard}>
              <div>
                <h3 className={styles.subscriptionName}>有料会員プラン</h3>
                <p className={styles.subscriptionPrice}>¥980/{subscriptionInterval}</p>
              </div>
              <span
                className={`${styles.subscriptionBadge} ${
                  isSubscriptionActive ? styles.subscriptionActive : styles.subscriptionInactive
                }`}
              >
                {isSubscriptionActive ? 'アクティブ' : '未契約'}
              </span>
            </div>
            <p className={styles.subscriptionMeta}>次回請求日: 2025年2月15日</p>
          </section>

          <section className={styles.section}>
            <div className={styles.sectionHeader}>
              <h2 className={styles.sectionTitle}>購入記事一覧</h2>
            </div>
            <div className={styles.articleList}>
              <div className={styles.articleCard}>
                <div>
                  <h3 className={styles.articleTitle}>沖縄の美しいビーチガイド</h3>
                  <p className={styles.articleMeta}>購入日: 2025年1月10日</p>
                </div>
                <div className={styles.articleActions}>
                  <p className={styles.articlePrice}>¥1,200</p>
                  <button className={styles.buttonSecondary}>読む</button>
                </div>
              </div>
              <div className={styles.articleCard}>
                <div>
                  <h3 className={styles.articleTitle}>京都の隠れた名所</h3>
                  <p className={styles.articleMeta}>購入日: 2025年1月5日</p>
                </div>
                <div className={styles.articleActions}>
                  <p className={styles.articlePrice}>¥800</p>
                  <button className={styles.buttonSecondary}>読む</button>
                </div>
              </div>
            </div>
          </section>

          <section className={styles.section}>
            <div className={styles.sectionHeader}>
              <h2 className={styles.sectionTitle}>ブックマーク記事</h2>
            </div>
            <div className={styles.articleList}>
              <div className={styles.articleCard}>
                <div>
                  <h3 className={styles.articleTitle}>東京の隠れたカフェ</h3>
                  <p className={styles.articleMeta}>ブックマーク日: 2025年1月12日</p>
                </div>
                <div className={styles.articleActions}>
                  <button className={styles.buttonGhost}>削除</button>
                  <button className={styles.buttonSecondary}>読む</button>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </Layout>
  )
}

export default MyPage
