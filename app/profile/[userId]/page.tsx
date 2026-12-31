import { notFound } from 'next/navigation'
import Layout from '../../components/layout/Layout'
import { createClient } from '@/lib/supabase/server'
import styles from './profile.module.css'
import FollowButton from './FollowButton'
import { getFollowCounts } from '@/lib/follows'

export default async function PublicProfilePage({
  params,
}: {
  params: Promise<{ userId: string }>
}) {
  const { userId } = await params
  const supabase = await createClient()
  const { data: profile } = await supabase
    .from('profiles')
    .select('user_id, display_name, avatar_url, bio')
    .eq('user_id', userId)
    .maybeSingle()

  if (!profile) notFound()

  const displayName = profile.display_name?.trim() || '表示名未設定'
  const counts = await getFollowCounts(supabase, userId)

  return (
    <Layout>
      <div className={styles.pageWrapper}>
        <article className={styles.card}>
          {profile.avatar_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={profile.avatar_url} alt="" className={styles.avatar} />
          ) : (
            <div className={styles.avatarFallback} aria-hidden="true">
              {displayName.slice(0, 1)}
            </div>
          )}
          <h1 className={styles.name}>{displayName}</h1>
          <p className={styles.bio}>{profile.bio?.trim() || '自己紹介はまだありません。'}</p>
          <p className={styles.counts}>
            <span><strong>{counts.following}</strong> フォロー中</span>
            <span><strong>{counts.followers}</strong> フォロワー</span>
          </p>
          <FollowButton targetUserId={userId} />
        </article>
      </div>
    </Layout>
  )
}
