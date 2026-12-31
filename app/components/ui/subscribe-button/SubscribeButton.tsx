'use client'

import { useState } from 'react'
import { useToast } from '@/hooks/useToast'
import Toast from '@/components/ui/toast/toast'
import LoginButton from '@/components/ui/login-button/LoginButton'
import styles from './subscribe-button.module.css'

interface Props {
  authorId: string
  price: number
  loggedIn: boolean
  isOwn?: boolean
  isSubscribed?: boolean
  returnPath: string
}

export default function SubscribeButton({ authorId, price, loggedIn, isOwn, isSubscribed, returnPath }: Props) {
  const { toast, showToast } = useToast()
  const [loading, setLoading] = useState(false)

  if (isOwn) return null
  if (isSubscribed) {
    return <p className={styles.subscribedNote}>この作者の月額プランを購読中です。有料記事が読めます。</p>
  }
  if (!loggedIn) {
    return (
      <div className={styles.wrap}>
        <p className={styles.note}>月額{price.toLocaleString('ja-JP')}円で購読すると、この作者の有料記事がすべて読めます。</p>
        <LoginButton />
      </div>
    )
  }

  const handleSubscribe = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ authorId, returnPath }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || !data.url) throw new Error()
      window.location.href = data.url
    } catch {
      setLoading(false)
      showToast('購読手続きを開始できませんでした', 'error')
    }
  }

  return (
    <div className={styles.wrap}>
      <button type="button" className={styles.button} disabled={loading} onClick={handleSubscribe}>
        {loading ? '手続き中…' : `月額${price.toLocaleString('ja-JP')}円で購読する`}
      </button>
      <p className={styles.note}>購読中はこの作者の有料記事がすべて読めます。解約はいつでもできます。</p>
      <Toast message={toast.message} type={toast.type} show={toast.show} />
    </div>
  )
}
