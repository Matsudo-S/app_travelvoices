'use client'

import { useState } from 'react'
import type { ConnectStatus } from '@/lib/connect'
import { useToast } from '@/hooks/useToast'
import Toast from '@/components/ui/toast/toast'
import styles from './mypage.module.css'

interface Props {
  status: ConnectStatus
  // 有料記事や月額プランを設定しているのに受け取り未完了なら警告を出す
  hasPaidContent: boolean
}

const STATUS_LABEL: Record<ConnectStatus, string> = {
  not_started: '未設定',
  pending: '審査中・設定途中',
  enabled: '有効',
}

export default function PayoutSection({ status, hasPaidContent }: Props) {
  const { toast, showToast } = useToast()
  const [loading, setLoading] = useState(false)

  const go = async (path: string) => {
    setLoading(true)
    try {
      const res = await fetch(path, { method: 'POST' })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || !data.url) throw new Error()
      window.location.href = data.url
    } catch {
      showToast('手続きを開始できませんでした', 'error')
      setLoading(false)
    }
  }

  return (
    <div className={styles.priceSettingCard}>
      <div className={styles.priceSettingHeader}>
        <h3 className={styles.priceSettingTitle}>売上金の受け取り設定</h3>
        <span className={styles.currentPriceBadge}>現在：{STATUS_LABEL[status]}</span>
      </div>
      <p className={styles.sectionNote}>
        有料記事と月額プランの売上は、手数料20%（Stripe決済手数料込み）を引いた80%があなたの取り分です。
        受け取りにはStripeでの口座登録と本人確認が必要です。口座情報はStripe側で管理され、このサイトには保存されません。
      </p>
      {status !== 'enabled' && hasPaidContent && (
        <p className={styles.priceDirtyNote}>
          受け取り設定が完了していないため、現在の売上はまだあなたへ分配されていません。設定を完了してください。
        </p>
      )}
      <div className={styles.priceSettingRow}>
        {status === 'enabled' ? (
          <button
            type="button"
            className={styles.savePriceButton}
            disabled={loading}
            onClick={() => go('/api/connect/dashboard')}
          >
            {loading ? '手続き中…' : 'Stripeダッシュボードを開く'}
          </button>
        ) : (
          <button
            type="button"
            className={styles.savePriceButton}
            disabled={loading}
            onClick={() => go('/api/connect/onboard')}
          >
            {loading ? '手続き中…' : status === 'pending' ? '受け取り設定を続ける' : '受け取り設定を始める'}
          </button>
        )}
      </div>
      <Toast message={toast.message} type={toast.type} show={toast.show} />
    </div>
  )
}
