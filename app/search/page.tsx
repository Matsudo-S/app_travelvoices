import Link from 'next/link'
import Layout from '../components/layout/Layout'
import LessonCard from '../components/ui/lesson-card/lesson-card'
import { createClient } from '@/lib/supabase/server'
import { fetchAuthors } from '@/lib/authors'
import { searchPosts } from '@/lib/search-posts'
import { CATEGORIES, PREFECTURES } from '@/lib/constants'
import { categoryLabel } from '@/lib/categories'
import styles from './search.module.css'

export default async function SearchPage({
  searchParams,
}: {
  searchParams?: Promise<{ keyword?: string; category?: string; prefecture?: string }>
}) {
  const params = await searchParams
  const keyword = params?.keyword?.trim() ?? ''
  const category = params?.category?.trim() ?? ''
  const prefecture = params?.prefecture?.trim() ?? ''
  const supabase = await createClient()
  const posts = await searchPosts(supabase as never, { keyword, category, prefecture })
  const authors = await fetchAuthors(supabase, posts.map((post) => post.author_id))
  const hasFilter = !!(keyword || category || prefecture)

  return (
    <Layout>
      <div className={styles.page}>
        <div className={styles.container}>
          <p className={styles.eyebrow}>SEARCH</p>
          <h1 className={styles.title}>記事を探す</h1>
          <form className={styles.searchForm} action="/search" method="get">
            <input className={styles.searchInput} type="search" name="keyword"
              defaultValue={keyword} placeholder="タイトルや本文の言葉で検索" aria-label="キーワード" />
            <select className={styles.searchSelect} name="category" defaultValue={category} aria-label="カテゴリ">
              <option value="">カテゴリすべて</option>
              {category && !CATEGORIES.includes(category) && (
                <option value={category}>{categoryLabel(category)}</option>
              )}
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>{categoryLabel(cat)}</option>
              ))}
            </select>
            <select className={styles.searchSelect} name="prefecture" defaultValue={prefecture} aria-label="都道府県">
              <option value="">都道府県すべて</option>
              {prefecture && !PREFECTURES.includes(prefecture) && (
                <option value={prefecture}>{prefecture}</option>
              )}
              {PREFECTURES.map((pref) => (
                <option key={pref} value={pref}>{pref}</option>
              ))}
            </select>
            <button className={styles.searchButton} type="submit">検索</button>
          </form>
          {hasFilter && (
            <p className={styles.filterNote}>
              {posts.length}件見つかりました。
              <Link href="/search" className={styles.clearLink}>条件をすべて解除</Link>
            </p>
          )}
          {posts.length > 0 ? (
            <div className={styles.grid}>
              {posts.map((post, i) => (
                <LessonCard key={post.id} lesson={post as never} index={i}
                  author={post.author_id ? authors.get(post.author_id) ?? null : null} />
              ))}
            </div>
          ) : (
            <div className={styles.empty}>
              <p>{hasFilter ? '条件に合う記事が見つかりませんでした。' : 'まだ記事がありません。最初の旅の記録を投稿してみませんか。'}</p>
              <Link href="/create-post" className={styles.emptyLink}>自分の旅を投稿する</Link>
            </div>
          )}
        </div>
      </div>
    </Layout>
  )
}
