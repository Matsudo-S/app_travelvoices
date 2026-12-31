'use client'

import { FormEvent, useState } from 'react'
import Link from 'next/link'
import { useToast } from '@/hooks/useToast'
import Toast from '@/components/ui/toast/toast'
import { CONTACT_CATEGORIES, validateContactInput } from '@/lib/contact'
import styles from './contact.module.css'

const INITIAL = { name: '', email: '', category: '', subject: '', message: '', agreed: false }

export default function ContactForm() {
  const { toast, showToast } = useToast()
  const [values, setValues] = useState(INITIAL)
  const [sending, setSending] = useState(false)

  const set = (key: keyof typeof INITIAL) => (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>,
  ) => {
    const value = e.target.type === 'checkbox'
      ? (e.target as HTMLInputElement).checked
      : e.target.value
    setValues((prev) => ({ ...prev, [key]: value }))
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    const validationError = validateContactInput(values)
    if (validationError) {
      showToast(validationError, 'error')
      return
    }
    setSending(true)
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        showToast(data.error || '送信できませんでした', 'error')
        return
      }
      setValues(INITIAL)
      if (data.mail === 'failed') {
        showToast('受け付けましたが、メール送信に失敗しました', 'error')
      } else if (data.mail === 'sent') {
        showToast('お問い合わせを送信しました。控えメールも送りました', 'success')
      } else {
        showToast('お問い合わせを受け付けました（メール送信は未設定です）', 'success')
      }
    } catch {
      showToast('送信できませんでした', 'error')
    } finally {
      setSending(false)
    }
  }

  return (
    <>
      <form onSubmit={handleSubmit} noValidate>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="contact-name">
            お名前 <span className={styles.required}>*</span>
          </label>
          <input
            id="contact-name"
            className={styles.input}
            type="text"
            autoComplete="name"
            value={values.name}
            onChange={set('name')}
          />
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="contact-email">
            メールアドレス <span className={styles.required}>*</span>
          </label>
          <input
            id="contact-email"
            className={styles.input}
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={values.email}
            onChange={set('email')}
          />
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="contact-category">
            お問い合わせ種別 <span className={styles.required}>*</span>
          </label>
          <div className={styles.selectWrap}>
            <select
              id="contact-category"
              className={styles.input}
              value={values.category}
              onChange={set('category')}
            >
              <option value="">選択してください</option>
              {CONTACT_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>{c.label}</option>
              ))}
            </select>
            <span className={styles.selectChevron} aria-hidden="true">▼</span>
          </div>
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="contact-subject">
            件名 <span className={styles.required}>*</span>
          </label>
          <input
            id="contact-subject"
            className={styles.input}
            type="text"
            value={values.subject}
            onChange={set('subject')}
          />
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="contact-message">
            お問い合わせ内容 <span className={styles.required}>*</span>
          </label>
          <textarea
            id="contact-message"
            className={styles.textarea}
            rows={8}
            placeholder="お問い合わせ内容を詳しくお書きください"
            value={values.message}
            onChange={set('message')}
          />
        </div>

        <label className={styles.agreeLabel}>
          <input type="checkbox" checked={values.agreed} onChange={set('agreed')} />
          <span>
            <Link href="/privacy" className={styles.agreeLink}>プライバシーポリシー</Link>
            に同意します <span className={styles.required}>*</span>
          </span>
        </label>

        <div className={styles.submitWrap}>
          <button type="submit" className={styles.submitButton} disabled={sending}>
            {sending ? '送信中…' : '送信する'}
          </button>
        </div>
      </form>
      <Toast message={toast.message} type={toast.type} show={toast.show} />
    </>
  )
}
