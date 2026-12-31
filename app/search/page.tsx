import Link from 'next/link'
import Layout from '../components/layout/Layout'
import LessonCard from '../components/ui/lesson-card/lesson-card'
import { createClient } from '@/lib/supabase/server'
import { fetchAuthors } from '@/lib/authors'
import styles from './search.module.css'

export default async function SearchPage({
  searchParams,
}: {
  searchParams?: Promise<{ keyword?: string; category?: string; prefecture?: string }>
}) {
  const params = await searchParams
  const keyword = params?.keyword?.trim() ?? ''
  const supabase = await createClient()
  let query = supabase
    .from('post')
    .select('id, title, description, price, created_at, author_id')
    .order('created_at', { ascending: false })
    .limit(50)
  if (keyword) {
    query = query.or(`title.ilike.%${keyword}%,description.ilike.%${keyword}%`)
  }
  const { data: posts } = await query
  const authors = await fetchAuthors(supabase, (posts ?? []).map((post) => post.author_id))

  return (
    <Layout>
      <div className={styles.page}>
        <div className={styles.container}>
          <p className={styles.eyebrow}>SEARCH</p>
          <h1 className={styles.title}>記事を探す</h1>
          <form className={styles.searchForm} action="/search" method="get">
            <input className={styles.searchInput} type="search" name="keyword"
              defaultValue={keyword} placeholder="目的地やキーワードで検索" aria-label="キーワード" />
            <button className={styles.searchButton} type="submit">検索</button>
          </form>
          {posts && posts.length > 0 ? (
            <div className={styles.grid}>
              {posts.map((post, i) => (
                <LessonCard key={post.id} lesson={post} index={i}
                  author={post.author_id ? authors.get(post.author_id) ?? null : null} />
              ))}
            </div>
          ) : (
            <div className={styles.empty}>
              <p>{keyword ? '条件に合う記事が見つかりませんでした。' : 'まだ記事がありません。最初の旅の記録を投稿してみませんか。'}</p>
              <Link href="/create-post" className={styles.emptyLink}>自分の旅を投稿する</Link>
            </div>
          )}
        </div>
      </div>
    </Layout>
  )
}
