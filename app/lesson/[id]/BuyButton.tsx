'use client'

import { useState } from 'react'
import { useToast } from '@/hooks/useToast'
import Toast from '@/components/ui/toast/toast'
import LoginButton from '@/components/ui/login-button/LoginButton'
import { formatPrice } from '@/lib/price'
import styles from './lesson-detail.module.css'

export default function BuyButton({ postId, price, loggedIn }: { postId: string; price: number; loggedIn: boolean }) {
  const { toast, showToast } = useToast()
  const [loading, setLoading] = useState(false)

  if (!loggedIn) {
    return (
      <div className={styles.paywall}>
        <p className={styles.paywallText}>ログインして購入すると、本文の続きが読めます。</p>
        <LoginButton />
      </div>
    )
  }

  const handleBuy = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ postId }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || !data.url) throw new Error()
      window.location.href = data.url
    } catch {
      setLoading(false)
      showToast('購入手続きを開始できませんでした', 'error')
    }
  }

  return (
    <div className={styles.paywall}>
      <p className={styles.paywallText}>この記事の続きは有料です。購入すると本文が読めます。</p>
      <button type="button" className={styles.buyButton} disabled={loading} onClick={handleBuy}>
        {loading ? '手続き中…' : `${formatPrice(price)}で購入する`}
      </button>
      <Toast message={toast.message} type={toast.type} show={toast.show} />
    </div>
  )
}
