'use client'

import { useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { SUBSCRIPTION_PRICE_OPTIONS } from '@/lib/price'
import { useToast } from '@/hooks/useToast'
import Toast from '@/components/ui/toast/toast'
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
}

export default function SubscriptionSection({ userId, subscriptionPrice, subscriberCount, subscriptions }: Props) {
  const { toast, showToast } = useToast()
  const [price, setPrice] = useState<string>(subscriptionPrice ? String(subscriptionPrice) : '')
  const [saving, setSaving] = useState(false)
  const [cancelingId, setCancelingId] = useState<string | null>(null)
  const [rows, setRows] = useState(subscriptions)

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

      <h3 className={styles.subTitle}>自分の月額プラン</h3>
      <p className={styles.sectionNote}>
        価格を設定すると、読者が月額で購読できるようになります。現在の購読者は{subscriberCount}人です。
      </p>
      <div className={styles.priceSettingRow}>
        <label className={styles.priceLabel} htmlFor="subscription-price">月額価格</label>
        <select
          id="subscription-price"
          className={styles.priceSelect}
          value={price}
          onChange={(e) => setPrice(e.target.value)}
        >
          <option value="">受け付けない</option>
          {SUBSCRIPTION_PRICE_OPTIONS.map((option) => (
            <option key={option} value={option}>{option.toLocaleString('ja-JP')}円</option>
          ))}
        </select>
        <button type="button" className={styles.savePriceButton} disabled={saving} onClick={savePrice}>
          {saving ? '保存中…' : '保存する'}
        </button>
      </div>
      <Toast message={toast.message} type={toast.type} show={toast.show} />
    </section>
  )
}
