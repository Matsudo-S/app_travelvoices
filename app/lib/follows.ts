type SupabaseLike = {
  from: (table: string) => any
}

/** フォロー数・フォロワー数。followsテーブル未作成など失敗時は0を返す。 */
export async function getFollowCounts(supabase: SupabaseLike, userId: string) {
  try {
    const [following, followers] = await Promise.all([
      supabase.from('follows').select('*', { count: 'exact', head: true }).eq('follower_id', userId),
      supabase.from('follows').select('*', { count: 'exact', head: true }).eq('following_id', userId),
    ])
    return {
      following: following.error ? 0 : following.count ?? 0,
      followers: followers.error ? 0 : followers.count ?? 0,
    }
  } catch {
    return { following: 0, followers: 0 }
  }
}
