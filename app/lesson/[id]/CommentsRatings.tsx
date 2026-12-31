'use client'

import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { fetchAuthors, formatPostDate, type AuthorProfile } from '@/lib/authors'
import { formatRating, isValidScore } from '@/lib/categories'
import { useToast } from '@/hooks/useToast'
import Toast from '@/components/ui/toast/toast'
import LoginButton from '@/components/ui/login-button/LoginButton'
import styles from './comments-ratings.module.css'

interface CommentRow {
  id: string
  user_id: string
  body: string
  created_at: string
}

const SCORES = [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5]

export default function CommentsRatings({
  postId,
  authorId,
}: {
  postId: string
  authorId: string | null
}) {
  const { toast, showToast } = useToast()
  const [userId, setUserId] = useState<string | null>(null)
  const [comments, setComments] = useState<CommentRow[]>([])
  const [authors, setAuthors] = useState<Map<string, AuthorProfile>>(new Map())
  const [draft, setDraft] = useState('')
  const [avg, setAvg] = useState<number | null>(null)
  const [count, setCount] = useState(0)
  const [myScore, setMyScore] = useState<number | null>(null)
  const [loaded, setLoaded] = useState(false)

  const load = useCallback(async () => {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    setUserId(user?.id ?? null)
    const [commentRes, ratingRes] = await Promise.all([
      supabase.from('comments').select('id, user_id, body, created_at')
        .eq('post_id', postId).order('created_at', { ascending: true }).limit(100),
      supabase.from('ratings').select('user_id, score').eq('post_id', postId),
    ])
    const rows = (commentRes.data ?? []) as CommentRow[]
    setComments(rows)
    setAuthors(await fetchAuthors(supabase as never, rows.map((c) => c.user_id)))
    const ratings = (ratingRes.data ?? []) as { user_id: string; score: number }[]
    setCount(ratings.length)
    setAvg(ratings.length ? ratings.reduce((sum, r) => sum + Number(r.score), 0) / ratings.length : null)
    const mine = user ? ratings.find((r) => r.user_id === user.id) : undefined
    setMyScore(mine ? Number(mine.score) : null)
    setLoaded(true)
  }, [postId])

  useEffect(() => { load() }, [load])

  const submitComment = async () => {
    if (!draft.trim()) return
    const supabase = createClient()
    const { error } = await supabase.from('comments').insert({
      post_id: postId, user_id: userId, body: draft.trim(),
    })
    if (error) { showToast('コメントを投稿できませんでした', 'error'); return }
    setDraft('')
    showToast('コメントを投稿しました', 'success')
    load()
  }

  const deleteComment = async (id: string) => {
    const supabase = createClient()
    const { error } = await supabase.from('comments').delete().eq('id', id)
    if (error) { showToast('コメントを削除できませんでした', 'error'); return }
    showToast('コメントを削除しました', 'info')
    load()
  }

  const rate = async (score: number) => {
    if (!isValidScore(score)) return
    const supabase = createClient()
    const { error } = await supabase.from('ratings').upsert(
      { post_id: postId, user_id: userId, score, updated_at: new Date().toISOString() },
      { onConflict: 'post_id,user_id' },
    )
    if (error) { showToast('評価できませんでした', 'error'); return }
    showToast('評価しました', 'success')
    load()
  }

  const isAuthor = !!userId && userId === authorId
  const displayScore = myScore ?? avg ?? 0

  return (
    <section className={styles.wrap} aria-label="評価とコメント">
      <h2 className={styles.title}>読んだ人の評価とコメント</h2>
      <p className={styles.summary}>
        {formatRating(avg, count) ?? 'まだ評価はありません'}
        <span className={styles.summaryNote}>購入前の参考にどうぞ</span>
      </p>

      {!loaded ? null : !userId ? (
        <div className={styles.loginNotice}>
          <p>評価やコメントをするにはログインが必要です。</p>
          <LoginButton />
        </div>
      ) : isAuthor ? (
        <p className={styles.note}>あなたの記事です。自分の記事は評価できません。</p>
      ) : (
        <div className={styles.rateBox}>
          <span className={styles.rateLabel}>
            {myScore != null ? `あなたの評価：${myScore.toFixed(1)}` : 'この記事を評価する'}
          </span>
          <div className={styles.stars} role="radiogroup" aria-label="評価（0.5刻み）">
            {SCORES.map((score) => (
              <button
                key={score}
                type="button"
                role="radio"
                aria-checked={myScore === score}
                aria-label={`${score.toFixed(1)}点`}
                title={`${score.toFixed(1)}点`}
                className={`${styles.starButton} ${score <= displayScore ? styles.starOn : ''} ${score % 1 !== 0 ? styles.starHalf : ''}`}
                onClick={() => rate(score)}
              >
                ★
              </button>
            ))}
          </div>
          <span className={styles.note}>星は0.5刻みで選べます。あとから変更もできます。</span>
        </div>
      )}

      {comments.length > 0 ? (
        <ul className={styles.commentList}>
          {comments.map((comment) => {
            const author = authors.get(comment.user_id)
            const name = author?.display_name?.trim() || '表示名未設定'
            return (
              <li key={comment.id} className={styles.comment}>
                <div className={styles.commentHead}>
                  <Link href={`/profile/${comment.user_id}`} className={styles.commentAuthor}>
                    {author?.avatar_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={author.avatar_url} alt="" className={styles.avatar} />
                    ) : (
                      <span className={styles.avatarFallback} aria-hidden="true">{name.slice(0, 1)}</span>
                    )}
                    <span>{name}</span>
                  </Link>
                  <time dateTime={comment.created_at}>{formatPostDate(comment.created_at)}</time>
                  {userId === comment.user_id && (
                    <button type="button" className={styles.deleteButton}
                      onClick={() => deleteComment(comment.id)}>削除</button>
                  )}
                </div>
                <p className={styles.commentBody}>{comment.body}</p>
              </li>
            )
          })}
        </ul>
      ) : (
        <p className={styles.note}>まだコメントはありません。</p>
      )}

      {userId && (
        <div className={styles.form}>
          <label className={styles.formLabel} htmlFor="comment-body">コメントを書く</label>
          <textarea
            id="comment-body"
            className={styles.textarea}
            rows={3}
            maxLength={1000}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="参考になった点、気になった点など"
          />
          <button type="button" className={styles.submitButton} onClick={submitComment}>
            コメントを投稿
          </button>
        </div>
      )}
      <Toast message={toast.message} type={toast.type} show={toast.show} />
    </section>
  )
}
