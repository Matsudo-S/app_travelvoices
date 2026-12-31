'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import styles from './profile.module.css'

export default function FollowButton({ targetUserId }: { targetUserId: string }) {
  const [myId, setMyId] = useState<string | null>(null)
  const [following, setFollowing] = useState<boolean | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const supabase = createClient()
    let cancelled = false
    ;(async () => {
      const { data } = await supabase.auth.getUser()
      const uid = data.user?.id ?? null
      if (cancelled) return
      setMyId(uid)
      if (!uid || uid === targetUserId) { setFollowing(false); return }
      const { data: row } = await supabase
        .from('follows').select('follower_id')
        .eq('follower_id', uid).eq('following_id', targetUserId).maybeSingle()
      if (!cancelled) setFollowing(Boolean(row))
    })()
    return () => { cancelled = true }
  }, [targetUserId])

  if (!myId || myId === targetUserId || following === null) return null

  const toggle = async () => {
    setBusy(true); setError('')
    const supabase = createClient()
    const { error: err } = following
      ? await supabase.from('follows').delete().eq('follower_id', myId).eq('following_id', targetUserId)
      : await supabase.from('follows').insert({ follower_id: myId, following_id: targetUserId })
    setBusy(false)
    if (err) { setError('フォローの更新に失敗しました。時間をおいてもう一度お試しください。'); return }
    setFollowing(!following)
  }

  return (
    <div className={styles.followWrap}>
      <button type="button" onClick={toggle} disabled={busy}
        className={following ? styles.followingButton : styles.followButton}>
        {busy ? '更新中…' : following ? 'フォロー中' : 'フォローする'}
      </button>
      {error && <p className={styles.followError}>{error}</p>}
    </div>
  )
}
