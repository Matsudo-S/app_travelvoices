import Link from 'next/link'
import Layout from '../components/layout/Layout'
import { createClient } from '@/lib/supabase/server'
import { PREMIUM_MEMBERSHIP_PRICE } from '@/lib/price'
import { isMembershipActive } from '@/lib/membership'
import { getPlatformMembership, handleMembershipReturn } from '@/lib/subscription-server'
import PremiumMembershipButton from './PremiumMembershipButton'
import styles from './price.module.css'

export default async function PricePage({
  searchParams,
}: {
  searchParams: Promise<{ membership?: string; session_id?: string }>
}) {
  const params = await searchParams
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  await handleMembershipReturn(params.membership, params.session_id, user?.id)
  const membership = await getPlatformMembership(supabase, user?.id)

  return (
    <Layout>
      <div className={styles.page}>
        <div className={styles.container}>
          <h1 className={styles.title}>料金プラン</h1>

          <div className={styles.plans}>
            {/* 無料会員 */}
            <div className={styles.card}>
              <h2 className={styles.planName}>無料会員</h2>
              <div className={`${styles.price} ${styles.priceFree}`}>¥0</div>
              <ul className={styles.features}>
                <li>✓ 基本記事の閲覧</li>
                <li>✓ 記事の検索</li>
                <li>✓ ブックマーク機能</li>
                <li>✓ コメント機能</li>
              </ul>
              <div className={styles.cardFooter}>
                <Link href="/search" className={styles.freeButton}>無料で始める</Link>
              </div>
            </div>

            {/* 有料会員 */}
            <div className={`${styles.card} ${styles.cardPremium}`}>
              <div className={styles.badge}>おすすめ</div>
              <h2 className={styles.planName}>有料会員</h2>
              <div className={styles.price}>¥{PREMIUM_MEMBERSHIP_PRICE.toLocaleString('ja-JP')}/月</div>
              <ul className={styles.features}>
                <li>✓ 全記事の閲覧可能</li>
                <li>✓ プレミアム記事の閲覧</li>
                <li>✓ 記事の投稿・販売</li>
                <li>✓ 優先サポート</li>
                <li>✓ 広告なし</li>
              </ul>
              <div className={styles.cardFooter}>
                <PremiumMembershipButton
                  loggedIn={!!user}
                  isMember={isMembershipActive(membership)}
                  cancelAtPeriodEnd={membership?.cancelAtPeriodEnd}
                  currentPeriodEnd={membership?.currentPeriodEnd}
                />
              </div>
            </div>
          </div>

          {/* 個別記事購入について */}
          <div className={styles.infoCard}>
            <h2>個別記事の購入</h2>
            <p>
              有料会員にならずに、気になる記事だけを個別に購入することも可能です。
              記事の価格は投稿者が設定し、無料、または¥50〜¥500の範囲で50円刻みに販売されています。作者の月額プランは¥100〜¥1,000の範囲で50円刻みです。
            </p>
            <div className={styles.feeBox}>
              <h3>手数料について</h3>
              <ul>
                <li>決済手数料: 3.6%（Stripe決済の場合）</li>
                <li>プラットフォーム手数料: 10%</li>
                <li>例：¥500の記事の場合、手数料合計¥68、投稿者への支払い¥432</li>
              </ul>
            </div>
          </div>

          {/* 支払い方法 */}
          <div className={styles.infoCard}>
            <h2>支払い方法</h2>
            <div className={styles.paymentGrid}>
              <div className={styles.paymentItem}>
                <div className={styles.paymentIcon}>💳</div>
                <div>クレジットカード</div>
              </div>
              <div className={styles.paymentItem}>
                <div className={styles.paymentIcon}>📱</div>
                <div>Google Pay</div>
              </div>
              <div className={styles.paymentItem}>
                <div className={styles.paymentIcon}>🛒</div>
                <div>Amazon Pay</div>
              </div>
              <div className={styles.paymentItem}>
                <div className={styles.paymentIcon}>💰</div>
                <div>Paidy</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  )
}
