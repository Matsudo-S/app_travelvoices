'use client'

import { useState, useRef, useMemo } from 'react'
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs'
import Image from 'next/image'
import styles from './mypage.module.css'
import { useToast } from '@/hooks/useToast'
import Toast from '@/components/ui/toast/toast'
import { Database } from '@/lib/database.types'


interface ProfileEditorProps {
  userId: string
  displayName: string
  email: string
  avatarUrl: string
}

const ProfileEditor = ({ userId, displayName, email, avatarUrl }: ProfileEditorProps) => {
  const supabase = useMemo(() => createClientComponentClient<Database>(), [])
  const { toast, showToast } = useToast()
  const [name, setName] = useState(displayName)
  const [avatar, setAvatar] = useState(avatarUrl)
  const [isSaving, setIsSaving] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const handleAvatarClick = () => {
    fileInputRef.current?.click()
  }

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    try {
      setIsUploading(true)
      const fileExt = file.name.split('.').pop()?.toLowerCase()
      const filePath = `${userId}/${crypto.randomUUID()}.${fileExt ?? 'png'}`

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: true,
        })

      if (uploadError) {
        throw uploadError
      }

      const {
        data: { publicUrl },
      } = supabase.storage.from('avatars').getPublicUrl(filePath)

      const payload = {
        id: userId,
        display_name: name,
        avatar_url: publicUrl,
        email,
      }

      const { error: profileError } = await supabase
        .from('profiles')
        .upsert(payload)

      if (profileError) {
        throw profileError
      }

      setAvatar(publicUrl)
      showToast('アバターを更新しました', 'success')
    } catch (error) {
      console.error('[ProfileEditor] avatar upload failed', error)
      showToast('アバターのアップロードに失敗しました', 'error')
    } finally {
      setIsUploading(false)
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }
  }

  const handleSave = async () => {
    setIsSaving(true)
    try {
      const payload = {
        id: userId,
        display_name: name,
        avatar_url: avatar,
        email,
      }

      const { error } = await supabase
        .from('profiles')
        .upsert(payload)

      if (error) {
        throw error
      }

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
      <div className={styles.profileEditorHeader}>
        <div className={styles.profileAvatarEditable} onClick={handleAvatarClick}>
          <Image
            src={avatar || '/avatars/default-avatar.svg'}
            alt="プロフィール画像"
            fill
            sizes="96px"
            className={styles.profileAvatarImage}
          />
          <div className={styles.profileAvatarOverlay}>{isUploading ? 'アップロード中…' : '画像を変更'}</div>
        </div>
        <div className={styles.profileText}>
          <label className={styles.inputLabel} htmlFor="displayName">
            ユーザー名
          </label>
          <input
            id="displayName"
            type="text"
            className={styles.inputField}
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="ユーザー名を入力"
          />
          <p className={styles.profileEmail}>{email}</p>
        </div>
      </div>

      <div className={styles.sectionActions}>
        <button className={styles.buttonPrimary} onClick={handleSave} disabled={isSaving}>
          {isSaving ? '保存中…' : 'プロフィールを保存'}
        </button>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className={styles.fileInputHidden}
        onChange={handleFileChange}
        aria-label="アバター画像をアップロード"
      />

      <div className={styles.toastContainer}>
        <Toast message={toast.message} type={toast.type} show={toast.show} />
      </div>
    </>
  )
}

export default ProfileEditor
