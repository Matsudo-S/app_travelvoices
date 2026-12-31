import Link from 'next/link'
import Layout from '../components/layout/Layout'
import styles from './price.module.css'

export default function PricePage() {
  return (
    <Layout>
      <div className={styles.page}>
        <div className={styles.container}>
          <h1 className={styles.title}>料金プラン</h1>

          <div className={styles.plans}>
            {/* 無料 */}
            <div className={styles.card}>
              <h2 className={styles.planName}>無料記事</h2>
              <div className={`${styles.price} ${styles.priceFree}`}>¥0</div>
              <ul className={styles.features}>
                <li>✓ 無料記事の閲覧</li>
                <li>✓ 記事の検索</li>
                <li>✓ ブックマーク機能</li>
                <li>✓ コメント機能</li>
              </ul>
              <div className={styles.cardFooter}>
                <Link href="/search" className={styles.freeButton}>記事を探す</Link>
              </div>
            </div>

            {/* 個別記事 */}
            <div className={`${styles.card} ${styles.cardPremium}`}>
              <div className={styles.badge}>おすすめ</div>
              <h2 className={styles.planName}>個別記事の購入</h2>
              <div className={styles.price}>¥50〜¥500</div>
              <ul className={styles.features}>
                <li>✓ 気になる記事だけを購入</li>
                <li>✓ 価格は作者が50円刻みで設定</li>
                <li>✓ 購入した記事はずっと読める</li>
                <li>✓ 行程・スポット・地図・画像・本文まで閲覧可能</li>
              </ul>
              <div className={styles.cardFooter}>
                <Link href="/search" className={styles.freeButton}>有料記事を探す</Link>
              </div>
            </div>

            {/* 作者サブスク */}
            <div className={styles.card}>
              <h2 className={styles.planName}>作者の月額プラン</h2>
              <div className={styles.price}>¥100〜¥1,000/月</div>
              <ul className={styles.features}>
                <li>✓ 購読中はその作者の有料記事が読み放題</li>
                <li>✓ 価格は作者が50円刻みで設定</li>
                <li>✓ いつでも解約可能（期間末まで読めます）</li>
              </ul>
              <div className={styles.cardFooter}>
                <Link href="/search" className={styles.freeButton}>作者を探す</Link>
              </div>
            </div>
          </div>

          {/* 手数料について */}
          <div className={styles.infoCard}>
            <h2>手数料について</h2>
            <p>
              個別記事の購入と作者の月額プランは、どちらも手数料合計20%（Stripe決済手数料込み）で、
              作者の取り分は80%です。
            </p>
            <div className={styles.feeBox}>
              <h3>手数料について</h3>
              <ul>
                <li>手数料合計: 20%（Stripe決済手数料込み）</li>
                <li>投稿者の取り分: 80%</li>
                <li>例：¥500の記事の場合、手数料¥100、投稿者への支払い¥400</li>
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
