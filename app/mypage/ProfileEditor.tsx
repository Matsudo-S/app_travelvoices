'use client'

import { useState, useRef, useMemo } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import styles from './mypage.module.css'
import { useToast } from '@/hooks/useToast'
import Toast from '@/components/ui/toast/toast'

export const BIO_MAX_LENGTH = 150
export const DISPLAY_NAME_MAX_LENGTH = 50
const AVATAR_MAX_BYTES = 5 * 1024 * 1024

interface ProfileEditorProps {
  userId: string
  displayName: string
  bio: string
  email: string
  avatarUrl: string
}

const ProfileEditor = ({ userId, displayName, bio, email, avatarUrl }: ProfileEditorProps) => {
  const supabase = useMemo(() => createClient(), [])
  const { toast, showToast } = useToast()
  const [name, setName] = useState(displayName)
  const [bioText, setBioText] = useState(bio)
  const [avatar, setAvatar] = useState(avatarUrl)
  const [isSaving, setIsSaving] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const saveProfile = async (nextAvatarUrl: string) => {
    const payload = {
      email,
      display_name: name.trim(),
      bio: bioText.trim(),
      avatar_url: nextAvatarUrl || null,
    }
    // upsert (insert ... on conflict) はテーブル全体のSELECT権限を要求し、
    // emailを公開selectから外す列権限設計と衝突するため、update→insertで行う。
    const { data: updated, error: updateError } = await supabase
      .from('profiles')
      .update(payload)
      .eq('user_id', userId)
      .select('user_id')
    if (updateError) throw updateError
    if (!updated || updated.length === 0) {
      const { error: insertError } = await supabase
        .from('profiles')
        .insert({ user_id: userId, ...payload })
      if (insertError) throw insertError
    }
  }

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      showToast('画像ファイルを選んでください', 'error')
      return
    }
    if (file.size > AVATAR_MAX_BYTES) {
      showToast('画像は5MB以下にしてください', 'error')
      return
    }
    try {
      setIsUploading(true)
      const fileExt = file.name.split('.').pop()?.toLowerCase() || 'png'
      const filePath = `${userId}/${crypto.randomUUID()}.${fileExt}`
      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, file, { cacheControl: '3600', upsert: true })
      if (uploadError) throw uploadError
      const {
        data: { publicUrl },
      } = supabase.storage.from('avatars').getPublicUrl(filePath)
      await saveProfile(publicUrl)
      // ログイン時の同期でGoogle画像に戻らないよう、auth側のメタデータも合わせておく
      // （本丸はDBのガードトリガー。失敗してもプロフィール保存自体は完了している）
      await supabase.auth.updateUser({ data: { avatar_url: publicUrl } })
      setAvatar(publicUrl)
      showToast('プロフィール画像を更新しました', 'success')
    } catch (error) {
      console.error('[ProfileEditor] avatar upload failed', error)
      showToast('画像のアップロードに失敗しました', 'error')
    } finally {
      setIsUploading(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  const handleSave = async () => {
    if (!name.trim()) {
      showToast('表示名を入力してください', 'error')
      return
    }
    setIsSaving(true)
    try {
      await saveProfile(avatar)
      showToast('プロフィールを保存しました', 'success')
    } catch (error) {
      console.error('[ProfileEditor] save failed', error)
      showToast('プロフィールの保存に失敗しました', 'error')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <>
      <div className={styles.preview} aria-label="他のユーザーへの表示プレビュー">
        <p className={styles.previewLabel}>他のユーザーにはこう表示されます</p>
        <div className={styles.previewCard}>
          {avatar ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={avatar} alt="" className={styles.previewAvatar} />
          ) : (
            <div className={styles.previewAvatarFallback} aria-hidden="true">
              {(name.trim() || '旅').slice(0, 1)}
            </div>
          )}
          <div className={styles.previewText}>
            <p className={styles.previewName}>{name.trim() || '表示名未設定'}</p>
            <p className={styles.previewBio}>{bioText.trim() || '自己紹介はまだありません。'}</p>
          </div>
        </div>
        <Link href={`/profile/${userId}`} className={styles.publicLink}>
          公開プロフィールページを見る
        </Link>
      </div>

      <div className={styles.profileEditorHeader}>
        <button
          type="button"
          className={styles.profileAvatarEditable}
          onClick={() => fileInputRef.current?.click()}
          aria-label="プロフィール画像を変更"
        >
          {avatar ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={avatar} alt="プロフィール画像" className={styles.profileAvatarImage} />
          ) : (
            <span className={styles.avatarFallback} aria-hidden="true">
              {(name.trim() || '旅').slice(0, 1)}
            </span>
          )}
          <span className={styles.profileAvatarOverlay}>
            {isUploading ? 'アップロード中…' : '画像を変更'}
          </span>
        </button>
        <div className={styles.profileText}>
          <label className={styles.inputLabel} htmlFor="displayName">
            表示名
          </label>
          <input
            id="displayName"
            type="text"
            className={styles.inputField}
            value={name}
            maxLength={DISPLAY_NAME_MAX_LENGTH}
            onChange={(event) => setName(event.target.value)}
            placeholder="例：旅する夫婦"
          />
          <p className={styles.profileEmail}>{email}（メールアドレスは公開されません）</p>
        </div>
      </div>

      <div className={styles.bioField}>
        <label className={styles.inputLabel} htmlFor="bio">
          自己紹介
        </label>
        <textarea
          id="bio"
          className={styles.textareaField}
          value={bioText}
          maxLength={BIO_MAX_LENGTH}
          rows={3}
          onChange={(event) => setBioText(event.target.value)}
          placeholder={'例：夫婦と2歳の子どもで旅しています。\n子連れでも無理のない旅の記録を書いています。'}
        />
        <p className={styles.charCount}>
          {bioText.length} / {BIO_MAX_LENGTH}文字
        </p>
      </div>

      <div className={styles.sectionActions}>
        <button
          type="button"
          className={styles.buttonPrimary}
          onClick={handleSave}
          disabled={isSaving || isUploading}
        >
          {isSaving ? '保存中…' : 'プロフィールを保存'}
        </button>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className={styles.fileInputHidden}
        onChange={handleFileChange}
        aria-label="プロフィール画像をアップロード"
      />

      <div className={styles.toastContainer}>
        <Toast message={toast.message} type={toast.type} show={toast.show} />
      </div>
    </>
  )
}

export default ProfileEditor
