export interface SearchPost {
  id: string | number
  title: string | null
  description: string | null
  price: number
  created_at: string | null
  author_id: string | null
  categories?: string[] | null
  prefectures?: string[] | null
  rating_avg?: number | null
  rating_count?: number | null
}

interface SupabaseLike {
  rpc: (fn: string, args: Record<string, string>) => PromiseLike<{ data: SearchPost[] | null; error: unknown }>
  from: (table: string) => {
    select: (columns: string) => {
      order: (column: string, opts: { ascending: boolean }) => {
        limit: (n: number) => PromiseLike<{ data: SearchPost[] | null; error: unknown }>
      }
    }
  }
}

/**
 * 記事検索。RPCがあればタイトル・説明・本文（有料含む）＋カテゴリ/都道府県で絞り込み、
 * 無いDBでは公開列の一覧にフォールバックする（画面を壊さない）。
 */
export async function searchPosts(
  supabase: SupabaseLike,
  params: { keyword?: string; category?: string; prefecture?: string },
): Promise<SearchPost[]> {
  try {
    const { data, error } = await supabase.rpc('search_posts', {
      p_keyword: params.keyword ?? '',
      p_category: params.category ?? '',
      p_prefecture: params.prefecture ?? '',
    })
    if (!error && data) return data
  } catch {
    // フォールバックへ
  }
  const { data } = await supabase
    .from('post')
    .select('id, title, description, price, created_at, author_id')
    .order('created_at', { ascending: false })
    .limit(50)
  return data ?? []
}
