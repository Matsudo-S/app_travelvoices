'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { PRICE_OPTIONS, formatPrice, isValidPrice } from '@/lib/price'
import { formatNights, formatYearMonth, type ItineraryDay, type Spot } from '@/lib/post-content'
import { useToast } from '@/hooks/useToast'
import Toast from '@/components/ui/toast/toast'
import LoginButton from '@/components/ui/login-button/LoginButton'
import MarkdownBody from '@/components/ui/markdown-body/MarkdownBody'
import { applyMarkdown, type MarkdownAction } from '@/lib/markdown-insert'
import { CATEGORIES, PREFECTURES } from '@/lib/constants'
import { categoryLabel, normalizeCategories } from '@/lib/categories'

const TOOLBAR: { action: MarkdownAction; label: string; title: string }[] = [
  { action: 'heading1', label: '見出し大', title: '大きな見出しを入れる' },
  { action: 'heading2', label: '見出し中', title: '中くらいの見出しを入れる' },
  { action: 'bold', label: '太字', title: '選んだ文字を太字にする' },
  { action: 'list', label: '箇条書き', title: '箇条書きにする' },
  { action: 'orderedList', label: '番号リスト', title: '番号付きリストにする' },
  { action: 'quote', label: '引用', title: '引用にする' },
  { action: 'link', label: 'リンク', title: 'リンクを入れる' },
  { action: 'divider', label: '区切り線', title: '区切り線を入れる' },
]
import RouteMapSection from './components/route-map/RouteMapSection'
import type { Location, RouteSegment, SegmentDuration } from './components/route-map/types'
import styles from './create-post.module.css'

const TRAVEL_MODE_LABEL: Record<string, string> = {
  WALKING: '徒歩', DRIVING: '車', TRANSIT: '公共交通機関', BICYCLING: '自転車',
}

const MAX_IMAGES = 10
const MAX_IMAGE_BYTES = 5 * 1024 * 1024

export default function PostEditor() {
  const router = useRouter()
  const { toast, showToast } = useToast()
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const bodyRef = useRef<HTMLTextAreaElement | null>(null)
  const [userId, setUserId] = useState<string | null>(null)
  const [checked, setChecked] = useState(false)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [body, setBody] = useState('')
  const [price, setPrice] = useState(0)
  const [yearMonth, setYearMonth] = useState('')
  const [nights, setNights] = useState('')
  const [destination, setDestination] = useState('')
  const [totalCost, setTotalCost] = useState('')
  const [highlights, setHighlights] = useState<string[]>([''])
  const [itinerary, setItinerary] = useState<ItineraryDay[]>([{ title: '', detail: '' }])
  const [spots, setSpots] = useState<Spot[]>([{ name: '', url: '', note: '' }])
  const [routeSpots, setRouteSpots] = useState<(Spot & { id: string })[]>([])
  const spotEditsRef = useRef<Record<string, { note?: string; durationText?: string; durationEdited?: boolean }>>({})
  const [images, setImages] = useState<File[]>([])
  const [categories, setCategories] = useState<string[]>([])
  const [customCategory, setCustomCategory] = useState('')
  const [prefectures, setPrefectures] = useState<string[]>([])
  const [saving, setSaving] = useState(false)
  const [preview, setPreview] = useState(false)

  const handleRouteChange = useCallback(
    (locations: Location[], segments: RouteSegment[], durations: SegmentDuration[]) => {
      setRouteSpots(locations.map((loc, i) => {
        const edit = spotEditsRef.current[loc.id] ?? {}
        const segment = i > 0 ? segments.find((seg) => seg.toLocationId === loc.id) : undefined
        const auto = i > 0 ? durations.find((d) => d.toLocationId === loc.id)?.durationText : undefined
        return {
          id: loc.id,
          name: loc.name,
          url: '',
          note: edit.note ?? loc.description ?? '',
          durationText: edit.durationEdited ? (edit.durationText ?? '') : (auto ?? edit.durationText ?? ''),
          travelMode: segment ? TRAVEL_MODE_LABEL[segment.travelMode] : undefined,
          lat: loc.lat,
          lng: loc.lng,
          visitedDate: loc.visitedDate,
        }
      }))
    },
    [],
  )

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

  const editRouteSpot = (id: string, patch: { note?: string; durationText?: string }) => {
    const prev = spotEditsRef.current[id] ?? {}
    spotEditsRef.current[id] = {
      ...prev,
      ...patch,
      durationEdited: patch.durationText !== undefined ? true : prev.durationEdited,
    }
    setRouteSpots((list) => list.map((sp) => (sp.id === id ? { ...sp, ...patch } : sp)))
  }

  const insertMarkdown = (action: MarkdownAction) => {
    const textarea = bodyRef.current
    const start = textarea?.selectionStart ?? body.length
    const end = textarea?.selectionEnd ?? body.length
    const edit = applyMarkdown(body, start, end, action)
    setBody(edit.text)
    requestAnimationFrame(() => {
      textarea?.focus()
      textarea?.setSelectionRange(edit.selectionStart, edit.selectionEnd)
    })
  }

  const onPickImages = (files: FileList | null) => {
    if (!files) return
    const picked = Array.from(files).filter((f) => f.type.startsWith('image/'))
    if (picked.some((f) => f.size > MAX_IMAGE_BYTES)) {
      showToast('画像は1枚5MBまでです', 'error')
      return
    }
    setImages((prev) => [...prev, ...picked].slice(0, MAX_IMAGES))
    if (fileInputRef.current) fileInputRef.current.value = ''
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

    const imageUrls: string[] = []
    for (const file of images) {
      const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg'
      const path = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`
      const { error: uploadError } = await supabase.storage
        .from('post-images')
        .upload(path, file, { cacheControl: '3600' })
      if (uploadError) {
        setSaving(false)
        showToast('画像のアップロードに失敗しました', 'error')
        return
      }
      imageUrls.push(supabase.storage.from('post-images').getPublicUrl(path).data.publicUrl)
    }

    const { data, error } = await supabase
      .from('post')
      .insert({
        author_id: userId,
        title: title.trim(),
        description: description.trim(),
        body: body.trim(),
        price,
        travel_year_month: yearMonth || null,
        nights: nights === '' ? null : Number(nights),
        destination: destination.trim() || null,
        highlights: highlights.map((h) => h.trim()).filter(Boolean),
        itinerary: itinerary
          .map((d) => ({ title: d.title.trim(), detail: d.detail.trim() }))
          .filter((d) => d.title || d.detail),
        spots: (routeSpots.length > 0 ? routeSpots : spots)
          .map((s) => ({
            name: s.name.trim(),
            url: s.url.trim(),
            note: s.note.trim(),
            durationText: s.durationText?.trim() || undefined,
            travelMode: s.travelMode || undefined,
            lat: s.lat,
            lng: s.lng,
            visitedDate: s.visitedDate || undefined,
          }))
          .filter((s) => s.name),
        image_urls: imageUrls,
        total_cost: totalCost === '' ? null : Number(totalCost),
        categories: normalizeCategories(categories),
        prefectures,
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

  const summary = [
    formatYearMonth(yearMonth),
    nights === '' ? '' : formatNights(Number(nights)),
    destination.trim(),
  ].filter(Boolean).join('・')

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

      <div className={styles.row3}>
        <label className={styles.field}>
          <span className={styles.label}>旅行時期</span>
          <input className={styles.input} type="month" value={yearMonth}
            onChange={(e) => setYearMonth(e.target.value)} />
        </label>
        <label className={styles.field}>
          <span className={styles.label}>泊数</span>
          <input className={styles.input} type="number" min={0} max={60} inputMode="numeric"
            value={nights} onChange={(e) => setNights(e.target.value)} placeholder="例: 3" />
          <span className={styles.note}>日帰りは0</span>
        </label>
        <label className={styles.field}>
          <span className={styles.label}>行き先</span>
          <input className={styles.input} value={destination} maxLength={60}
            onChange={(e) => setDestination(e.target.value)} placeholder="例: 沖縄県・石垣島" />
        </label>
      </div>

      <div className={styles.field}>
        <span className={styles.label}>この旅のポイント</span>
        {highlights.map((h, i) => (
          <div key={i} className={styles.inlineRow}>
            <input className={styles.input} value={h} maxLength={120}
              onChange={(e) => setHighlights(highlights.map((v, j) => (j === i ? e.target.value : v)))}
              placeholder="例: 子連れでも回りやすい行程でした" />
            {highlights.length > 1 && (
              <button type="button" className={styles.removeButton} aria-label="ポイントを削除"
                onClick={() => setHighlights(highlights.filter((_, j) => j !== i))}>削除</button>
            )}
          </div>
        ))}
        <button type="button" className={styles.addButton}
          onClick={() => setHighlights([...highlights, ''])}>＋ ポイントを追加</button>
        {price > 0 && <span className={styles.note}>有料記事では、購入前に最初の2件だけ表示されます。</span>}
      </div>

      <div className={`${styles.field} ${styles.bodyField}`}>
        <span className={styles.label}>記事本文（ここに旅の記録を書きます・Markdown可）</span>
        <div className={styles.bodyEditor}>
          <div className={styles.bodyWrite}>
            <div className={styles.toolbar} aria-label="装飾ボタン">
              {TOOLBAR.map((item) => (
                <button key={item.action} type="button" className={styles.toolbarButton}
                  title={item.title} aria-label={item.title}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => insertMarkdown(item.action)}>
                  {item.label}
                </button>
              ))}
            </div>
            <textarea ref={bodyRef} className={`${styles.textarea} ${styles.bodyTextarea}`} value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder={'旅の感想、良かった点も失敗談も書いてみましょう。\n上のボタンで見出しや箇条書きも入れられます。'}
              aria-label="本文" />
            <span className={styles.note}>
              見出しや箇条書きは上のボタンで入れられます。Markdownが分かる方は直接書いても大丈夫です。
            </span>
          </div>
          <div className={styles.bodyPreviewPane}>
            <span className={styles.bodyPreviewLabel}>プレビュー</span>
            <div className={styles.bodyPreview} aria-label="本文プレビュー">
              {body.trim() ? (
                <MarkdownBody>{body}</MarkdownBody>
              ) : (
                <p className={styles.bodyPreviewEmpty}>本文を書くと、ここに表示のイメージが出ます。</p>
              )}
            </div>
          </div>
        </div>
      </div>
      <div className={styles.field}>
        <span className={styles.label}>行程</span>
        {itinerary.map((day, i) => (
          <div key={i} className={styles.subCard}>
            <div className={styles.inlineRow}>
              <input className={styles.input} value={day.title} maxLength={80}
                onChange={(e) => setItinerary(itinerary.map((v, j) => (j === i ? { ...v, title: e.target.value } : v)))}
                placeholder={`例: ${i + 1}日目・川平湾と市街地`} />
              {itinerary.length > 1 && (
                <button type="button" className={styles.removeButton} aria-label="行程を削除"
                  onClick={() => setItinerary(itinerary.filter((_, j) => j !== i))}>削除</button>
              )}
            </div>
            <textarea className={styles.textarea} rows={3} value={day.detail}
              onChange={(e) => setItinerary(itinerary.map((v, j) => (j === i ? { ...v, detail: e.target.value } : v)))}
              placeholder="その日の動き、移動手段、かかった時間など" />
          </div>
        ))}
        <button type="button" className={styles.addButton}
          onClick={() => setItinerary([...itinerary, { title: '', detail: '' }])}>＋ 日を追加</button>
      </div>

      <div className={styles.field}>
        <span className={styles.label}>訪問履歴・行ったスポット（Googleマップ）</span>
        <RouteMapSection onChange={handleRouteChange} />
        {routeSpots.length > 0 ? (
          <div className={styles.field}>
            <span className={styles.note}>
              移動時間は自動計算の目安です。実際の時間に合わせて修正できます。ここで直した内容が記事に表示されます。
            </span>
            {routeSpots.map((spot, i) => (
              <div key={spot.id} className={styles.subCard}>
                <span className={styles.label}>{i + 1}. {spot.name}</span>
                {i > 0 && (
                  <label className={styles.field}>
                    <span className={styles.note}>
                      前のスポットからの移動時間（目安{spot.travelMode ? `・${spot.travelMode}` : ''}／修正できます）
                    </span>
                    <input className={styles.input} value={spot.durationText ?? ''} maxLength={40}
                      aria-label={`${spot.name}への移動時間`}
                      onChange={(e) => editRouteSpot(spot.id, { durationText: e.target.value })}
                      placeholder="例: 車で約30分" />
                  </label>
                )}
                <input className={styles.input} value={spot.note} maxLength={160}
                  aria-label={`${spot.name}のメモ`}
                  onChange={(e) => editRouteSpot(spot.id, { note: e.target.value })}
                  placeholder="メモ（例: 朝9時前なら駐車場が空いていました）" />
              </div>
            ))}
          </div>
        ) : (
          <>
            <span className={styles.note}>地図で場所を追加できない場合は、下の欄に手入力でも登録できます。</span>
      <div className={styles.field}>
        <span className={styles.label}>スポットを手入力（任意）</span>
        {spots.map((spot, i) => (
          <div key={i} className={styles.subCard}>
            <div className={styles.inlineRow}>
              <input className={styles.input} value={spot.name} maxLength={80}
                onChange={(e) => setSpots(spots.map((v, j) => (j === i ? { ...v, name: e.target.value } : v)))}
                placeholder="例: 川平湾" />
              {spots.length > 1 && (
                <button type="button" className={styles.removeButton} aria-label="スポットを削除"
                  onClick={() => setSpots(spots.filter((_, j) => j !== i))}>削除</button>
              )}
            </div>
            <input className={styles.input} value={spot.url} inputMode="url"
              onChange={(e) => setSpots(spots.map((v, j) => (j === i ? { ...v, url: e.target.value } : v)))}
              placeholder="GoogleマップのURL（任意。空欄なら名前で検索）" />
            <input className={styles.input} value={spot.note} maxLength={160}
              onChange={(e) => setSpots(spots.map((v, j) => (j === i ? { ...v, note: e.target.value } : v)))}
              placeholder="メモ（例: 朝9時前なら駐車場が空いていました）" />
          </div>
        ))}
        <button type="button" className={styles.addButton}
          onClick={() => setSpots([...spots, { name: '', url: '', note: '' }])}>＋ スポットを追加</button>
      </div>

          </>
        )}
      </div>

      <div className={styles.field}>
        <span className={styles.label}>旅の画像（最大{MAX_IMAGES}枚）</span>
        <input ref={fileInputRef} className={styles.input} type="file" accept="image/*" multiple
          onChange={(e) => onPickImages(e.target.files)} />
        {images.length > 0 && (
          <ul className={styles.imageList}>
            {images.map((f, i) => (
              <li key={i} className={styles.inlineRow}>
                <span className={styles.imageName}>{f.name}</span>
                <button type="button" className={styles.removeButton} aria-label="画像を削除"
                  onClick={() => setImages(images.filter((_, j) => j !== i))}>削除</button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <label className={styles.field}>
        <span className={styles.label}>費用の目安（任意・円）</span>
        <input className={styles.input} type="number" min={0} inputMode="numeric"
          value={totalCost} onChange={(e) => setTotalCost(e.target.value)}
          placeholder="例: 120000（家族3人の合計など）" />
      </label>

      <div className={styles.field}>
        <span className={styles.label}>カテゴリ（複数選べます）</span>
        <div className={styles.chipWrap}>
          {CATEGORIES.map((cat) => (
            <button key={cat} type="button" aria-pressed={categories.includes(cat)}
              className={`${styles.chip} ${categories.includes(cat) ? styles.chipOn : ''}`}
              onClick={() => setCategories(categories.includes(cat)
                ? categories.filter((c) => c !== cat) : [...categories, cat])}>
              {categoryLabel(cat)}
            </button>
          ))}
          {categories.filter((c) => !CATEGORIES.includes(c)).map((cat) => (
            <button key={cat} type="button" aria-pressed="true"
              className={`${styles.chip} ${styles.chipOn}`}
              onClick={() => setCategories(categories.filter((c) => c !== cat))}>
              {cat} ×
            </button>
          ))}
        </div>
        <div className={styles.inlineRow}>
          <input className={styles.input} value={customCategory} maxLength={30}
            onChange={(e) => setCustomCategory(e.target.value)}
            placeholder="新しいカテゴリ（例: 温泉、離島）" aria-label="新しいカテゴリ" />
          <button type="button" className={styles.addButton}
            onClick={() => {
              const value = customCategory.trim()
              if (!value) return
              setCategories(normalizeCategories([...categories, value]))
              setCustomCategory('')
            }}>追加</button>
        </div>
        <span className={styles.note}>トップページのカテゴリと同じものから選べます。新しいカテゴリも作れます。</span>
      </div>

      <div className={styles.field}>
        <span className={styles.label}>行った都道府県（複数選べます）</span>
        <div className={styles.chipWrap}>
          {PREFECTURES.map((pref) => (
            <button key={pref} type="button" aria-pressed={prefectures.includes(pref)}
              className={`${styles.chip} ${prefectures.includes(pref) ? styles.chipOn : ''}`}
              onClick={() => setPrefectures(prefectures.includes(pref)
                ? prefectures.filter((c) => c !== pref) : [...prefectures, pref])}>
              {pref}
            </button>
          ))}
        </div>
      </div>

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
            ? '誰でも最後まで読めます。'
            : '購入した人だけが行程・スポット・画像・本文を読めます。概要と説明、ポイントの最初だけ購入前にも表示されます。'}
        </span>
      </label>
      <button type="button" className={styles.previewToggle} onClick={() => setPreview((v) => !v)}>
        {preview ? 'プレビューを閉じる' : '投稿前にプレビューする'}
      </button>
      {preview && (
        <article className={styles.preview}>
          <p className={styles.previewEyebrow}>{price > 0 ? `有料記事・${formatPrice(price)}` : '無料記事'}</p>
          <h2 className={styles.previewTitle}>{title.trim() || '無題の旅'}</h2>
          {summary && <p className={styles.note}>{summary}</p>}
          {description.trim() && <p className={styles.previewDescription}>{description}</p>}
          {highlights.some((h) => h.trim()) && (
            <ul className={styles.previewList}>
              {highlights.filter((h) => h.trim()).map((h, i) => <li key={i}>{h}</li>)}
            </ul>
          )}
          {price > 0 ? (
            <p className={styles.previewPaywall}>行程・スポット・画像・本文は購入した人だけに表示されます。</p>
          ) : (
            <div className={styles.previewBody}>
              <MarkdownBody>{body}</MarkdownBody>
            </div>
          )}
        </article>
      )}
      <button type="button" className={styles.submit} disabled={saving} onClick={handleSubmit}>
        {saving ? '投稿中…' : '記事を投稿する'}
      </button>
      <Toast message={toast.message} type={toast.type} show={toast.show} />
    </div>
  )
}
