export interface AuthorProfile {
  user_id: string
  display_name: string | null
  avatar_url: string | null
}

interface SupabaseLike {
  from: (table: string) => {
    select: (columns: string) => {
      in: (column: string, values: string[]) => PromiseLike<{
        data: AuthorProfile[] | null
        error: unknown
      }>
    }
  }
}

/**
 * 記事一覧用に作者プロフィール（公開列のみ）をまとめて取得する。
 * 取得に失敗しても一覧表示は壊さず、作者不明として扱う。
 */
export async function fetchAuthors(
  supabase: SupabaseLike,
  authorIds: (string | null | undefined)[],
): Promise<Map<string, AuthorProfile>> {
  const ids = [...new Set(authorIds.filter((id): id is string => !!id))]
  const map = new Map<string, AuthorProfile>()
  if (ids.length === 0) return map
  try {
    const { data } = await supabase
      .from('profiles')
      .select('user_id, display_name, avatar_url')
      .in('user_id', ids)
    for (const profile of data ?? []) map.set(profile.user_id, profile)
  } catch {
    // 作者表示は補助情報なので、失敗しても記事一覧は出す
  }
  return map
}

export function formatPostDate(createdAt?: string | null): string | null {
  if (!createdAt) return null
  const date = new Date(createdAt)
  if (Number.isNaN(date.getTime())) return null
  return new Intl.DateTimeFormat('ja-JP', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(date)
}
