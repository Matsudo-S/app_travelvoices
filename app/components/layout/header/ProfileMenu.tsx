'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { getFollowCounts } from '@/lib/follows'
import styles from './profile-menu.module.css'

interface Props {
  userId: string
  fallbackName?: string
  fallbackAvatarUrl?: string
}

export default function ProfileMenu({ userId, fallbackName = '', fallbackAvatarUrl = '' }: Props) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [name, setName] = useState(fallbackName)
  const [avatarUrl, setAvatarUrl] = useState(fallbackAvatarUrl)
  const [counts, setCounts] = useState({ following: 0, followers: 0 })
  const rootRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const supabase = createClient()
    let cancelled = false
    ;(async () => {
      const [{ data: profile }, followCounts] = await Promise.all([
        supabase.from('profiles').select('display_name, avatar_url').eq('user_id', userId).maybeSingle(),
        getFollowCounts(supabase, userId),
      ])
      if (cancelled) return
      if (profile?.display_name) setName(profile.display_name)
      if (profile?.avatar_url) setAvatarUrl(profile.avatar_url)
      setCounts(followCounts)
    })()
    return () => { cancelled = true }
  }, [userId])

  useEffect(() => {
    if (!open) return
    const onClick = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', onClick)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onClick)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const handleSignOut = async () => {
    const supabase = createClient()
    const { error } = await supabase.auth.signOut()
    if (!error) {
      // ログアウトでこのメニュー自体が消えるため、トーストは遷移先で表示する
      sessionStorage.setItem('travelvoices:toast', 'ログアウトしました')
    }
    setOpen(false)
    router.push('/')
    router.refresh()
  }

  const displayName = name.trim() || '表示名未設定'

  return (
    <div className={styles.root} ref={rootRef}>
      <button
        type="button"
        className={styles.avatarButton}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="プロフィールメニュー"
        onClick={() => setOpen((v) => !v)}
      >
        {avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={avatarUrl} alt="" className={styles.avatar} />
        ) : (
          <span className={styles.avatarFallback} aria-hidden="true">{displayName.slice(0, 1)}</span>
        )}
      </button>
      {open && (
        <div className={styles.menu} role="menu">
          <div className={styles.menuHeader}>
            {avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={avatarUrl} alt="" className={styles.menuAvatar} />
            ) : (
              <span className={styles.menuAvatarFallback} aria-hidden="true">{displayName.slice(0, 1)}</span>
            )}
            <p className={styles.menuName}>{displayName}</p>
            <p className={styles.counts}>
              <span><strong>{counts.following}</strong> フォロー中</span>
              <span><strong>{counts.followers}</strong> フォロワー</span>
            </p>
          </div>
          <Link href="/mypage" className={styles.menuLink} role="menuitem" onClick={() => setOpen(false)}>
            マイページ
          </Link>
          <Link href={`/profile/${userId}`} className={styles.menuLink} role="menuitem" onClick={() => setOpen(false)}>
            公開プロフィールを見る
          </Link>
          <button type="button" className={styles.menuLink} role="menuitem" onClick={handleSignOut}>
            ログアウト
          </button>
        </div>
      )}
    </div>
  )
}
