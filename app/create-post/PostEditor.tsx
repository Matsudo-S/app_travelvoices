'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { PRICE_OPTIONS, formatPrice, isValidPrice } from '@/lib/price'
import { useToast } from '@/hooks/useToast'
import Toast from '@/components/ui/toast/toast'
import LoginButton from '@/components/ui/login-button/LoginButton'
import styles from './create-post.module.css'

export default function PostEditor() {
  const router = useRouter()
  const { toast, showToast } = useToast()
  const [userId, setUserId] = useState<string | null>(null)
  const [checked, setChecked] = useState(false)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [body, setBody] = useState('')
  const [price, setPrice] = useState(0)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    createClient().auth.getUser().then(({ data }) => {
      setUserId(data.user?.id ?? null)
      setChecked(true)
    })
  }, [])

  if (!checked) return null
  if (!userId) {
    return (
      <div className={styles.loginNotice}>
        <p>記事を投稿するにはログインが必要です。</p>
        <LoginButton />
      </div>
    )
  }

  const handleSubmit = async () => {
    if (!title.trim() || !body.trim()) {
      showToast('タイトルと本文を入力してください', 'error')
      return
    }
    if (!isValidPrice(price)) {
      showToast('価格を確認してください', 'error')
      return
    }
    setSaving(true)
    const supabase = createClient()
    const { data, error } = await supabase
      .from('post')
      .insert({
        author_id: userId,
        title: title.trim(),
        description: description.trim(),
        body: body.trim(),
        price,
      })
      .select('id')
      .single()
    setSaving(false)
    if (error || !data) {
      showToast('投稿に失敗しました', 'error')
      return
    }
    showToast('記事を投稿しました', 'success')
    router.push(`/lesson/${data.id}`)
  }

  return (
    <div className={styles.form}>
      <label className={styles.field}>
        <span className={styles.label}>タイトル</span>
        <input className={styles.input} value={title} maxLength={100}
          onChange={(e) => setTitle(e.target.value)} placeholder="旅のタイトル" />
      </label>
      <label className={styles.field}>
        <span className={styles.label}>説明（購入前にも表示されます）</span>
        <textarea className={styles.textarea} rows={3} maxLength={300} value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="どんな旅だったか、冒頭だけ紹介しましょう" />
      </label>
      <label className={styles.field}>
        <span className={styles.label}>本文</span>
        <textarea className={styles.textarea} rows={14} value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="旅程、かかった費用、良かった点も失敗談も書いてみましょう" />
      </label>
      <label className={styles.field}>
        <span className={styles.label}>価格</span>
        <select className={styles.select} value={price}
          onChange={(e) => setPrice(Number(e.target.value))}>
          {PRICE_OPTIONS.map((p) => (
            <option key={p} value={p}>{p === 0 ? '無料' : formatPrice(p)}</option>
          ))}
        </select>
        <span className={styles.note}>
          {price === 0
            ? '誰でも本文まで読めます。'
            : `購入した人だけが本文を読めます。説明文は購入前にも表示されます。`}
        </span>
      </label>
      <button type="button" className={styles.submit} disabled={saving} onClick={handleSubmit}>
        {saving ? '投稿中…' : '記事を投稿する'}
      </button>
      <Toast message={toast.message} type={toast.type} show={toast.show} />
    </div>
  )
}
