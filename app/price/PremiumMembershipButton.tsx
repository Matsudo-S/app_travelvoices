'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useToast } from '@/hooks/useToast'
import Toast from '@/components/ui/toast/toast'
import LoginButton from '@/components/ui/login-button/LoginButton'
import { PREMIUM_MEMBERSHIP_PRICE } from '@/lib/price'
import styles from './price.module.css'

interface Props {
  loggedIn: boolean
  isMember: boolean
  cancelAtPeriodEnd?: boolean
  currentPeriodEnd?: string | null
}

export default function PremiumMembershipButton({ loggedIn, isMember, cancelAtPeriodEnd, currentPeriodEnd }: Props) {
  const { toast, showToast } = useToast()
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const membership = params.get('membership')
    if (membership === 'success') {
      showToast('有料会員への加入が完了しました', 'success')
    } else if (membership === 'cancel') {
      showToast('加入手続きをキャンセルしました', 'info')
    }
    if (membership) {
      params.delete('membership')
      params.delete('session_id')
      const query = params.toString()
      window.history.replaceState(null, '', `${window.location.pathname}${query ? `?${query}` : ''}`)
    }
    // 初回表示時だけ確認する
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (isMember) {
    return (
      <div className={styles.buttonWrap}>
        <p className={styles.memberNote}>
          有料会員に加入中です。
          {currentPeriodEnd && `次回更新日は${new Date(currentPeriodEnd).toLocaleDateString('ja-JP')}です。`}
          {cancelAtPeriodEnd && '解約予定のため、期間末まで有効です。'}
        </p>
        <Link href="/mypage" className={styles.secondaryButton}>マイページで確認する</Link>
        <Toast message={toast.message} type={toast.type} show={toast.show} />
      </div>
    )
  }

  if (!loggedIn) {
    return (
      <div className={styles.buttonWrap}>
        <p className={styles.memberNote}>有料会員になるにはログインが必要です。</p>
        <LoginButton />
        <Toast message={toast.message} type={toast.type} show={toast.show} />
      </div>
    )
  }

  const handleJoin = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/membership', { method: 'POST' })
      const data = await res.json().catch(() => ({}))
      if (res.status === 401) {
        setLoading(false)
        showToast('ログインが必要です', 'error')
        return
      }
      if (!res.ok || !data.url) throw new Error()
      window.location.href = data.url
    } catch {
      setLoading(false)
      showToast('加入手続きを開始できませんでした', 'error')
    }
  }

  return (
    <div className={styles.buttonWrap}>
      <button type="button" className={styles.primaryButton} disabled={loading} onClick={handleJoin}>
        {loading ? '手続き中…' : `有料会員になる（月額${PREMIUM_MEMBERSHIP_PRICE.toLocaleString('ja-JP')}円）`}
      </button>
      <p className={styles.memberNote}>クレジットカードで毎月自動更新されます。解約はいつでもマイページからできます。</p>
      <Toast message={toast.message} type={toast.type} show={toast.show} />
    </div>
  )
}
