'use client'

import { useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { SUBSCRIPTION_PRICE_OPTIONS } from '@/lib/price'
import { useToast } from '@/hooks/useToast'
import Toast from '@/components/ui/toast/toast'
import { PREMIUM_MEMBERSHIP_PRICE } from '@/lib/price'
import type { PlatformMembership } from '@/lib/membership'
import type { ConnectStatus } from '@/lib/connect'
import PayoutSection from './PayoutSection'
import styles from './mypage.module.css'

export interface MySubscription {
  id: string
  authorId: string
  authorName: string
  price: number
  status: string
  currentPeriodEnd: string | null
  cancelAtPeriodEnd: boolean
}

interface Props {
  userId: string
  subscriptionPrice: number | null
  subscriberCount: number
  subscriptions: MySubscription[]
  membership?: PlatformMembership | null
  connectStatus?: ConnectStatus
  hasPaidPosts?: boolean
}

export default function SubscriptionSection({ userId, subscriptionPrice, subscriberCount, subscriptions, membership, connectStatus = 'not_started', hasPaidPosts = false }: Props) {
  const { toast, showToast } = useToast()
  const [price, setPrice] = useState<string>(subscriptionPrice ? String(subscriptionPrice) : '')
  const [savedPrice, setSavedPrice] = useState<string>(subscriptionPrice ? String(subscriptionPrice) : '')
  const [saving, setSaving] = useState(false)
  const isDirty = price !== savedPrice
  const [cancelingId, setCancelingId] = useState<string | null>(null)
  const [rows, setRows] = useState(subscriptions)
  const [member, setMember] = useState(membership ?? null)
  const [cancelingMembership, setCancelingMembership] = useState(false)

  const cancelMembership = async () => {
    if (!member) return
    setCancelingMembership(true)
    try {
      const res = await fetch('/api/membership/cancel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ membershipId: member.id }),
      })
      if (!res.ok) throw new Error()
      setMember((prev) => (prev ? { ...prev, cancelAtPeriodEnd: true } : prev))
      showToast('解約を受け付けました', 'success')
    } catch {
      showToast('解約できませんでした', 'error')
    } finally {
      setCancelingMembership(false)
    }
  }

  const savePrice = async () => {
    setSaving(true)
    try {
      const supabase = createClient()
      const value = price === '' ? null : Number(price)
      const { data: updated, error } = await supabase
        .from('profiles')
        .update({ subscription_price: value })
        .eq('user_id', userId)
        .select('user_id')
      if (error) throw error
      if (!updated || updated.length === 0) {
        const { error: insertError } = await supabase
          .from('profiles')
          .insert({ user_id: userId, subscription_price: value })
        if (insertError) throw insertError
      }
      setSavedPrice(price)
      showToast('月額プランの価格を保存しました', 'success')
    } catch {
      showToast('価格の保存に失敗しました', 'error')
    } finally {
      setSaving(false)
    }
  }

  const cancel = async (id: string) => {
    setCancelingId(id)
    try {
      const res = await fetch('/api/subscribe/cancel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subscriptionId: id }),
      })
      if (!res.ok) throw new Error()
      setRows((prev) => prev.map((r) => (r.id === id ? { ...r, cancelAtPeriodEnd: true } : r)))
      showToast('解約を受け付けました', 'success')
    } catch {
      showToast('解約できませんでした', 'error')
    } finally {
      setCancelingId(null)
    }
  }

  return (
    <section className={styles.section}>
      <div className={styles.sectionHeader}>
        <h2 className={styles.sectionTitle}>サブスクリプション</h2>
        <p className={styles.sectionNote}>
          作者の月額プランを購読すると、その作者の有料記事がすべて読めます。
        </p>
      </div>

      <h3 className={styles.subTitle}>有料会員</h3>
      {member ? (
        <ul className={styles.purchaseList}>
          <li className={styles.subscriptionItem}>
            <div>
              <span className={styles.purchaseLink}>travelvoices 有料会員</span>
              <p className={styles.subscriptionMeta}>
                月額{member.price.toLocaleString('ja-JP')}円
                {member.currentPeriodEnd && `・次回更新日 ${new Date(member.currentPeriodEnd).toLocaleDateString('ja-JP')}`}
                {member.cancelAtPeriodEnd && '・解約予定（期間末まで有効です）'}
              </p>
            </div>
            {!member.cancelAtPeriodEnd && (
              <button
                type="button"
                className={styles.cancelButton}
                disabled={cancelingMembership}
                onClick={cancelMembership}
              >
                {cancelingMembership ? '手続き中…' : '解約する'}
              </button>
            )}
          </li>
        </ul>
      ) : (
        <div className={styles.emptyState}>
          <p>有料会員には加入していません。月額{PREMIUM_MEMBERSHIP_PRICE.toLocaleString('ja-JP')}円で加入できます。</p>
          <Link href="/price" className={styles.emptyLink}>料金プランを見る</Link>
        </div>
      )}

      <h3 className={styles.subTitle}>購読中の作者</h3>
      {rows.length > 0 ? (
        <ul className={styles.purchaseList}>
          {rows.map((row) => (
            <li key={row.id} className={styles.subscriptionItem}>
              <div>
                <Link href={`/profile/${row.authorId}`} className={styles.purchaseLink}>{row.authorName}</Link>
                <p className={styles.subscriptionMeta}>
                  月額{row.price.toLocaleString('ja-JP')}円
                  {row.currentPeriodEnd && `・次回更新日 ${new Date(row.currentPeriodEnd).toLocaleDateString('ja-JP')}`}
                  {row.cancelAtPeriodEnd && '・解約予定（期間末まで読めます）'}
                </p>
              </div>
              {!row.cancelAtPeriodEnd && (
                <button
                  type="button"
                  className={styles.cancelButton}
                  disabled={cancelingId === row.id}
                  onClick={() => cancel(row.id)}
                >
                  {cancelingId === row.id ? '手続き中…' : '解約する'}
                </button>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <div className={styles.emptyState}>
          <p>購読中の作者はまだいません。</p>
          <Link href="/search" className={styles.emptyLink}>記事を探す</Link>
        </div>
      )}

      <PayoutSection
        status={connectStatus}
        hasPaidContent={Boolean(subscriptionPrice) || hasPaidPosts}
      />

      <div className={styles.priceSettingCard}>
        <div className={styles.priceSettingHeader}>
          <h3 className={styles.priceSettingTitle}>月額価格を設定</h3>
          <span className={styles.currentPriceBadge}>
            {savedPrice
              ? `現在：月額${Number(savedPrice).toLocaleString('ja-JP')}円`
              : '現在：受け付けていません'}
          </span>
        </div>
        {connectStatus !== 'enabled' && (
          <p className={styles.priceDirtyNote}>
            月額プランの売上を受け取るには、上記の「売上金の受け取り設定」の完了が必要です。
          </p>
        )}
        <p className={styles.sectionNote}>
          購読者が毎月支払う金額です。価格を設定すると、読者が月額で購読して、あなたの有料記事をすべて読めるようになります。「受け付けない」も選べます。現在の購読者は{subscriberCount}人です。
        </p>
        <div className={styles.priceSettingRow}>
          <div className={styles.priceField}>
            <label className={styles.priceLabel} htmlFor="subscription-price">
              月額価格を選ぶ
            </label>
            <div className={styles.priceSelectWrap}>
              <select
                id="subscription-price"
                className={styles.priceSelect}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
              >
                <option value="">受け付けない</option>
                {savedPrice && !SUBSCRIPTION_PRICE_OPTIONS.includes(Number(savedPrice)) && (
                  <option value={savedPrice}>月額{Number(savedPrice).toLocaleString('ja-JP')}円（現在の設定）</option>
                )}
                {SUBSCRIPTION_PRICE_OPTIONS.map((option) => (
                  <option key={option} value={option}>月額{option.toLocaleString('ja-JP')}円</option>
                ))}
              </select>
              <span className={styles.priceSelectChevron} aria-hidden="true">▼</span>
            </div>
          </div>
          <button
            type="button"
            className={styles.savePriceButton}
            disabled={saving || !isDirty}
            onClick={savePrice}
          >
            {saving ? '保存中…' : isDirty ? 'この価格で保存する' : '保存済み'}
          </button>
        </div>
        {isDirty && (
          <p className={styles.priceDirtyNote}>まだ保存されていません。「この価格で保存する」を押すと反映されます。</p>
        )}
      </div>
      <Toast message={toast.message} type={toast.type} show={toast.show} />
    </section>
  )
}
