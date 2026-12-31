'use client'

import Link from 'next/link'
import { ReactNode, useState } from 'react'
import styles from './mypage.module.css'

const TABS = [
  { id: 'profile', label: 'プロフィール', sub: 'Profile' },
  { id: 'subscription', label: 'サブスクリプション', sub: 'Subscription' },
  { id: 'purchases', label: '購入した記事', sub: 'Purchases' },
  { id: 'bookmarks', label: 'ブックマーク', sub: 'Bookmarks' },
] as const

type TabId = (typeof TABS)[number]['id']

export default function MyPageShell({ profileEditor, purchases = [] }: { profileEditor: ReactNode; purchases?: { id: string; title: string; amount: number }[] }) {
  const [tab, setTab] = useState<TabId>('profile')

  return (
    <div className={styles.shell}>
      <nav className={styles.sidebar} aria-label="マイページメニュー">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            aria-current={tab === t.id ? 'page' : undefined}
            className={`${styles.sideLink} ${tab === t.id ? styles.sideLinkActive : ''}`}
            onClick={() => setTab(t.id)}
          >
            <span className={styles.sideLinkSub}>{t.sub}</span>
            <span>{t.label}</span>
          </button>
        ))}
      </nav>

      <div className={styles.shellMain}>
        {tab === 'profile' && profileEditor}

        {tab === 'subscription' && (
          <section className={styles.section}>
            <div className={styles.sectionHeader}>
              <h2 className={styles.sectionTitle}>サブスクリプション</h2>
              <p className={styles.sectionNote}>
                作者を応援する月額プランの契約状況が、ここで確認できるようになります。
              </p>
            </div>
            <div className={styles.emptyState}>
              <p>契約状況の表示は準備中です。</p>
              <Link href="/price" className={styles.emptyLink}>料金プランを見る</Link>
            </div>
          </section>
        )}

        {tab === 'purchases' && (
          <section className={styles.section}>
            <div className={styles.sectionHeader}>
              <h2 className={styles.sectionTitle}>購入した記事</h2>
              <p className={styles.sectionNote}>有料記事を購入すると、ここに一覧が表示されます。</p>
            </div>
            {purchases.length > 0 ? (
              <ul className={styles.purchaseList}>
                {purchases.map((post) => (
                  <li key={post.id} className={styles.purchaseItem}>
                    <Link href={`/lesson/${post.id}`} className={styles.purchaseLink}>{post.title}</Link>
                    <span className={styles.purchaseAmount}>{post.amount.toLocaleString('ja-JP')}円</span>
                  </li>
                ))}
              </ul>
            ) : (
              <div className={styles.emptyState}>
                <p>購入した記事はまだありません。</p>
                <Link href="/search" className={styles.emptyLink}>記事を探す</Link>
              </div>
            )}
          </section>
        )}

        {tab === 'bookmarks' && (
          <section className={styles.section}>
            <div className={styles.sectionHeader}>
              <h2 className={styles.sectionTitle}>ブックマーク</h2>
              <p className={styles.sectionNote}>保存した記事が、ここに一覧で表示されます。</p>
            </div>
            <div className={styles.emptyState}>
              <p>ブックマークした記事はまだありません。</p>
              <Link href="/search" className={styles.emptyLink}>記事を探す</Link>
            </div>
          </section>
        )}
      </div>
    </div>
  )
}
